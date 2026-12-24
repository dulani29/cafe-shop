// Drink options, reorder and the loyalty reward.
let OPTIONS;
const loadOptions = async () => (OPTIONS ||= await api("/options"));
const DEFAULTS = ["Regular", "Normal sugar", "No milk"];
const priceOf = (p, size, milk) => p.price + (OPTIONS?.size[size] || 0) + (OPTIONS?.milk[milk] || 0);

// A cart key is "productId|size|sugar|milk". Older carts hold only the id.
const cartItems = () => Object.entries(cart).map(([key, qty]) => {
  const [id, size = DEFAULTS[0], sugar = DEFAULTS[1], milk = DEFAULTS[2]] = key.split("|");
  const p = products.find((x) => String(x.id) === id);
  return p && { ...p, key, qty, options: `${size}, ${sugar}, ${milk}`, price: priceOf(p, size, milk) };
}).filter(Boolean);
const addToCart = (key, n = 1) => { cart[key] = Math.min((cart[key] || 0) + n, 20); };

const rewardBox = (r) => !r ? "" : `<div class="reward">${r.available
  ? `<b>🎁 You have a free drink!</b> It comes off your next order (the cheapest drink).`
  : `<b>${10 - (r.drinks % 10)} more to a free drink</b>`}</div>`;

const picker = document.body.appendChild(document.createElement("dialog"));
picker.id = "picker";
function openPicker(p, goToCart) {
  const select = (name, label, chosen) => `<label>${label}<select name="${name}">${Object.entries(OPTIONS[name]).map(([v, extra]) => `<option value="${v}" ${v === chosen ? "selected" : ""}>${v}${extra ? ` (+Rs. ${extra})` : ""}</option>`).join("")}</select></label>`;
  picker.innerHTML = `<h3>${esc(p.name)}</h3>${select("size", "Size", "Regular")}${select("sugar", "Sugar", "Normal sugar")}${select("milk", "Milk", p.name === "Latte" ? "Full cream milk" : "No milk")}<button type="button" id="p-add"></button><button type="button" id="p-close">Cancel</button>`;
  const value = (n) => picker.querySelector(`[name="${n}"]`).value;
  const update = () => { $("#p-add").textContent = `Add to cart · Rs. ${priceOf(p, value("size"), value("milk"))}`; };
  picker.onchange = update; update();
  $("#p-close").onclick = () => picker.close();
  $("#p-add").onclick = () => {
    addToCart([p.id, value("size"), value("sugar"), value("milk")].join("|"));
    save(); picker.close(); say("Added to cart");
    if (goToCart) location.hash = "cart";
  };
  picker.showModal();
}
addEventListener("hashchange", () => picker.close());

// Runs before the older handlers, so "Order Now" opens the choices first.
document.addEventListener("click", async (e) => {
  const add = e.target.closest("[data-add]");
  if (!add || add.dataset.add === "none") return;
  e.stopPropagation();
  const p = products.find((x) => String(x.id) === add.dataset.add);
  if (!p) return;
  try { await loadOptions(); openPicker(p, Boolean(add.closest(".m-menu"))); } catch { say("Cannot load drink options. Restart the backend."); }
}, true);

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-reorder]");
  if (!b) return;
  try {
    const o = (await api("/orders")).find((x) => String(x.id) === b.dataset.reorder);
    // Orders made before drink options have names only.
    const lines = o.lines || o.items.split(", ").map((t) => ({ name: t.replace(/ x\d+$/, ""), n: Number(t.match(/x(\d+)$/)?.[1] || 1), price: 1 }));
    let added = 0;
    for (const l of lines.filter((x) => x.price > 0)) {
      const p = products.find((x) => (l.id ? x.id === l.id : x.name === l.name));
      if (!p) continue;
      addToCart([p.id, l.size || DEFAULTS[0], l.sugar || DEFAULTS[1], l.milk || DEFAULTS[2]].join("|"), l.n);
      added++;
    }
    if (!added) return say("Those drinks are no longer on the menu.");
    save(); await render(); scrollTo(0, 0); say("Added to cart");
  } catch (err) { say(err.message); }
});
// Cart prices need the option list.
const plainCart = pages.cart;
pages.cart = async () => { await loadOptions().catch(() => {}); return plainCart(); };

// Free drink receipt: a coupon-style keepsake for orders that used the reward.
const freeDrink = (o) => {
  const off = -(o.lines.find((l) => l.price < 0)?.price || 0);
  return { off, name: o.lines.find((l) => l.price === off)?.name || "Drink", code: `FREE-${String(o.id).padStart(6, "0")}` };
};
let voucherOrder;
const rewardReceipt = pages.receipt;
pages.receipt = async () => {
  const html = await rewardReceipt();
  if (!localStorage.token) return html;
  const o = await api("/orders/" + orderId());
  if (o.status !== "paid" || !o.free) return html;
  voucherOrder = o;
  const f = freeDrink(o);
  return `<section class="voucher-wrap"><div class="voucher"><div class="v-main"><p class="v-cup">☕</p><h2>This one’s on us!</h2><p>${esc(f.name)}</p><p class="v-price"><s>Rs. ${f.off}</s> FREE</p></div>
<div class="v-stub"><p>Thank you, ${esc(o.name)}. Enjoy your next visit.</p><b>${f.code}</b><button data-voucher>Download free drink receipt</button></div></div></section>` + html;
};
async function downloadVoucher(o) {
  await document.fonts.ready;
  const f = freeDrink(o), W = 600, H = 420;
  const c = Object.assign(document.createElement("canvas"), { width: W * 2, height: H * 2 }), g = c.getContext("2d");
  g.scale(2, 2);
  g.fillStyle = "#2d1c0d"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#c5ac95"; g.lineWidth = 2; g.strokeRect(16, 16, W - 32, H - 32);
  g.setLineDash([8, 6]); g.beginPath(); g.moveTo(32, 290); g.lineTo(W - 32, 290); g.stroke();
  const text = (t, y, size, color = "#fef2e6", font = "Alata") => { g.font = `${size}px ${font}`; g.textAlign = "center"; g.fillStyle = color; g.fillText(t, W / 2, y, W - 80); };
  text("CAFE SHOP", 62, 16, "#c5ac95");
  text("This one’s on us!", 120, 44, "#fef2e6", "Alatsi");
  text(f.name, 170, 18);
  text("FREE", 240, 56, "#f0c27b", "Alatsi");
  text(`You saved Rs. ${f.off}`, 270, 16, "#c5ac95");
  text(`${f.code}  •  Order #${o.id}`, 330, 18);
  text(`${o.name}  •  ${new Date(o.paid_at).toLocaleString()}`, 362, 15, "#c5ac95");
  text("Where every cup feels like home.", 388, 14, "#c5ac95");
  const pdf = new jspdf.jsPDF({ unit: "px", format: [W, H], orientation: "l", hotfixes: ["px_scaling"] });
  pdf.addImage(c.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, W, H);
  pdf.save(f.code + ".pdf");
}
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-voucher]")) downloadVoucher(voucherOrder).catch(() => say("Could not create the PDF."));
});
