// One fluid home page for every screen size.
const DRINKS = [
  ["coffee", "Espresso", "Our espresso captures the purest form of coffee: strong, aromatic and full-bodied, made from beans roasted to perfection."],
  ["latte", "Latte", "Our latte blends rich espresso with velvety steamed milk for a smooth, creamy and endlessly comforting cup."],
  ["espresso", "Cold Brew", "Brewed slowly for a smooth, refreshing finish. Bold flavor with low acidity, served chilled."],
  ["coldbrew", "Coffee", "The heart of every cup. Rich in aroma, balanced in flavor and crafted to energize your day."],
];
const PHOTOS = { espresso: "coffee", latte: "latte", coldbrew: "espresso", coffee: "coldbrew" };
const menuDrinks = () => products.length
  ? products.map((p) => [PHOTOS[p.image] || p.image, p.name, DRINKS.find(([img]) => img === PHOTOS[p.image] && p.description === SHORT[p.image])?.[2] || p.description, p.id])
  : DRINKS.map((d) => [...d, "none"]);
// The starter descriptions are short, so the home page keeps its longer text until they are edited.
const SHORT = { espresso: "Strong, aromatic and full-bodied.", latte: "Rich espresso with velvety steamed milk.", coldbrew: "Smooth, low acidity, served chilled.", coffee: "Rich in aroma and balanced in flavor." };
const quote = (t, who, stars = 5) => `<blockquote class="m-quote">${"⭐".repeat(stars)}<p>“${t}”</p>— ${who}</blockquote>`;
pages.home = () => `<div class="hero"><h1>Savor the<br>Perfect Brew!</h1><p>Crafted with passion and precision, our coffee is more than a drink. It’s an experience.</p><a class="btn" href="#menu">Order Now</a></div>
<section id="s-about" class="why"><div><p>FEATURED</p><h2>Why Choose Us?</h2><p>We believe great coffee starts with great beans. That’s why we source only the finest, ethically-grown coffee from around the world. Roasted to perfection and brewed with passion, every cup we serve delivers warmth, richness, and a moment of calm in your day.</p></div><img class="m-feature" src="img/feature.jpg" alt="Latte being poured"></section>
<section id="s-menu" class="m-menu"><div class="grid">${menuDrinks().map(([img, name, text, id]) => `<article class="card center"><img src="${pic(img)}" alt="${esc(name)}"><h3>${esc(name)}</h3><p>${esc(text)}</p><button data-add="${id}">Order Now</button></article>`).join("")}</div></section>
<section class="reviews"><h2>Our Customer Review</h2>
<div class="slider"><button data-slide="-1" aria-label="Previous reviews">‹</button><div id="track">${SAMPLES}</div><button data-slide="1" aria-label="Next reviews">›</button></div></section>`;

// The review form sits under "My orders" in the cart, once there is an order.
const REVIEW_FORM = `<section class="reviews"><form data-review><h3>Add your review</h3><select name="rating" aria-label="Stars">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${"⭐".repeat(n)}</option>`).join("")}</select><textarea name="body" rows="3" maxlength="300" placeholder="Your review" required></textarea><button>Post review</button></form></section>`;
const cartPage = pages.cart;
pages.cart = async () => {
  const html = await cartPage();
  return localStorage.token && html.includes('class="order"') ? html + REVIEW_FORM : html;
};

// Reviews from the database come first, so a new one shows at the start of the row.
const SAMPLES = quote("Best coffee in town! The aroma hits you as soon as you walk in. The baristas are friendly and always get my order just right.", "Amanda R.") + quote("Great service, even better coffee. I tried their signature blend and now I’m hooked. Highly recommend!", "Priya D.");
async function loadReviews() {
  const track = $("#track");
  if (!track) return;
  const list = await api("/reviews").catch(() => []);
  track.innerHTML = list.map((r) => quote(esc(r.body), esc(r.name), r.rating)).join("") + SAMPLES;
  track.scrollLeft = 0;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-slide]");
  if (b) $("#track").scrollBy({ left: b.dataset.slide * $("#track").clientWidth, behavior: "smooth" });
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!f.matches("[data-review]")) return;
  try {
    await api("/reviews", Object.fromEntries(new FormData(f)));
    f.reset(); await loadReviews(); say("Review posted");
  } catch (err) { say(err.message); }
});

// Locations: show the shop, or any place typed in, on Google Maps.
const mapUrl = (place) => "https://maps.google.com/maps?output=embed&z=15&q=" + encodeURIComponent(place);
pages.locations = () => hero("Locations", "Come and visit us.", "coldbrew") + `<section class="narrow"><form data-map><input name="place" value="${esc(window.SHOP_ADDRESS || "Sri Lanka")}" aria-label="Location" required><button>Show on map</button></form><iframe id="map" title="Map" loading="lazy" src="${mapUrl(window.SHOP_ADDRESS || "Sri Lanka")}"></iframe></section>`;
document.addEventListener("submit", (e) => {
  if (e.target.matches("[data-map]")) $("#map").src = mapUrl(new FormData(e.target).get("place"));
});

const menu = (open) => { $("header").classList.toggle("open", open); $("#burger").setAttribute("aria-expanded", open); };
$("#burger").addEventListener("click", () => menu(!$("header").classList.contains("open")));
$("nav").addEventListener("click", () => menu(false));
document.addEventListener("click", (e) => { if (e.target.closest('.hero a[href="#menu"]')) $("#s-menu").scrollIntoView(); });

// Fade each block in the first time it scrolls into view.
function animate() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const running = new Map();
  const io = new IntersectionObserver((list) => list.forEach((x) => {
    if (!x.isIntersecting) return;
    running.get(x.target).play(); io.unobserve(x.target);
  }));
  document.querySelectorAll(".fig > .n > .n, .hero > *, main section > *:not(.grid), main .card, .m-quote").forEach((el, i) => {
    const a = el.animate([{ opacity: 0, translate: "0 28px" }, {}], { duration: 700, delay: (i % 4) * 90, easing: "ease-out", fill: "backwards" });
    a.pause(); running.set(el, a); io.observe(el);
  });
}
const figWire = wire;
wire = (route) => {
  menu(false);
  figWire(route);
  const inner = ["story", "team", "contact", "pricing", "credit", "faq", "privacy", "help", "terms", "locations"].includes(route);
  $("header").classList.toggle("over", inner || ["home", "about", "menu"].includes(route));
  $("header").classList.toggle("page", inner);
  if (["home", "about", "menu"].includes(route)) {
    $("header").hidden = false;
    requestAnimationFrame(() => ($("#s-" + route) ? $("#s-" + route).scrollIntoView() : scrollTo(0, 0)));
  }
  animate();
  loadReviews();
};
