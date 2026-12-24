const express = require("express"), cors = require("cors"), bcrypt = require("bcryptjs"), jwt = require("jsonwebtoken");
const crypto = require("crypto"), fs = require("fs"), { Pool } = require("pg"), { OAuth2Client } = require("google-auth-library");
const { DATABASE_URL, JWT_SECRET, CORS_ORIGIN, GOOGLE_CLIENT_ID, PORT = 3000 } = process.env;
if (!DATABASE_URL || !JWT_SECRET || !CORS_ORIGIN) throw new Error("Set DATABASE_URL, JWT_SECRET and CORS_ORIGIN");
const pool = new Pool({ connectionString: DATABASE_URL });
pool.on("error", (e) => console.error(e.message));
const q = async (sql, args) => (await pool.query(sql, args)).rows;
const app = express();
app.set("trust proxy", 1);
app.use(cors({ origin: CORS_ORIGIN }));
app.use("/api/admin/products", express.json({ limit: "300kb" })); // drink photos
app.use(express.json({ limit: "10kb" }));

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e.message); res.status(500).json({ error: "Something went wrong. Try again." }); });
const bad = (res, error, code = 400) => res.status(code).json({ error });
const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const sign = (u) => ({ token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: "7d" }) });
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const hits = new Map();
setInterval(() => hits.clear(), 15 * 60 * 1000).unref();
app.use(["/api/auth", "/api/contact"], (req, res, next) => {
  const n = (hits.get(req.ip) || 0) + 1; hits.set(req.ip, n);
  n > 30 ? bad(res, "Too many attempts. Try later.", 429) : next();
});
const user = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || "").slice(7), JWT_SECRET); next(); }
  catch { bad(res, "Please log in.", 401); }
};

app.get("/health", wrap(async (req, res) => { await q("SELECT 1"); res.json({ ok: true }); }));
app.post("/api/auth/register", wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!text(name, 60) || !text(email, 120) || !/^\S+@\S+\.\S+$/.test(email) || !text(password, 72) || password.length < 8) return bad(res, "Enter a name, valid email and 8+ character password.");
  const [u] = await q("INSERT INTO users(name,email,password) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id", [name.trim(), email.toLowerCase(), await bcrypt.hash(password, 10)]);
  u ? res.json(sign(u)) : bad(res, "That email is already registered.", 409);
}));
app.post("/api/auth/login", wrap(async (req, res) => {
  const [u] = await q("SELECT * FROM users WHERE email=$1", [String(req.body.email).toLowerCase()]);
  if (!u?.password || !(await bcrypt.compare(String(req.body.password), u.password))) return bad(res, "Wrong email or password.", 401);
  res.json(sign(u));
}));
app.post("/api/auth/google", wrap(async (req, res) => {
  if (!GOOGLE_CLIENT_ID) return bad(res, "Google sign-in is not set up.");
  const p = (await new OAuth2Client().verifyIdToken({ idToken: req.body.credential, audience: GOOGLE_CLIENT_ID })).getPayload();
  if (!p.email_verified) return bad(res, "Google email is not verified.");
  // Google proves who owns the email, so drop any password set by someone else.
  const [u] = await q("INSERT INTO users(name,email) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET password=NULL RETURNING id", [p.name || "Guest", p.email.toLowerCase()]);
  res.json(sign(u));
}));
app.post("/api/auth/forgot", wrap(async (req, res) => {
  const token = crypto.randomBytes(32).toString("hex");
  const [u] = await q("UPDATE users SET reset_hash=$1, reset_expires=now()+interval '30 minutes' WHERE email=$2 RETURNING id", [hash(token), String(req.body.email).toLowerCase()]);
  // No email service yet: the link appears in the server log. Send it by email before real use.
  if (u) console.log(`Reset link: ${CORS_ORIGIN}/#reset=${token}`);
  res.json({ message: "If that email exists, a reset link was created." });
}));
app.post("/api/auth/reset", wrap(async (req, res) => {
  const { token, password } = req.body;
  if (!text(password, 72) || password.length < 8) return bad(res, "Use 8 or more characters.");
  const [u] = await q("UPDATE users SET password=$1, reset_hash=NULL WHERE reset_hash=$2 AND reset_expires>now() RETURNING id", [await bcrypt.hash(password, 10), hash(token)]);
  u ? res.json({ message: "Password saved. Log in." }) : bad(res, "That link has expired.");
}));
app.get("/api/products", wrap(async (req, res) => res.json(await q("SELECT * FROM products ORDER BY id"))));
app.get("/api/orders", user, wrap(async (req, res) => res.json(await q("SELECT * FROM orders WHERE user_id=$1 ORDER BY id DESC", [req.user.id]))));
// Extra cost in rupees for each choice. The page reads this list, and only these prices are charged.
const OPTIONS = { size: { Regular: 0, Large: 150 }, sugar: { "Normal sugar": 0, "Less sugar": 0, "No sugar": 0 }, milk: { "No milk": 0, "Full cream milk": 0, "Skim milk": 0, "Oat milk": 150 } };
app.get("/api/options", (req, res) => res.json(OPTIONS));
// One free drink for every 10 paid drinks. An order that already holds a reward keeps it.
const loyalty = async (db, userId) => {
  const { rows: [r] } = await db.query(`SELECT
    COALESCE(SUM((SELECT COALESCE(SUM((l->>'n')::int),0) FROM jsonb_array_elements(o.lines) l WHERE (l->>'price')::int > 0) - o.free) FILTER (WHERE o.status='paid'),0)::int AS drinks,
    COALESCE(SUM(o.free),0)::int AS used FROM orders o WHERE o.user_id=$1`, [userId]);
  return { drinks: r.drinks, available: Math.max(Math.floor(r.drinks / 10) - r.used, 0) };
};
app.get("/api/loyalty", user, wrap(async (req, res) => res.json(await loyalty(pool, req.user.id))));
app.post("/api/orders", user, wrap(async (req, res) => {
  const products = await q("SELECT * FROM products", []);
  const items = [];
  for (const [key, qty] of Object.entries(req.body.items || {}).slice(0, 30)) {
    const [id, size = "Regular", sugar = "Normal sugar", milk = "No milk"] = key.split("|");
    const p = products.find((x) => String(x.id) === id), n = Number(qty);
    if (!p || !Number.isInteger(n) || n < 1 || n > 20) continue;
    if (!Object.hasOwn(OPTIONS.size, size) || !Object.hasOwn(OPTIONS.sugar, sugar) || !Object.hasOwn(OPTIONS.milk, milk)) return bad(res, "Choose the drink options again.");
    items.push({ id: p.id, size, sugar, milk, name: `${p.name} (${size}, ${sugar}, ${milk})`, n, price: p.price + OPTIONS.size[size] + OPTIONS.milk[milk] });
  }
  if (!items.length) return bad(res, "Your cart is empty.");
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [req.user.id]); // stops one reward being used twice
    const free = (await loyalty(db, req.user.id)).available > 0 ? 1 : 0;
    const off = free ? Math.min(...items.map((i) => i.price)) : 0;
    const total = items.reduce((t, i) => t + i.price * i.n, 0) - off;
    const summary = items.map((i) => `${i.name} x${i.n}`).join(", ");
    const lines = free ? [...items, { name: "Free drink reward", n: 1, price: -off }] : items;
    const { rows: [o] } = await db.query("INSERT INTO orders(user_id,items,total,status,lines,free) VALUES($1,$2,$3,'pending',$4,$5) RETURNING id", [req.user.id, summary, total, JSON.stringify(lines), free]);
    if (total === 0) await db.query("UPDATE orders SET status='paid', payment_ref=$1, paid_at=now() WHERE id=$2", ["REWARD-" + o.id, o.id]);
    await db.query("COMMIT");
    res.json({ id: o.id, message: "Order created" });
  } catch (e) { await db.query("ROLLBACK"); throw e; } finally { db.release(); }
}));
require("./admin")({ app, q, user, wrap, bad, text });
app.get("/api/reviews", wrap(async (req, res) => res.json(await q("SELECT name,rating,body FROM reviews WHERE NOT hidden ORDER BY id DESC"))));
app.post("/api/reviews", user, wrap(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!text(req.body.body, 300) || ![1, 2, 3, 4, 5].includes(rating)) return bad(res, "Add 1 to 5 stars and a review.");
  await q("INSERT INTO reviews(name,rating,body) SELECT name,$1,$2 FROM users WHERE id=$3", [rating, req.body.body.trim(), req.user.id]);
  res.json({ message: "Review posted" });
}));
app.post("/api/contact", wrap(async (req, res) => {
  const { name, email, message } = req.body;
  if (!text(name, 60) || !text(email, 120) || !text(message, 1000)) return bad(res, "Fill in all fields.");
  await q("INSERT INTO messages(name,email,message) VALUES($1,$2,$3)", [name, email, message]);
  res.json({ message: "Message sent" });
}));

require("./payments")({ app, q, user, wrap, bad, text });

require("./extra")({ app, q, user, wrap, bad, text });

pool.query(fs.readFileSync(__dirname + "/schema.sql", "utf8"))
  .then(() => app.listen(PORT, () => console.log(`API on port ${PORT}`)))
  .catch((e) => { console.error("Database setup failed:", e.message); process.exit(1); });
