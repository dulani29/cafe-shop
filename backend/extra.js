// Profile page and sales report routes.
const bcrypt = require("bcryptjs");
module.exports = ({ app, q, user, wrap, bad, text }) => {
  app.get("/api/profile", user, wrap(async (req, res) => {
    const [u] = await q('SELECT name, email, password IS NOT NULL AS "hasPassword" FROM users WHERE id=$1', [req.user.id]);
    u ? res.json(u) : bad(res, "Account not found.", 404);
  }));
  app.post("/api/profile", user, wrap(async (req, res) => {
    if (!text(req.body.name, 60)) return bad(res, "Enter your name.");
    await q("UPDATE users SET name=$1 WHERE id=$2", [req.body.name.trim(), req.user.id]);
    res.json({ message: "Name saved" });
  }));
  // Under /api/auth so the login attempt limit also covers it.
  app.post("/api/auth/password", user, wrap(async (req, res) => {
    const { current, password } = req.body;
    if (!text(password, 72) || password.length < 8) return bad(res, "Use 8 or more characters.");
    const [u] = await q("SELECT password FROM users WHERE id=$1", [req.user.id]);
    // Not 401: the page would treat that as logged out.
    if (u?.password && !(await bcrypt.compare(String(current), u.password))) return bad(res, "Your current password is wrong.");
    await q("UPDATE users SET password=$1, reset_hash=NULL WHERE id=$2", [await bcrypt.hash(password, 10), req.user.id]);
    res.json({ message: "Password changed" });
  }));
  app.get("/api/admin/sales", user, wrap(async (req, res) => {
    const [u] = await q("SELECT is_admin FROM users WHERE id=$1", [req.user.id]);
    if (!u?.is_admin) return bad(res, "Admins only.", 403);
    // Days and months follow Sri Lanka time.
    const local = "(paid_at AT TIME ZONE 'Asia/Colombo')", now = "(now() AT TIME ZONE 'Asia/Colombo')";
    const month = `date_trunc('month', ${local}) = date_trunc('month', ${now})`;
    const day = `${local}::date = ${now}::date`;
    const [totals] = await q(`SELECT
      COALESCE(SUM(total) FILTER (WHERE ${day}),0)::int AS today,
      COUNT(*) FILTER (WHERE ${day})::int AS "todayOrders",
      COALESCE(SUM(total) FILTER (WHERE ${month}),0)::int AS month,
      COUNT(*) FILTER (WHERE ${month})::int AS "monthOrders"
      FROM orders WHERE status='paid'`);
    // The report covers the chosen dates, or this month so far.
    const [d] = await q(`SELECT to_char(${now},'YYYY-MM-DD') AS today`);
    const valid = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
    const from = req.query.from || d.today.slice(0, 8) + "01", to = req.query.to || d.today;
    if (!valid(from) || !valid(to) || from > to || Date.parse(to) - Date.parse(from) > 366 * 864e5) return bad(res, "Choose a valid date range of up to one year.");
    const orders = await q(`SELECT o.id, to_char(${local},'YYYY-MM-DD HH24:MI') AS at, u.name AS customer, o.items, o.total, o.free, o.lines
      FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status='paid' AND ${local}::date BETWEEN $1 AND $2 ORDER BY paid_at`, [from, to]);
    const days = {}, drinks = {};
    let income = 0, sold = 0, free = 0;
    for (const { lines, ...o } of orders) {
      income += o.total; free += o.free;
      const day = (days[o.at.slice(0, 10)] ||= { date: o.at.slice(0, 10), orders: 0, income: 0 });
      day.orders++; day.income += o.total;
      for (const l of lines || []) {
        if (l.price <= 0) continue; // the free drink discount line
        const name = l.name.split(" (")[0], x = (drinks[name] ||= { name, sold: 0, income: 0 });
        x.sold += l.n; x.income += l.n * l.price; sold += l.n;
      }
    }
    res.json({ ...totals, from, to, income, count: orders.length, average: orders.length ? Math.round(income / orders.length) : 0, sold, free,
      days: Object.values(days), drinks: Object.values(drinks).sort((a, b) => b.sold - a.sold), orders: orders.map(({ lines, ...o }) => o) });
  }));
};
