const hero = (title, sub, img = "hero") => `<div class="ph" style="background-image:linear-gradient(#281c10b0,#281c10b0),url(img/${img}.jpg)"><h1>${title}</h1><p>${sub}</p></div>`;
const cards = (list) => `<section class="grid">${list.map(([h, p]) => `<article class="card"><h3>${h}</h3><p>${p}</p></article>`).join("")}</section>`;
const info = (title, sub, list, img) => () => hero(title, sub, img) + cards(list);
Object.assign(pages, {
  story: info("About Us", "Where every cup feels like home.", [["Our beans", "Ethically grown coffee from around the world."], ["Our craft", "Small-batch brews, roasted and poured with care."], ["Our place", "Homemade treats and good company."]], "feature"),
  team: info("Our Team", "The people behind your cup.", [["Head Barista", "Add name and photo."], ["Roaster", "Add name and photo."], ["Cafe Manager", "Add name and photo."]], "latte"),
  pricing: () => hero("Pricing", "Simple prices, freshly brewed.", "coffee") + `<section class="grid">${products.map((p) => `<article class="card center"><img src="${pic(p.image)}" alt=""><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><p class="price">Rs. ${p.price}</p><button data-add="${p.id}">Add to cart</button></article>`).join("") || "<p>Start the backend to see prices.</p>"}</section>`,
  faq: () => hero("FAQ", "Quick answers to common questions.", "espresso") + `<section class="narrow">${[["How do I order?", "Choose a drink, open the cart and place your order."], ["Do I need an account?", "Yes, to place an order or write a review."], ["Can I pay online?", "Yes, after you place an order. A receipt is created once payment is confirmed."], ["I forgot my password.", "Use Forgot Password on the login page."], ["How do I see my orders?", "Open the cart to find My orders."]].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`,
  contact: () => hero("Contact Us", "We would love to hear from you.") + `<section class="split"><img src="img/feature.jpg" alt="Latte being poured"><div class="card"><h2>Send us a message</h2>${form("contact", field("name", "Name") + field("email", "Email", "email") + '<textarea name="message" rows="5" placeholder="Message" maxlength="1000" required></textarea>', "Send message")}</div></section>`,
  locations: info("Locations", "Come and visit us.", [["Address", "Add your shop address."], ["Opening hours", "Add your opening hours."]], "coldbrew"),
  help: info("Help", "Here is how to get things done.", [["Ordering", "Press Order Now, then open the cart."], ["Account", "Register or log in from the top menu."], ["Still stuck?", '<a href="#contact">Contact us</a>']]),
  credit: info("Credits", "What this site is made with.", [["Design", "Cafe Shop Figma design."], ["Fonts", "Alata and Alatsi (SIL Open Font License)."], ["Photos", "Supplied in the design file."]]),
  privacy: info("Privacy", "Draft text: review before launch.", [["What we store", "Name, email, hashed password, orders, reviews and messages."], ["In your browser", "Your login token and cart."], ["Your choice", "Contact us to have your data removed."]]),
  terms: info("Terms", "Draft text: review before launch.", [["Orders", "Orders are confirmed by the shop."], ["Payment", "Online payments are processed by the payment provider."], ["Reviews", "Keep reviews honest and respectful."]]),
});
const link = (h, t) => `<a href="#${h}">${t}</a>`;
const FOOTER = `<footer class="ft"><div><img src="img/logo.png" alt="" width="110"><p>Where every cup feels like home.<br>Small-batch brews, homemade treats, and good company.</p></div>
<div><h3>Company</h3>${link("story", "About us")}${link("team", "Our Teams")}${link("contact", "Contact")}</div>
<div><h3>Product</h3>${link("pricing", "Pricing")}${link("credit", "Credit")}${link("faq", "FAQ")}</div>
<div><h3>Support</h3>${link("privacy", "Privacy")}${link("help", "Help")}${link("terms", "Terms")}</div><small>© Copyright 2025. All Rights Reserved</small></footer>`;
const CART = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l3 13h11l3-9H6"/></svg>';
const G_ICON = "img/f/af94180e4c0ca50b5154683f4f0ebb477ca3253c";
const authPage = (id, title, sub, body) => `<div class="au"><div class="au-left"><form data-id="auth/${id}">
<a class="au-logo" href="#home" title="Back to home"><img src="img/logo.png" alt="Cafe Shop home"></a><h1>${title}</h1><p>${sub}</p>${body}</form></div>
<div class="au-right"><p>Where every cup feels like home.<br>Small-batch brews, homemade treats, and good company.</p></div></div>`;
const input = (name, label, type = "text") => `<label>${label}<input name="${name}" type="${type}" required ${type === "password" ? 'minlength="8"' : ""}></label>`;
pages.login = () => authPage("login", "Welcome", "Enter your email and password to access your account",
  input("email", "Email", "email") + input("password", "Password", "password") +
  `<a class="au-forgot" href="#forgot">Forgot Password</a><button>Log In</button><div id="google"><button type="button" class="au-google"><img src="${G_ICON}" alt="">Sign In With Google</button></div><p class="au-switch">Don’t have an account? <a href="#register">Register Here</a></p>`);
pages.register = () => authPage("register", "Create Account", "Join us and order your favourite cup",
  input("name", "User Name") + input("email", "Your Email", "email") + input("password", "Password", "password") +
  `<button>Register</button><p class="au-switch">Have already an account? <a href="#login">Login Here</a></p>`);
document.addEventListener("click", (e) => { if (e.target.closest(".au-google") && !GOOGLE_CLIENT_ID) say("Google sign-in is not set up yet"); });
pages.cart = async () => {
  const items = cartItems();
  const reward = localStorage.token ? await api("/loyalty").catch(() => null) : null;
  const orders = localStorage.token ? await api("/orders") : [];
  const count = items.reduce((t, p) => t + p.qty, 0), off = reward?.available && items.length ? Math.min(...items.map((p) => p.price)) : 0, total = items.reduce((t, p) => t + p.price * p.qty, 0) - off;
  const list = items.map((p) => `<article class="ci"><img src="${pic(p.image)}" alt=""><div><h3>${esc(p.name)}</h3><p>${esc(p.options)}</p><p>Rs. ${p.price} each</p><button class="ci-x" data-remove="${p.key}">Remove</button></div>
<div class="qty"><button data-qty="${p.key}" data-d="-1" aria-label="Less">−</button><b>${p.qty}</b><button data-qty="${p.key}" data-d="1" aria-label="More">+</button></div><strong>Rs. ${p.price * p.qty}</strong></article>`).join("");
  const body = items.length
    ? `<div class="cart-grid"><div>${list}<a href="#menu">← Add more drinks</a></div><aside class="sum"><h2>Order summary</h2><p><span>Items</span><span>${count}</span></p>${off ? `<p><span>Free drink reward</span><span>− Rs. ${off}</span></p>` : ""}<p class="tot"><span>Total</span><span>Rs. ${total}</span></p><button data-checkout>${localStorage.token ? "Proceed to payment" : "Log in to order"}</button><small>You pay on the next step.</small></aside></div>`
    : `<div class="empty">${CART}<h2>Your cart is empty</h2><p>Pick a drink to get started.</p><a class="btn" href="#menu">Browse drinks</a></div>`;
  const history = orders.map((o) => `<article class="order"><div><b>Order #${o.id}</b><small>${new Date(o.created_at).toLocaleString()}</small><p>${esc(o.items)}</p>${o.progress ? `<p class="gift">${o.progress === "ready" ? "✅ Ready to collect" : "☕ Being prepared"}</p>` : ""}${o.free ? '<p class="gift">🎁 Free drink included</p>' : ""}</div><div><strong>Rs. ${o.total}</strong><em>${esc(o.status)}</em>${o.status === "paid" ? `<a href="#receipt=${o.id}">View receipt</a>` : `<a href="#pay=${o.id}">Pay now</a>`}<button data-reorder="${o.id}">Reorder</button></div></article>`).join("");
  return hero("Your Cart", "Freshly brewed, just for you.", "coffee") + `<section class="cart">${rewardBox(reward)}${body}<h2>My orders</h2>${history || "<p>No orders yet.</p>"}</section>`;
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-qty]");
  if (!b) return;
  const id = b.dataset.qty, n = Math.min(cart[id] + Number(b.dataset.d), 20);
  if (n > 0) cart[id] = n; else delete cart[id];
  save(); render();
});
const orderId = () => parseInt(location.hash.split("=")[1]) || 0;
const lines = (o) => (o.lines || []).map((l) => `<p class="row"><span>${esc(l.name)} × ${l.n}</span><span>Rs. ${l.price * l.n}</span></p>`).join("") || `<p>${esc(o.items)}</p>`;
pages.pay = async () => {
  if (!localStorage.token) return pages.login();
  const o = await api("/orders/" + orderId());
  if (o.status === "paid") return pages.receipt();
  const action = o.mode === "demo" ? `<p class="note">Demo mode: no real money is taken.</p><button data-demo="${o.id}">Pay Rs. ${o.total} (demo)</button>`
    : o.mode === "off" ? '<p class="note">Online payment is not set up yet.</p>'
    : `<form data-pay="${o.id}">${field("phone", "Phone", "tel")}${field("address", "Address")}${field("city", "City")}<button>Pay Rs. ${o.total} with PayHere</button></form>`;
  return hero("Payment", `Order #${o.id}`, "coffee") + `<section><div class="sum pay">${lines(o)}<p class="row tot"><span>Total</span><span>Rs. ${o.total}</span></p>${action}</div></section>`;
};
pages.receipt = async () => {
  if (!localStorage.token) return pages.login();
  const o = await api("/orders/" + orderId()), paid = o.status === "paid";
  return `<section><div class="sum pay receipt"><img src="img/logo.png" alt="Cafe Shop" width="110"><h1>${paid ? "Payment Receipt" : "Payment pending"}</h1>
<p>${paid ? "Thank you for your order!" : "We have not received payment confirmation yet. Refresh in a moment."}</p>
<p class="row"><span>Order</span><span>#${o.id}</span></p><p class="row"><span>Customer</span><span>${esc(o.name)}</span></p><p class="row"><span>Email</span><span>${esc(o.email)}</span></p>
${paid ? `<p class="row"><span>Paid on</span><span>${new Date(o.paid_at).toLocaleString()}</span></p><p class="row"><span>Reference</span><span>${esc(o.payment_ref)}</span></p>` : ""}<hr>${lines(o)}<p class="row tot"><span>Total ${paid ? "paid" : "due"}</span><span>Rs. ${o.total}</span></p>
${paid ? "<button data-print>Print / Save as PDF</button>" : '<button data-reload>Refresh</button>'}<a href="#cart">Back to my orders</a></div></section>`;
};
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-demo],[data-print],[data-reload]");
  if (!t) return;
  if ("print" in t.dataset) return window.print();
  if (t.dataset.demo) {
    t.disabled = true;
    try { await api(`/orders/${t.dataset.demo}/demo-pay`, {}); location.hash = "receipt=" + t.dataset.demo; } catch (err) { say(err.message); t.disabled = false; }
  } else render();
});
document.addEventListener("submit", async (e) => {
  if (!e.target.dataset.pay) return;
  try {
    const { action, fields } = await api(`/orders/${e.target.dataset.pay}/payhere`, Object.fromEntries(new FormData(e.target)));
    const f = Object.assign(document.createElement("form"), { method: "post", action });
    for (const [name, value] of Object.entries(fields)) f.append(Object.assign(document.createElement("input"), { type: "hidden", name, value }));
    document.body.append(f); f.submit();
  } catch (err) { say(err.message); }
});
// Receipt ID and PDF download
const receiptId = (o) => `RCPT-${new Date(o.paid_at).getFullYear()}-${String(o.id).padStart(6, "0")}`;
const baseReceipt = pages.receipt;
let receiptOrder;
pages.receipt = async () => {
  let html = await baseReceipt();
  if (!localStorage.token) return html;
  receiptOrder = await api("/orders/" + orderId());
  if (receiptOrder.status !== "paid") return html;
  return html
    .replace('<p class="row"><span>Order</span>', `<p class="row"><span>Receipt ID</span><b>${receiptId(receiptOrder)}</b></p><p class="row"><span>Order</span>`)
    .replace("<button data-print>Print / Save as PDF</button>", "<button data-download>Download receipt (PDF)</button><button data-print>Print</button>");
};
async function downloadReceipt(o) {
  await document.fonts.ready;
  const logo = new Image(); logo.src = "img/logo.png"; await logo.decode();
  const items = o.lines?.length ? o.lines.map((l) => [`${l.name} × ${l.n}`, `Rs. ${l.price * l.n}`]) : [[o.items, ""]];
  const info = [["Receipt ID", receiptId(o)], ["Order", "#" + o.id], ["Customer", o.name], ["Email", o.email], ["Paid on", new Date(o.paid_at).toLocaleString()], ["Reference", o.payment_ref]];
  const W = 600, H = 420 + (info.length + items.length) * 34;
  const c = Object.assign(document.createElement("canvas"), { width: W * 2, height: H * 2 }), g = c.getContext("2d");
  g.scale(2, 2);
  g.fillStyle = "#e5d2bb"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#fae9d3"; g.fillRect(24, 24, W - 48, H - 48);
  g.drawImage(logo, W / 2 - 55, 40, 110, (110 * logo.height) / logo.width);
  const text = (t, x, y, size = 16, align = "left", font = "Alata") => { g.font = `${size}px ${font}`; g.textAlign = align; g.fillStyle = "#2d1c0d"; g.fillText(t, x, y, 340); };
  text("Payment Receipt", W / 2, 190, 30, "center", "Alatsi");
  let y = 240;
  const row = ([a, b], size) => { text(a, 56, y, size); text(b, W - 56, y, size, "right"); y += 34; };
  const rule = () => { g.fillStyle = "#c5ac95"; g.fillRect(56, y - 20, W - 112, 2); y += 16; };
  info.forEach((r) => row(r)); rule(); items.forEach((r) => row(r)); rule();
  row(["Total paid", `Rs. ${o.total}`], 22);
  text("Thank you for your order!", W / 2, y + 24, 16, "center");
  const pdf = new jspdf.jsPDF({ unit: "px", format: [W, H], orientation: H > W ? "p" : "l", hotfixes: ["px_scaling"] });
  pdf.addImage(c.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, W, H);
  pdf.save(receiptId(o) + ".pdf");
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-download]")) downloadReceipt(receiptOrder).catch(() => say("Could not create the PDF."));
});
