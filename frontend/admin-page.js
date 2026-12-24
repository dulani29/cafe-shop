// Shop owner dashboard. The server enforces who may use it.
let isAdmin = false, checked = "", tab = "orders";
const plainNav = nav;
nav = () => {
  plainNav();
  if (isAdmin && localStorage.token) $("nav").insertAdjacentHTML("beforeend", '<a href="#admin">Admin</a>');
  const token = localStorage.token || "";
  if (token === checked) return;
  checked = token; isAdmin = false;
  if (token) api("/me").then((me) => { if (me.admin) { isAdmin = true; nav(); } }).catch(() => {});
};
const none = (what) => `<p>No ${what} yet.</p>`;
const when = (d) => new Date(d).toLocaleString();
const drinkForm = (p) => `<form class="drink" data-drink="${p?.id ?? ""}">${p ? `<img src="${pic(p.image)}" alt="${esc(p.name)}">` : ""}<div>
<label>Name<input name="name" value="${esc(p?.name ?? "")}" maxlength="60" required></label>
<label>Description<textarea name="description" maxlength="200" rows="3" required>${esc(p?.description ?? "")}</textarea></label>
<label>Price (Rs.)<input name="price" type="number" min="1" max="100000" value="${p?.price ?? ""}" required></label>
<label>${p ? "Change photo" : "Photo"}<input name="file" type="file" accept="image/*"></label>
<div class="acts"><button>${p ? "Save changes" : "Add coffee"}</button>${p ? `<button type="button" class="del" data-del="${p.id}" data-name="${esc(p.name)}">Delete</button>` : ""}</div></div></form>`;
// Shrinks the chosen photo so it is small enough to keep in the database.
async function shrink(file) {
  const img = await createImageBitmap(file), z = Math.min(1, 600 / Math.max(img.width, img.height));
  const c = Object.assign(document.createElement("canvas"), { width: img.width * z, height: img.height * z }), g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}
const views = {
  orders: (list) => list.map((o) => `<article class="order"><div><b>Order #${o.id}</b> · ${esc(o.name)} (${esc(o.email)})<small>${when(o.created_at)}</small><p>${esc(o.items)}</p></div>
<div><strong>Rs. ${o.total}</strong><em>${esc(o.progress || o.status)}</em>${o.status === "paid" ? `<span class="acts"><button data-progress="preparing" data-id="${o.id}">Preparing</button><button data-progress="ready" data-id="${o.id}">Ready</button></span>` : "<small>Waiting for payment</small>"}</div></article>`).join("") || none("orders"),
  messages: (list) => list.map((m) => `<article class="card"><b>${esc(m.name)}</b> · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a><small> ${when(m.created_at)}</small><p>${esc(m.message)}</p></article>`).join("") || none("messages"),
  products: (list) => `<details class="new"><summary>+ Add a new coffee</summary>${drinkForm()}</details><div class="drinks">${list.map(drinkForm).join("")}</div>`,
  reviews: (list) => list.map((r) => `<article class="card${r.hidden ? " off" : ""}"><b>${esc(r.name)}</b> ${"⭐".repeat(r.rating)}<p>${esc(r.body)}</p><button data-hide="${r.id}" data-to="${!r.hidden}">${r.hidden ? "Show again" : "Hide"}</button></article>`).join("") || none("reviews"),
};
const TABS = { orders: "Orders", messages: "Messages", products: "Drinks & prices", reviews: "Reviews" };
pages.admin = async () => {
  if (!localStorage.token) return pages.login();
  try {
    const list = await api(tab === "products" ? "/products" : "/admin/" + tab);
    if (tab === "products" && !(await api("/me")).admin) throw new Error("Admins only.");
    return `<section class="admin"><div class="top"><h1>Admin dashboard</h1><p>Manage your orders, menu, messages and reviews.</p></div><div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v}</button>`).join("")}<button data-tab="${tab}">↻ Refresh</button></div>${views[tab](list)}</section>`;
  } catch (e) { return `<section class="admin"><h1>Admin dashboard</h1><p>${esc(e.message)}</p></section>`; }
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-tab],[data-progress],[data-hide],[data-del]");
  if (!b) return;
  const d = b.dataset;
  try {
    if (d.tab) tab = d.tab;
    if (d.progress) await api("/admin/orders/" + d.id, { progress: d.progress });
    if (d.hide) await api("/admin/reviews/" + d.hide, { hidden: d.to === "true" });
    if (d.del) {
      if (!confirm(`Delete ${d.name} from the menu?`)) return;
      await api(`/admin/products/${d.del}/delete`, {});
      products = await api("/products");
      say("Drink deleted");
    }
    await render();
  } catch (err) { say(err.message); }
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!f.matches("[data-drink]")) return;
  const button = f.querySelector("button");
  button.disabled = true;
  try {
    const { file, ...body } = Object.fromEntries(new FormData(f));
    if (file.size) body.photo = await shrink(file);
    const id = f.dataset.drink;
    await api("/admin/products" + (id ? "/" + id : ""), body);
    products = await api("/products");
    await render();
    say(id ? "Drink saved" : "Coffee added");
  } catch (err) { say(err.message); }
  button.disabled = false;
});
