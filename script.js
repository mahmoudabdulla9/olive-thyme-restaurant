/* Olive & Thyme — interactions */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Preloader ---------- */
window.addEventListener("load", () => {
  setTimeout(() => {
    $("#preloader").classList.add("hide");
    document.body.classList.add("loaded");
  }, 900);
});
// Safety net if some image is slow
setTimeout(() => { $("#preloader").classList.add("hide"); document.body.classList.add("loaded"); }, 4000);

/* ---------- Header / scroll ---------- */
const header = $("#header");
const toTop = $("#toTop");
const sections = $$("main section[id]");
const navAnchors = $$(".nav-links a[href^='#']");
function onScroll() {
  const y = window.scrollY;
  header.classList.toggle("scrolled", y > 60);
  toTop.classList.toggle("show", y > 700);
  let current = "home";
  sections.forEach(sec => { if (y + 140 >= sec.offsetTop) current = sec.id; });
  navAnchors.forEach(a => a.classList.toggle("active", a.getAttribute("href") === `#${current}`));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* ---------- Mobile menu ---------- */
const menuBtn = $("#mobileMenu");
const navLinks = $("#navLinks");
function setMenu(open) {
  navLinks.classList.toggle("open", open);
  menuBtn.classList.toggle("open", open);
  header.classList.toggle("menu-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("locked", open);
}
menuBtn.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
navLinks.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

/* ---------- Hero slideshow ---------- */
const slides = $$(".hero-slide");
const heroDots = $$("#heroDots button");
let slideIndex = 0, slideTimer;
function goSlide(i) {
  slideIndex = (i + slides.length) % slides.length;
  slides.forEach((s, n) => s.classList.toggle("active", n === slideIndex));
  heroDots.forEach((d, n) => d.classList.toggle("active", n === slideIndex));
}
function startSlides() { clearInterval(slideTimer); slideTimer = setInterval(() => goSlide(slideIndex + 1), 6000); }
heroDots.forEach((d, n) => d.addEventListener("click", () => { goSlide(n); startSlides(); }));
startSlides();

/* ---------- Reveal on scroll + counters ---------- */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const siblings = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
    el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 4) * 0.12}s`;
    el.classList.add("in");
    const counter = el.querySelector("[data-count]");
    if (counter) countUp(counter);
    revealObs.unobserve(el);
  });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach(el => revealObs.observe(el));

function countUp(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  const start = performance.now(), dur = 1800;
  const tick = now => {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Parallax backgrounds ---------- */
const parallaxEls = $$(".stats-bg, .quote-bg");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function parallax() {
  if (reduceMotion) return;
  parallaxEls.forEach(el => {
    const rect = el.parentElement.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const offset = (rect.top + rect.height / 2 - innerHeight / 2) * -0.15;
    el.style.transform = `translate3d(0, ${offset}px, 0)`;
  });
}
window.addEventListener("scroll", () => requestAnimationFrame(parallax), { passive: true });
parallax();

/* ---------- Toast ---------- */
const toast = $("#toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

/* ---------- Menu filter & search ---------- */
const search = $("#menuSearch");
function applyFilters() {
  const active = $(".filter.active").dataset.filter;
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  $$(".food-card").forEach(card => {
    const show = (active === "all" || card.dataset.category === active) && card.dataset.name.includes(query);
    card.hidden = !show;
    if (show) visible++;
  });
  $("#emptyState").hidden = visible !== 0;
}
$("#filters").addEventListener("click", e => {
  const btn = e.target.closest(".filter");
  if (!btn) return;
  $$(".filter").forEach(b => b.classList.toggle("active", b === btn));
  applyFilters();
});
search.addEventListener("input", applyFilters);
document.addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("#menu").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => search.focus(), 400);
  }
});

/* ---------- Cart ---------- */
const products = $$(".food-card").map(card => ({
  id: card.dataset.id,
  name: card.querySelector("h3").textContent,
  price: Number(card.dataset.price),
  image: card.querySelector("img").src
}));
const cart = new Map();
const cartDrawer = $("#cartDrawer");
const cartOverlay = $("#cartOverlay");
const cartItems = $("#cartItems");
const money = n => `$${n.toFixed(2)}`;

function openCart() {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("show");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("show");
  cartDrawer.setAttribute("aria-hidden", "true");
  if (!navLinks.classList.contains("open")) document.body.classList.remove("locked");
}
function addToCart(id) {
  const item = products.find(p => p.id === id);
  if (!item) return;
  const existing = cart.get(id);
  cart.set(id, { ...item, qty: existing ? existing.qty + 1 : 1 });
  renderCart();
  const btn = $("#openCart");
  btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump");
  showToast(`${item.name} added to your order ✦`);
}
function changeQty(id, delta) {
  const item = cart.get(id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart.delete(id);
  renderCart();
}
function cartTotal() { return [...cart.values()].reduce((s, i) => s + i.qty * i.price, 0); }
function renderCart() {
  const count = [...cart.values()].reduce((s, i) => s + i.qty, 0);
  $("#cartCount").textContent = count;
  $("#drawerCount").textContent = `(${count})`;
  $("#subtotal").textContent = money(cartTotal());
  if (!count) {
    cartItems.innerHTML = `<div class="cart-empty"><span>✦</span><h3>Your order is empty</h3><p>Discover our seasonal menu and add a few favorites.</p><button class="btn btn-outline" data-action="browse">Browse the menu</button></div>`;
    return;
  }
  cartItems.innerHTML = [...cart.values()].map(item => `
    <div class="cart-line">
      <img src="${item.image}" alt="">
      <div><h4>${item.name}</h4><small>${money(item.price)}</small>
        <div class="qty-control">
          <button data-action="minus" data-id="${item.id}" aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button data-action="plus" data-id="${item.id}" aria-label="Increase quantity">+</button>
          <button class="remove-item" data-action="remove" data-id="${item.id}">Remove</button>
        </div>
      </div>
      <span class="line-total">${money(item.price * item.qty)}</span>
    </div>`).join("");
}
$("#menuGrid").addEventListener("click", e => {
  const btn = e.target.closest(".quick-add");
  if (btn) addToCart(btn.closest(".food-card").dataset.id);
});
cartItems.addEventListener("click", e => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id } = btn.dataset;
  if (action === "plus") changeQty(id, 1);
  if (action === "minus") changeQty(id, -1);
  if (action === "remove") { cart.delete(id); renderCart(); }
  if (action === "browse") { closeCart(); $("#menu").scrollIntoView({ behavior: "smooth" }); }
});
$("#openCart").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

/* ---------- Modal ---------- */
const modal = $("#orderModal");
let modalMode = "order";
function openModal({ title, text, total, mode }) {
  modalMode = mode;
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = text;
  $("#modalTotalRow").hidden = total == null;
  if (total != null) $("#modalTotal").textContent = money(total);
  modal.classList.add("show");
}
function closeModal() { modal.classList.remove("show"); }
$("#checkoutBtn").addEventListener("click", () => {
  if (!cart.size) { showToast("Your order is empty — choose a dish first."); return; }
  openModal({ title: "Thank you", text: "Your demo order is ready. On a live website this step connects to WhatsApp or an online ordering system.", total: cartTotal(), mode: "order" });
});
$("#closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
$("#doneBtn").addEventListener("click", () => {
  closeModal();
  if (modalMode === "order") { closeCart(); cart.clear(); renderCart(); showToast("Thank you for your order ✦"); }
});

/* ---------- Reservation form ---------- */
const resDate = $("#resDate");
const today = new Date();
resDate.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
$("#reserveForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const required = ["name", "phone", "date", "time"].map(n => form.elements[n]);
  let ok = true;
  required.forEach(f => { const bad = !f.value.trim(); f.classList.toggle("invalid", bad); if (bad) ok = false; });
  $("#formError").hidden = ok;
  if (!ok) return;
  const name = form.elements.name.value.trim().split(" ")[0];
  const date = new Date(form.elements.date.value + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const guests = form.elements.guests.value;
  openModal({
    title: `See you soon, ${name}`,
    text: `Your table for ${guests} on ${date} at ${form.elements.time.value} has been requested. (Demo — on a live site you would receive a confirmation by SMS or email.)`,
    total: null, mode: "reserve"
  });
  form.reset();
});
$("#reserveForm").addEventListener("input", e => { if (e.target.value) e.target.classList.remove("invalid"); });

/* ---------- Newsletter ---------- */
$("#newsletterForm").addEventListener("submit", e => {
  e.preventDefault();
  e.target.reset();
  showToast("Thank you for subscribing ✦");
});

/* ---------- Testimonials ---------- */
const tSlides = $$(".t-slide");
const tDots = $$("#tDots span");
let tIndex = 0, tTimer;
function goT(i) {
  tIndex = (i + tSlides.length) % tSlides.length;
  tSlides.forEach((s, n) => s.classList.toggle("active", n === tIndex));
  tDots.forEach((d, n) => d.classList.toggle("active", n === tIndex));
}
function startT() { clearInterval(tTimer); tTimer = setInterval(() => goT(tIndex + 1), 7000); }
$("#tPrev").addEventListener("click", () => { goT(tIndex - 1); startT(); });
$("#tNext").addEventListener("click", () => { goT(tIndex + 1); startT(); });
startT();

/* ---------- Gallery lightbox ---------- */
const lightbox = $("#lightbox");
const lightboxImg = $("#lightboxImg");
$("#galleryGrid").addEventListener("click", e => {
  const item = e.target.closest(".g-item");
  if (!item) return;
  lightboxImg.src = item.dataset.src;
  lightboxImg.alt = item.querySelector("img").alt;
  lightbox.classList.add("show");
  lightbox.setAttribute("aria-hidden", "false");
});
function closeLightbox() { lightbox.classList.remove("show"); lightbox.setAttribute("aria-hidden", "true"); }
lightbox.addEventListener("click", e => { if (e.target !== lightboxImg) closeLightbox(); });

/* ---------- Escape closes everything ---------- */
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  closeCart(); closeModal(); closeLightbox(); setMenu(false);
});

renderCart();
