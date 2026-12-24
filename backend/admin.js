// Shop owner routes. Every one checks the is_admin flag in the database.
module.exports = ({ app, q, user, wrap, bad, text }) => {
  const admin = [user, wrap2(async (req, res, next) => {
    const [u] = await q("SELECT is_admin FROM users WHERE id=$1", [req.user.id]);
    u?.is_admin ? next() : bad(res, "Admins only.", 403);
  })];
  function wrap2(fn) { return (req, res, next) => fn(req, res, next).catch((e) => { console.error(e.message); bad(res, "Something went wrong. Try again.", 500); }); }
  const id = (req) => parseInt(req.params.id) || 0;
  const done = (res, rows, message) => rows.length ? res.json({ message }) : bad(res, "Not found.", 404);

  app.get("/api/me", user, wrap(async (req, res) => {
    const [u] = await q("SELECT is_admin FROM users WHERE id=$1", [req.user.id]);
    res.json({ admin: Boolean(u?.is_admin) });
  }));
  app.get("/api/admin/orders", admin, wrap(async (req, res) => res.json(await q("SELECT o.id,o.items,o.total,o.status,o.progress,o.created_at,u.name,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC LIMIT 100"))));
  app.post("/api/admin/orders/:id", admin, wrap(async (req, res) => {
    if (!["preparing", "ready"].includes(req.body.progress)) return bad(res, "Unknown status.");
    done(res, await q("UPDATE orders SET progress=$1 WHERE id=$2 AND status='paid' RETURNING id", [req.body.progress, id(req)]), "Order updated");
  }));
  app.get("/api/admin/messages", admin, wrap(async (req, res) => res.json(await q("SELECT * FROM messages ORDER BY id DESC LIMIT 100"))));
  app.get("/api/admin/reviews", admin, wrap(async (req, res) => res.json(await q("SELECT * FROM reviews ORDER BY id DESC"))));
  app.post("/api/admin/reviews/:id", admin, wrap(async (req, res) =>
    done(res, await q("UPDATE reviews SET hidden=$1 WHERE id=$2 RETURNING id", [req.body.hidden === true, id(req)]), "Review updated")));
  // Add (no id) or update a drink. The photo is optional.
  const saveDrink = wrap(async (req, res) => {
    const { name, description, photo } = req.body, price = Number(req.body.price);
    if (!text(name, 60) || name.includes(",") || !text(description, 200) || !Number.isInteger(price) || price < 1 || price > 100000) return bad(res, "Enter a name (no commas), a description and a price in whole rupees.");
    if (photo && !(typeof photo === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo))) return bad(res, "Choose a photo file.");
    const values = [name.trim(), description.trim(), price, photo || null];
    try {
      if (req.params.id) return done(res, await q("UPDATE products SET name=$1,description=$2,price=$3,image=COALESCE($4,image) WHERE id=$5 RETURNING id", [...values, id(req)]), "Drink saved");
      await q("INSERT INTO products(name,description,price,image) VALUES($1,$2,$3,COALESCE($4,'coffee'))", values);
      res.json({ message: "Drink added" });
    } catch (e) {
      if (e.code === "23505") return bad(res, "A drink with that name already exists.", 409);
      throw e;
    }
  });
  app.post("/api/admin/products", admin, saveDrink);
  app.post("/api/admin/products/:id", admin, saveDrink);
  app.post("/api/admin/products/:id/delete", admin, wrap(async (req, res) => {
    const rows = await q("DELETE FROM products WHERE id=$1 AND (SELECT COUNT(*) FROM products)>1 RETURNING id", [id(req)]);
    rows.length ? res.json({ message: "Drink deleted" }) : bad(res, "Keep at least one drink on the menu.");
  }));
};
