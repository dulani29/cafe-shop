const crypto = require("crypto"), express = require("express");
const md5 = (s) => crypto.createHash("md5").update(s).digest("hex").toUpperCase();

module.exports = ({ app, q, user, wrap, bad, text }) => {
  const { PAYMENT_MODE, PAYHERE_MERCHANT_ID: id, PAYHERE_SECRET: secret, PUBLIC_API_URL, CORS_ORIGIN } = process.env;
  const own = async (req) => (await q("SELECT o.*, u.name, u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=$1 AND o.user_id=$2", [parseInt(req.params.id) || 0, req.user.id]))[0];

  app.get("/api/orders/:id", user, wrap(async (req, res) => {
    const o = await own(req);
    o ? res.json({ ...o, mode: PAYMENT_MODE || "off" }) : bad(res, "Order not found.", 404);
  }));

  // Test payments only: no money moves. Never set PAYMENT_MODE=demo on a real shop.
  app.post("/api/orders/:id/demo-pay", user, wrap(async (req, res) => {
    if (PAYMENT_MODE !== "demo") return bad(res, "Demo payments are off.", 403);
    const o = await own(req);
    if (!o) return bad(res, "Order not found.", 404);
    await q("UPDATE orders SET status='paid', payment_ref=$1, paid_at=now() WHERE id=$2 AND status<>'paid'", ["DEMO-" + o.id, o.id]);
    res.json({ message: "Demo payment complete" });
  }));

  app.post("/api/orders/:id/payhere", user, wrap(async (req, res) => {
    if (PAYMENT_MODE !== "sandbox" && PAYMENT_MODE !== "live") return bad(res, "Online payment is not set up.");
    if (!id || !secret || !PUBLIC_API_URL) return bad(res, "PayHere keys are missing on the server.");
    const o = await own(req), { phone, address, city } = req.body;
    if (!o || o.status === "paid") return bad(res, "This order cannot be paid.");
    if (!text(phone, 20) || !text(address, 120) || !text(city, 60)) return bad(res, "Enter phone, address and city.");
    const amount = o.total.toFixed(2), [first_name, ...rest] = o.name.split(" ");
    res.json({
      action: `https://${PAYMENT_MODE === "live" ? "www" : "sandbox"}.payhere.lk/pay/checkout`,
      fields: {
        merchant_id: id, order_id: String(o.id), items: o.items, currency: "LKR", amount,
        first_name, last_name: rest.join(" ") || first_name, email: o.email, phone, address, city, country: "Sri Lanka",
        return_url: `${CORS_ORIGIN}/#receipt=${o.id}`, cancel_url: `${CORS_ORIGIN}/#pay=${o.id}`,
        notify_url: `${PUBLIC_API_URL}/api/payhere/notify`,
        hash: md5(id + o.id + amount + "LKR" + md5(secret)),
      },
    });
  }));

  // PayHere's server calls this. Only a correctly signed, full-amount success marks an order paid.
  app.post("/api/payhere/notify", express.urlencoded({ extended: false }), wrap(async (req, res) => {
    const b = req.body;
    const sig = md5(`${b.merchant_id}${b.order_id}${b.payhere_amount}${b.payhere_currency}${b.status_code}${md5(secret || "")}`);
    if (!secret || b.merchant_id !== id || b.md5sig !== sig) return res.sendStatus(400);
    if (b.status_code === "2" && b.payhere_currency === "LKR")
      await q("UPDATE orders SET status='paid', payment_ref=$1, paid_at=now() WHERE id=$2 AND total=$3 AND status<>'paid'", [b.payment_id, parseInt(b.order_id), Math.round(Number(b.payhere_amount))]);
    res.sendStatus(200);
  }));
};
