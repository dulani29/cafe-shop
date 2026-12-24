const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let cart = {}, products = [], cartKey;
delete localStorage.cart; // the old cart was shared by everyone using this browser
// Each account has its own cart. A guest's picks move into the account at log in.
function loadCart() {
  let id = "guest";
  try { if (localStorage.token) id = JSON.parse(atob(localStorage.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).id; } catch {}
  if (cartKey === "cart:" + id) return;
  cartKey = "cart:" + id;
  cart = JSON.parse(localStorage[cartKey] || "{}");
  if (id === "guest") return;
  for (const [k, n] of Object.entries(JSON.parse(localStorage["cart:guest"] || "{}"))) cart[k] = Math.min((cart[k] || 0) + n, 20);
  localStorage[cartKey] = JSON.stringify(cart);
  delete localStorage["cart:guest"];
}
const pic = (i) => (i.startsWith("data:image/") ? esc(i) : `img/${i}.jpg`);
const say = (t) => { $("#msg").textContent = t; setTimeout(() => ($("#msg").textContent = ""), 4000); };
async function api(path, body) {
  const res = await fetch(API_URL + "/api" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + (localStorage.token || "") },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && localStorage.token) { delete localStorage.token; nav(); }
    throw new Error(data.error);
  }
  return data;
}
const field = (name, label, type = "text") => `<input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" required ${name === "password" ? 'minlength="8"' : ""}>`;
const form = (id, fields, button) => `<form data-id="${id}">${fields}<button>${button}</button></form>`;
const auth = (title, body) => `<div class="auth"><div><h1>${title}</h1>${body}</div><img src="img/auth.jpg" alt=""></div>`;

function design(name) {
  const d = DESIGN[name], z = document.documentElement.clientWidth / 1440;
  const html = `<div class="fig" style="height:${d.h}px;zoom:${z}">${d.html}</div>`;
  return name === "home" ? html : `<form data-id="auth/${name}">${html}</form>`;
}
function wire(route) {
  if (!$(".fig")) return;
  const buys = [...document.querySelectorAll(".fig .n")].filter((n) => n.querySelector(":scope > span")?.textContent.trim() === "Order Now");
  const at = (n) => (n.parentElement.children.length < 3 ? n.parentElement : n).getBoundingClientRect();
  buys.sort((a, b) => at(a).top - at(b).top);
  buys.shift()?.setAttribute("data-go", "menu");
  buys.sort((a, b) => at(a).left - at(b).left).forEach((b, i) => {
    const el = b.parentElement.children.length < 3 ? b.parentElement : b;
    el.dataset.add = products[i]?.id ?? "none";
  });
  if (localStorage.token) document.querySelectorAll('.fig [data-go="login"] span').forEach((s) => (s.textContent = "Log out"));
  if (localStorage.token) document.querySelectorAll('.fig [data-go="login"]').forEach((n) => (n.dataset.go = "logout"));
  const y = { about: 730, menu: 1303, home: 0 }[route];
  if (y !== undefined) scrollTo(0, y * (document.documentElement.clientWidth / 1440));
}
const pages = {
  review: () => `<section><h2>Write a review</h2>${localStorage.token ? form("reviews", '<input name="rating" type="number" min="1" max="5" value="5" aria-label="Stars"><textarea name="body" placeholder="Your review" maxlength="300" required></textarea>', "Post review") : '<a href="#login">Log in to write a review</a>'}<p><a href="#home">Back</a></p></section>`,
  home: () => design("home"),
  login: () => design("login"),
  register: () => design("register"),
  forgot: () => auth("Reset password", form("auth/forgot", field("email", "Email", "email"), "Send reset link")),
  reset: () => auth("New password", form("auth/reset", field("password", "New password", "password"), "Save password")),
  async cart() {
    const items = products.filter((p) => cart[p.id]);
    const orders = localStorage.token ? await api("/orders") : [];
    return `<section><h2>Your cart</h2>${items.map((p) => `<p>${esc(p.name)} × ${cart[p.id]} = Rs. ${p.price * cart[p.id]} <button data-remove="${p.id}">Remove</button></p>`).join("") || "<p>Your cart is empty. <a href='#menu'>Pick a drink</a>.</p>"}
${items.length ? `<h3>Total: Rs. ${items.reduce((t, p) => t + p.price * cart[p.id], 0)}</h3><button data-checkout>Place order</button>` : ""}
<h2>My orders</h2>${orders.map((o) => `<p>#${o.id}, ${new Date(o.created_at).toLocaleString()}: ${esc(o.items)}, Rs. ${o.total} (${o.status})</p>`).join("") || "<p>No orders yet.</p>"}</section>`;
  },
};
function nav() {
  loadCart();
  $("#cart").innerHTML = `${CART}<b>${Object.values(cart).reduce((a, b) => a + b, 0)}</b>`;
  $("nav").innerHTML = `<a href="#home">Home</a><a href="#about">About</a><a href="#locations">Locations</a><a href="#contact">Contact</a><a href="#cart">Cart (${Object.values(cart).reduce((a, b) => a + b, 0)})</a>` + (localStorage.token ? '<a href="#logout">Log out</a>' : '<a href="#login">Login/Register</a>');
}
async function render() {
  const [route] = location.hash.slice(1).split("=");
  $("header").hidden = ["", "home", "about", "menu", "login", "register"].includes(route);
  if (route === "logout") { delete localStorage.token; return (location.hash = "home"); }
  nav();
  try {
    if (!products.length) products = await api("/products").catch(() => (say("Backend is not running"), []));
    $("main").innerHTML = await (pages[route] || pages.home)();
    wire(route || "home");
    if (!["login", "register", "forgot", "reset"].includes(route)) $("main").insertAdjacentHTML("beforeend", FOOTER);
    if (pages[route]) scrollTo(0, 0);
    $("#cart").hidden = ["login", "register", "cart", "pay", "receipt", "admin"].includes(route);
    if (route === "login" && GOOGLE_CLIENT_ID && window.google) {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: async (r) => signedIn(await api("/auth/google", { credential: r.credential })) });
      $("#google").innerHTML = ""; google.accounts.id.renderButton($("#google"), {});
    }
  } catch (e) { say(e.message); }
}
function signedIn(data) { localStorage.token = data.token; location.hash = "home"; say("Signed in"); }
const save = () => { localStorage[cartKey] = JSON.stringify(cart); nav(); $("#cart").hidden = location.hash === "#cart"; };
document.addEventListener("click", async (e) => {
  const t = e.target.closest("[data-add],[data-remove],[data-checkout],[data-go]");
  if (!t) return;
  const d = t.dataset;
  if (d.go) location.hash = d.go;
  if (d.go === "menu") scrollTo({ top: 1303 * (document.documentElement.clientWidth / 1440), behavior: "smooth" });
  if (d.add === "none") return say("Cannot load drinks. Start the backend, then refresh.");
  if (d.add && t.closest(".fig,.m-menu")) { cart[d.add] = Math.min((cart[d.add] || 0) + 1, 20); save(); location.hash = "cart"; return; }
  if (d.add) { cart[d.add] = Math.min((cart[d.add] || 0) + 1, 20); save(); say("Added to cart"); }
  if (d.remove) { delete cart[d.remove]; save(); render(); }
  if ("checkout" in d) {
    if (!localStorage.token) return (location.hash = "login");
    t.disabled = true;
    try { const o = await api("/orders", { items: cart }); cart = {}; save(); location.hash = "pay=" + o.id; return; } catch (err) { say(err.message); }
    render();
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = e.target.dataset.id;
  if (!id) return;
  const body = Object.fromEntries(new FormData(e.target));
  if (id === "auth/reset") body.token = location.hash.split("=")[1];
  try {
    const data = await api("/" + id, body);
    if (data.token) return signedIn(data);
    say(data.message); e.target.reset();
    if (id === "auth/reset") location.hash = "login";
    if (id === "reviews") render();
  } catch (err) { say(err.message); }
});
addEventListener("hashchange", render);
addEventListener("DOMContentLoaded", render);
