// Profile page and the admin "Sales" tab.
pages.profile = async () => {
  if (!localStorage.token) return pages.login();
  try {
    const [me, r] = await Promise.all([api("/profile"), api("/loyalty")]);
    const have = r.drinks % 10;
    const input = (name, label, type, extra = "") => `<label>${label}<input name="${name}" type="${type}" ${extra} required></label>`;
    return `<section class="profile"><h1>My profile</h1><p>${esc(me.email)}</p>
<div class="p-card p-loyal"><h2>Loyalty reward</h2><div class="cups" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<span class="${i < have ? "on" : ""}">☕</span>`).join("")}</div>
<p>${have} of 10 drinks. ${10 - have} more to a free drink.</p>${r.available ? `<p><b>🎁 You have ${r.available} free drink${r.available > 1 ? "s" : ""} ready.</b></p>` : ""}</div>
<div class="p-grid"><form class="p-card" data-profile="/profile"><h2>Name</h2>${input("name", "Your name", "text", `maxlength="60" value="${esc(me.name)}"`)}<button>Save name</button></form>
<form class="p-card" data-profile="/auth/password"><h2>Password</h2>${me.hasPassword ? input("current", "Current password", "password") : ""}${input("password", "New password", "password", 'minlength="8" maxlength="72"')}<button>Change password</button></form></div></section>`;
  } catch (e) { return `<section class="profile"><h1>My profile</h1><p>${esc(e.message)}</p></section>`; }
};
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!f.matches("[data-profile]")) return;
  e.preventDefault();
  try {
    const data = await api(f.dataset.profile, Object.fromEntries(new FormData(f)));
    if (f.dataset.profile === "/auth/password") f.reset();
    say(data.message);
  } catch (err) { say(err.message); }
});
const navBeforeProfile = nav;
nav = () => {
  navBeforeProfile();
  if (localStorage.token) $("nav").insertAdjacentHTML("beforeend", '<a href="#profile">Profile</a>');
};

TABS.sales = "Sales";
let report;
const rs = (n) => "Rs. " + n.toLocaleString("en-LK");
const stat = (label, value, note = "") => `<div class="p-card"><p>${label}</p><strong>${value}</strong><p>${note}</p></div>`;
const bars = (rows, label, value, text) => {
  const top = Math.max(1, ...rows.map(value));
  return rows.map((r) => `<div class="bar"><span>${esc(label(r))}</span><progress max="${top}" value="${value(r)}"></progress><b>${text(r)}</b></div>`).join("") || "<p>No sales in these dates.</p>";
};
const reportView = (s) => {
  report = s;
  return `<div class="p-grid stats">${stat("Income", rs(s.income), `${s.count} paid orders`)}${stat("Average order", rs(s.average))}${stat("Drinks sold", s.sold)}${stat("Free drinks given", s.free)}</div>
<div class="p-card"><h2>Income by day</h2>${bars(s.days, (d) => d.date, (d) => d.income, (d) => rs(d.income))}</div>
<div class="p-card"><h2>Drinks sold</h2>${bars(s.drinks, (d) => d.name, (d) => d.sold, (d) => `${d.sold} · ${rs(d.income)}`)}</div>`;
};
views.sales = (s) => `<div class="p-grid stats">${stat("Today’s income", rs(s.today), `${s.todayOrders} paid orders`)}${stat("This month’s income", rs(s.month), `${s.monthOrders} paid orders`)}</div>
<form class="p-card range" data-range><label>From<input type="date" name="from" value="${s.from}" required></label><label>To<input type="date" name="to" value="${s.to}" required></label><button>Show report</button>
<button type="button" data-download="pdf">Download PDF</button><button type="button" data-download="csv">Download CSV</button></form><div id="report">${reportView(s)}</div>`;
document.addEventListener("submit", async (e) => {
  if (!e.target.matches("[data-range]")) return;
  e.preventDefault();
  try {
    const data = await api("/admin/sales?" + new URLSearchParams(new FormData(e.target)));
    $("#report").innerHTML = reportView(data);
  } catch (err) { say(err.message); }
});

function downloadCsv(s) {
  // A leading quote mark stops Excel running text such as =1+1 as a formula.
  const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rows = [["Order", "Paid at", "Customer", "Items", "Total (Rs.)"], ...s.orders.map((o) => [o.id, o.at, o.customer, o.items, o.total]), ["", "", "", "Total", s.income]];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = `sales-${s.from}-to-${s.to}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function downloadPdf(s) {
  const logo = new Image(); logo.src = "img/logo.png";
  await logo.decode().catch(() => {});
  const pdf = new jspdf.jsPDF(); // A4, in mm
  const DARK = "#2d1c0d", MID = "#7a5539", CREAM = "#fae9d3", TAN = "#e5d2bb", GREY = "#6d5a4e";
  let y;
  const text = (t, x, ty, size = 10, color = DARK, bold = false, align = "left") => {
    pdf.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size).setTextColor(color);
    pdf.text(String(t), x, ty, { align });
  };
  const box = (x, by, w, h, color, r = 0) => { pdf.setFillColor(color); r ? pdf.roundedRect(x, by, w, h, r, r, "F") : pdf.rect(x, by, w, h, "F"); };
  // Cuts long text so it stays inside its column.
  const fit = (t, w, size = 9) => {
    pdf.setFont("helvetica", "normal").setFontSize(size);
    const full = String(t); let out = full;
    while (out && pdf.getTextWidth(out + (out === full ? "" : "...")) > w) out = out.slice(0, -1);
    return out === full ? out : out + "...";
  };
  const room = (h) => { if (y + h > 280) { pdf.addPage(); y = 18; return true; } return false; };
  const heading = (t) => { room(28); y += 8; text(t, 14, y, 12, DARK, true); box(14, y + 2.5, 182, 0.3, TAN); y += 7; };
  // columns: [title, x, align]
  const table = (title, columns, rows, total) => {
    heading(title);
    const header = () => { box(14, y, 182, 8, CREAM); box(14, y + 8, 182, 0.5, DARK); columns.forEach(([t, x, align]) => text(t, x, y + 5.4, 9, DARK, true, align)); y += 8.5; };
    header();
    rows.forEach((row, i) => {
      if (room(7)) header();
      if (i) box(14, y, 182, 0.2, TAN);
      row.forEach((v, c) => text(v, columns[c][1], y + 4.8, 9, DARK, false, columns[c][2]));
      y += 7;
    });
    if (!rows.length) { text("No sales in these dates.", 18, y + 5, 9, GREY); y += 8; }
    else {
      box(14, y, 182, 0.3, TAN);
      if (total) { room(9); box(14, y, 182, 0.6, DARK); total.forEach((v, c) => text(v, columns[c][1], y + 5.8, 9, DARK, true, columns[c][2])); y += 9; }
    }
  };

  const date = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  box(0, 0, 210, 5, DARK);
  if (logo.naturalWidth) { const w = 24, h = Math.min(22, (w * logo.naturalHeight) / logo.naturalWidth); pdf.addImage(logo, "PNG", 14, 23 - h / 2, w, h); }
  text("Cafe Shop", 42, 21, 17, DARK, true);
  text(window.SHOP_ADDRESS || "Sri Lanka", 42, 27, 9, GREY);
  text("Sales Report", 196, 20, 20, DARK, true, "right");
  text(`Period: ${date(s.from)} to ${date(s.to)}`, 196, 27, 9, GREY, false, "right");
  text(`Generated: ${new Date().toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}`, 196, 32, 9, GREY, false, "right");
  box(14, 38, 182, 0.6, DARK);
  y = 40;
  heading("Summary");
  [["Total income", rs(s.income)], ["Paid orders", s.count], ["Average order", rs(s.average)], ["Drinks sold", s.sold], ["Free drinks", s.free]].forEach(([label, value], i) => {
    const x = 14 + i * 36.4;
    if (i) box(x - 3, y, 0.3, 15, TAN);
    text(label, x, y + 4, 8, GREY);
    text(value, x, y + 12, String(value).length > 11 ? 11 : 14, DARK, true);
  });
  y += 17;
  const best = s.drinks[0];
  if (best) { text(fit(`Best-selling drink: ${best.name} (${best.sold} of ${s.sold} drinks).`, 180), 14, y + 3, 9, DARK); y += 5; }

  // Shows the owner when the shop is busiest, to plan staff and stock.
  const times = [["Morning (5 am - 12 pm)", 5, 12], ["Afternoon (12 pm - 5 pm)", 12, 17], ["Evening (5 pm - 9 pm)", 17, 21], ["Night (9 pm - 5 am)", 21, 5]].map(([label, from, to]) => {
    const list = s.orders.filter((o) => { const h = Number(o.at.slice(11, 13)); return from < to ? h >= from && h < to : h >= from || h < to; });
    return { label, count: list.length, income: list.reduce((t, o) => t + o.total, 0) };
  });
  table("Sales by time of day", [["Time", 18], ["Orders", 112, "right"], ["Income", 156, "right"], ["Share", 192, "right"]],
    times.map((t) => [t.label, t.count, rs(t.income), `${((t.income / s.income) * 100 || 0).toFixed(1)}%`]), ["Total", s.count, rs(s.income), s.income ? "100%" : "0%"]);
  const gross = s.drinks.reduce((t, d) => t + d.income, 0);
  table("Drink performance", [["Drink", 18], ["Quantity", 112, "right"], ["Sales", 156, "right"], ["Share", 192, "right"]],
    s.drinks.map((d) => [fit(d.name, 75), d.sold, rs(d.income), `${((d.income / gross) * 100 || 0).toFixed(1)}%`]), ["Total", s.sold, rs(gross), "100%"]);
  if (gross > s.income) { text(`Sales are before free drink discounts of ${rs(gross - s.income)}.`, 14, y + 4, 8, GREY); y += 5; }
  table("Order details", [["Order", 18], ["Paid at", 34], ["Customer", 68], ["Items", 104], ["Total", 192, "right"]],
    s.orders.map((o) => [`#${o.id}`, o.at, fit(o.customer, 33), fit(o.items, 64), rs(o.total)]), ["", "", "", "Total income", rs(s.income)]);
  room(28); y += 22;
  [["Prepared by", 14], ["Approved by", 126]].forEach(([label, x]) => { box(x, y, 70, 0.3, DARK); text(label, x, y + 5, 9, GREY); });

  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    box(14, 286, 182, 0.3, TAN);
    text("Cafe Shop  |  Confidential: for internal use", 14, 291, 8, GREY);
    text(`Page ${p} of ${pages}`, 196, 291, 8, GREY, false, "right");
  }
  pdf.save(`sales-${s.from}-to-${s.to}.pdf`);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-download]");
  if (!b || !report) return;
  Promise.resolve().then(() => (b.dataset.download === "pdf" ? downloadPdf : downloadCsv)(report)).catch(() => say("Could not create the report."));
});

document.head.insertAdjacentHTML("beforeend", `<style>
.profile{max-width:900px;margin:auto}.p-card{background:#fae9d3;border-radius:16px;padding:1.4rem;box-shadow:0 6px 20px #281c1022;margin-bottom:1.2rem}
.p-card h2{margin-top:0}.p-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:1.2rem;align-items:start}
form.p-card{max-width:none;margin:0}.p-card label{display:grid;gap:.3rem}.p-card input{width:100%;background:#fff;border:1px solid #c5ac95}
.cups{display:flex;flex-wrap:wrap;gap:.5rem;font-size:1.8rem}.cups span{opacity:.25}.cups .on{opacity:1}
.stats{margin-bottom:1.2rem;align-items:stretch}.stats .p-card{margin:0}.stats strong{font:2.4rem Alatsi,sans-serif}.stats p{margin:.2rem 0;color:#6d5a4e}
.admin .range{margin-bottom:1.2rem;display:flex;flex-wrap:wrap;gap:.7rem;align-items:end}.admin .range input{width:auto}
.bar{display:grid;grid-template-columns:minmax(80px,160px) 1fr minmax(3rem,max-content);gap:.8rem;align-items:center;margin:.6rem 0}.bar progress{width:100%;accent-color:#7a5539}.bar b{text-align:right}
</style>`);
