/* ==========================================================================
   SOREL Mediterranean Kitchen — public site logic
   Depends on data.js being loaded first (shared constants + localStorage
   helpers). See the note at the top of data.js about what is demo-only and
   what needs a real backend before launch.
   ========================================================================== */

/* ---------- visits counter (very small local demo "analytics") ---------- */
(function bumpVisits(){ dbSet(LS.visits, (dbGet(LS.visits, 0) + 1)); })();

/* ---------- Broken remote image fallback ---------- */
const SOREL_IMAGE_FALLBACK = 'assets/seafood-platter.jpg';
document.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  if (!img.getAttribute('src')) return;
  if (img.dataset.sorelFallbackApplied === '1') {
    img.style.display = 'none';
    return;
  }
  img.dataset.sorelFallbackApplied = '1';
  img.src = SOREL_IMAGE_FALLBACK;
}, true);

/* ---------- Loader ---------- */
const loader = document.querySelector('.loader');
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { if (loader) loader.classList.add('done'); }, 300);
});

/* ---------- Year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Mobile menu ---------- */
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));
}

/* ---------- Reveal animation ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });
function observeReveals() {
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => revealObserver.observe(el));
}
observeReveals();

function safeRender(fn) { try { fn(); } catch (e) { console.error('Render error:', e); } }

/* ==========================================================================
   TOASTS
   ========================================================================== */
function showToast(message, type) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  }, 3400);
}

/* ==========================================================================
   I18N
   Default markup is Armenian. On first run we snapshot every [data-i18n]
   element's original innerHTML (hy) so switching back doesn't need a hy
   dictionary. RU/EN come from STR in data.js.
   ========================================================================== */
const I18N_ORIGINAL = new Map();
let currentLang = dbGet(LS.lang, 'hy');

function captureOriginals() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    if (!I18N_ORIGINAL.has(el)) I18N_ORIGINAL.set(el, el.innerHTML);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    if (!el.dataset.phHy) el.dataset.phHy = el.getAttribute('placeholder') || '';
  });
}

function applyLang(lang) {
  currentLang = lang;
  dbSet(LS.lang, lang);
  document.documentElement.lang = lang;
  const dict = STR[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (lang === 'hy' || !dict || !dict[key]) {
      el.innerHTML = I18N_ORIGINAL.get(el) || el.innerHTML;
    } else {
      el.innerHTML = dict[key];
    }
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    const val = (lang !== 'hy' && dict && dict[key]) ? dict[key] : el.dataset.phHy;
    el.setAttribute('placeholder', val);
  });
  document.querySelectorAll('.lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  safeRender(renderHomeMenu);
  safeRender(renderFullMenu);
  safeRender(renderGallery);
  safeRender(renderReviews);
  safeRender(renderFloorplan);
  safeRender(renderCart);
}

function t(key) {
  const dict = STR[currentLang];
  return (dict && dict[key]) || key;
}
function localized(obj) { return (obj && (obj[currentLang] || obj.hy)) || ''; }

document.addEventListener('DOMContentLoaded', () => {
  captureOriginals();
  applyLang(currentLang);
  document.querySelectorAll('.lang-switch button').forEach(btn => {
    btn.addEventListener('click', () => applyLang(btn.dataset.lang));
  });
});

/* ==========================================================================
   SPA ROUTING
   ========================================================================== */
const pages = document.querySelectorAll('.page');
const links = document.querySelectorAll('[data-link]');

function showPage(id) {
  pages.forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + id.replace('#', ''));
  if (target) target.classList.add('active');
  else { const home = document.getElementById('page-home'); if (home) home.classList.add('active'); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(observeReveals, 50);
}

function handleHash() {
  const raw = window.location.hash || '#home';
  const tableSession = document.getElementById('table-session');
  const siteHeader = document.querySelector('.site-header');
  const siteMain = document.getElementById('app');
  const siteFooter = document.querySelector('.footer');

  const tableMatch = raw.match(/^#table-(\d+)$/);
  if (tableMatch) {
    if (siteHeader) siteHeader.style.display = 'none';
    if (siteMain) siteMain.style.display = 'none';
    if (siteFooter) siteFooter.style.display = 'none';
    if (tableSession) { tableSession.style.display = 'flex'; initTableSession(Number(tableMatch[1])); }
    return;
  }
  if (siteHeader) siteHeader.style.display = '';
  if (siteMain) siteMain.style.display = '';
  if (siteFooter) siteFooter.style.display = '';
  if (tableSession) tableSession.style.display = 'none';

  const hash = raw.split('?')[0];
  showPage(hash);
  links.forEach(l => l.classList.toggle('active-link', l.getAttribute('href') === hash));
  if (hash === '#tables') setTimeout(() => safeRender(renderFloorplan), 60);
}
window.addEventListener('hashchange', handleHash);
document.addEventListener('DOMContentLoaded', handleHash);

/* ==========================================================================
   DATA ACCESSORS (localStorage-backed — see NEEDS BACKEND note in data.js)
   ========================================================================== */
function getMenu() { return dbGet(LS.menu, DEFAULT_MENU); }
function getTables() { return dbGet(LS.tables, DEFAULT_TABLES); }
function getGallery() { return dbGet(LS.gallery, DEFAULT_GALLERY); }
function getReviews() { return dbGet(LS.reviews, DEFAULT_REVIEWS); }
function getSettings() { return dbGet(LS.settings, DEFAULT_SETTINGS); }
function getBookings() { return dbGet(LS.bookings, []); }
function saveBookings(list) { return dbSet(LS.bookings, list); }
function getOrders() { return dbGet(LS.orders, []); }
function saveOrders(list) { return dbSet(LS.orders, list); }
function getRequests() { return dbGet(LS.requests, []); }
function saveRequests(list) { return dbSet(LS.requests, list); }
function getFavorites() { return dbGet(LS.favorites, []); }
function saveFavorites(list) { return dbSet(LS.favorites, list); }
function saveTables(list) { return dbSet(LS.tables, list); }

/* ==========================================================================
   SETTINGS — dynamic contact info (address/phone/hours/socials/map)
   Pulled from Admin → Settings so staff can edit them without touching code.
   ========================================================================== */
function renderSettingsOnPage() {
  const s = getSettings();
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const setHref = (id, val) => { const el = document.getElementById(id); if (el) el.setAttribute('href', val); };
  const setSrc = (id, val) => { const el = document.getElementById(id); if (el) el.setAttribute('src', val); };

  setText('dyn-address', s.addressHy);
  document.querySelectorAll('.dyn-phone-text').forEach(el => el.textContent = s.phoneDisplay);
  document.querySelectorAll('.dyn-phone-href').forEach(el => el.setAttribute('href', 'tel:' + s.phoneHref));
  setText('dyn-hours', s.hoursFrom + ' — ' + s.hoursTo);
  setHref('dyn-whatsapp', s.whatsapp);
  setHref('dyn-instagram', s.instagram);
  setHref('dyn-facebook', s.facebook);
  const mapFrame = document.getElementById('dyn-map-iframe');
  if (mapFrame) mapFrame.src = 'https://maps.google.com/maps?q=' + encodeURIComponent(s.mapQuery) + '&t=&z=15&ie=UTF8&iwloc=&output=embed';
  const mapLink = document.getElementById('dyn-map-link');
  if (mapLink) mapLink.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.mapQuery);
}
document.addEventListener('DOMContentLoaded', renderSettingsOnPage);

/* Cross-tab live sync: if Admin is open in another tab on the same browser,
   changes appear here instantly via the native `storage` event. This only
   works same-browser/same-device — true cross-device sync needs a backend,
   see the note at the top of data.js. */
window.addEventListener('storage', (e) => {
  if (!e.key) return;
  if (e.key === LS.menu) { safeRender(renderFullMenu); safeRender(renderHomeMenu); }
  if (e.key === LS.tables) safeRender(renderFloorplan);
  if (e.key === LS.gallery) safeRender(renderGallery);
  if (e.key === LS.reviews) safeRender(renderReviews);
  if (e.key === LS.settings) safeRender(renderSettingsOnPage);
});

/* ==========================================================================
   HOME — featured categories
   ========================================================================== */
function renderHomeMenu() {
  const grid = document.getElementById('home-menu-grid');
  if (!grid) return;
  grid.innerHTML = MENU_CATEGORIES.map(cat => {
    const count = getMenu().filter(i => i.cat === cat.id && !i.hidden).length;
    return `
    <article class="dish-card reveal visible">
      <a href="#menu" data-link style="display:block;color:inherit">
        <div class="dish-image">
          <img src="${cat.img}" alt="${localized(cat.name)}" loading="lazy">
          <span>${cat.icon}</span>
        </div>
        <div class="dish-info">
          <div><h3>${localized(cat.name)}</h3><p>${count} ${currentLang === 'hy' ? 'դիրք' : currentLang === 'ru' ? 'позиций' : 'items'}</p></div>
          <b>↗</b>
        </div>
      </a>
    </article>`;
  }).join('');
}

/* ==========================================================================
   MENU PAGE — search, category filters, cards, favorites, cart, modal
   ========================================================================== */
let activeCategory = 'all';
let searchTerm = '';

function buildCategoryFilters() {
  const wrap = document.getElementById('menu-cat-filters');
  if (!wrap || wrap.dataset.built) return;
  wrap.dataset.built = '1';
  const allBtn = document.createElement('button');
  allBtn.textContent = t('menu.all');
  allBtn.dataset.i18nDyn = 'menu.all';
  allBtn.className = 'active';
  allBtn.addEventListener('click', () => setActiveCategory('all', allBtn));
  wrap.appendChild(allBtn);
  MENU_CATEGORIES.forEach(cat => {
    const b = document.createElement('button');
    b.textContent = cat.icon + ' ' + localized(cat.name);
    b.dataset.cat = cat.id;
    b.addEventListener('click', () => setActiveCategory(cat.id, b));
    wrap.appendChild(b);
  });
}
function setActiveCategory(catId, btn) {
  activeCategory = catId;
  document.querySelectorAll('#menu-cat-filters button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderFullMenu();
}

function renderFullMenu() {
  const container = document.getElementById('full-menu');
  if (!container) return;
  buildCategoryFilters();
  // keep filter-bar label text (menu.all) translated without rebuilding
  const allBtn = document.querySelector('#menu-cat-filters button:not([data-cat])');
  if (allBtn) allBtn.textContent = t('menu.all');
  document.querySelectorAll('#menu-cat-filters button[data-cat]').forEach(b => {
    const cat = MENU_CATEGORIES.find(c => c.id === b.dataset.cat);
    if (cat) b.textContent = cat.icon + ' ' + localized(cat.name);
  });

  const favs = getFavorites();
  const q = searchTerm.trim().toLowerCase();
  const items = getMenu().filter(i => !i.hidden);
  const cats = MENU_CATEGORIES.filter(c => activeCategory === 'all' || activeCategory === c.id);

  let html = '';
  let totalShown = 0;
  cats.forEach(cat => {
    const catItems = items.filter(i => i.cat === cat.id && (!q ||
      localized(i.name).toLowerCase().includes(q) || localized(i.desc).toLowerCase().includes(q)));
    if (!catItems.length) return;
    totalShown += catItems.length;
    html += `<div class="menu-category reveal visible">
      <h2 class="menu-category-title">${cat.icon} ${localized(cat.name)}</h2>
      <div class="menu-items">
        ${catItems.map(item => {
          const isFav = favs.includes(item.id);
          const tagHtml = item.tag ? `<span class="tag">${localized(TAG_LABELS[item.tag])}</span>` : '';
          const starHtml = item.popular ? `<span class="popular-star" title="Popular">★</span>` : '';
          return `
          <div class="menu-item" data-item-id="${item.id}">
            <div class="menu-item-row">
              <div class="menu-item-thumb"><img src="${cat.img}" alt="${localized(item.name)}" loading="lazy"></div>
              <div class="menu-item-info">
                <div class="menu-item-head">
                  <h3>${localized(item.name)}${starHtml}</h3>
                  ${tagHtml}
                </div>
                <p>${localized(item.desc)}</p>
              </div>
              <div class="menu-item-price">
                <strong>${item.price.toLocaleString()} ֏</strong>
              </div>
              <div class="menu-item-actions">
                <button class="fav-btn ${isFav ? 'active' : ''}" data-fav="${item.id}" title="Favorite">${isFav ? '♥' : '♡'}</button>
                <button class="add-cart-btn" data-add="${item.id}">${t('menu.add')}</button>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  });
  container.innerHTML = totalShown ? html : `<div class="menu-empty-state">${t('menu.empty')}</div>`;

  container.querySelectorAll('.menu-item-info, .menu-item-thumb').forEach(el => {
    el.addEventListener('click', () => openDishModal(el.closest('.menu-item').dataset.itemId));
  });
  container.querySelectorAll('[data-fav]').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(btn.dataset.fav); });
  });
  container.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); addToCart(btn.dataset.add); });
  });
  observeReveals();
}

function toggleFavorite(itemId) {
  let favs = getFavorites();
  if (favs.includes(itemId)) { favs = favs.filter(id => id !== itemId); showToast(t('toast.favRemoved')); }
  else { favs.push(itemId); showToast(t('toast.favAdded')); }
  saveFavorites(favs);
  renderFullMenu();
}

function openDishModal(itemId) {
  const item = getMenu().find(i => i.id === itemId);
  if (!item) return;
  const cat = MENU_CATEGORIES.find(c => c.id === item.cat);
  const modal = document.getElementById('dish-modal');
  modal.querySelector('.modal-img').src = cat ? cat.img : '';
  modal.querySelector('.modal-name').textContent = localized(item.name);
  modal.querySelector('.modal-desc').textContent = localized(item.desc);
  modal.querySelector('.modal-price').textContent = item.price.toLocaleString() + ' ֏';
  modal.querySelector('.modal-add').onclick = () => { addToCart(itemId); closeModal('dish-modal'); };
  modal.classList.add('open');
}
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* --- search input wiring --- */
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('menu-search-input');
  if (searchInput) searchInput.addEventListener('input', () => { searchTerm = searchInput.value; renderFullMenu(); });
  document.querySelectorAll('.modal-close').forEach(b => b.addEventListener('click', () => b.closest('.modal-overlay').classList.remove('open')));
  document.querySelectorAll('.modal-overlay').forEach(ov => ov.addEventListener('click', (e) => { if (e.target === ov) ov.classList.remove('open'); }));
});

/* ==========================================================================
   CART / SIMPLE ONLINE ORDERING
   ========================================================================== */
let cart = {}; // { itemId: qty }

function addToCart(itemId) {
  cart[itemId] = (cart[itemId] || 0) + 1;
  renderCart();
  const item = getMenu().find(i => i.id === itemId);
  showToast((item ? localized(item.name) : '') + ' — ' + t('cart.open').toLowerCase());
}
function changeCartQty(itemId, delta) {
  cart[itemId] = (cart[itemId] || 0) + delta;
  if (cart[itemId] <= 0) delete cart[itemId];
  renderCart();
}
function cartTotal() {
  const menu = getMenu();
  return Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = menu.find(i => i.id === id);
    return sum + (item ? item.price * qty : 0);
  }, 0);
}
function cartCount() { return Object.values(cart).reduce((a, b) => a + b, 0); }

function renderCart() {
  const fab = document.getElementById('cart-fab');
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  if (!fab) return;
  const n = cartCount();
  countEl.textContent = n;
  fab.style.display = n > 0 ? 'flex' : 'none';
  const menu = getMenu();
  const entries = Object.entries(cart);
  itemsEl.innerHTML = entries.length ? entries.map(([id, qty]) => {
    const item = menu.find(i => i.id === id);
    if (!item) return '';
    return `<div class="cart-row">
      <span>${localized(item.name)}</span>
      <div class="qty-ctrl">
        <button data-dec="${id}">−</button><span>${qty}</span><button data-inc="${id}">+</button>
      </div>
      <span>${(item.price * qty).toLocaleString()} ֏</span>
    </div>`;
  }).join('') : `<p style="color:var(--text-muted);font-size:12px;padding:20px 0">${t('cart.empty')}</p>`;
  totalEl.textContent = cartTotal().toLocaleString() + ' ֏';
  itemsEl.querySelectorAll('[data-inc]').forEach(b => b.addEventListener('click', () => changeCartQty(b.dataset.inc, 1)));
  itemsEl.querySelectorAll('[data-dec]').forEach(b => b.addEventListener('click', () => changeCartQty(b.dataset.dec, -1)));
}

function openCart() { document.getElementById('cart-drawer').classList.add('open'); document.getElementById('cart-backdrop').classList.add('open'); }
function closeCart() { document.getElementById('cart-drawer').classList.remove('open'); document.getElementById('cart-backdrop').classList.remove('open'); }

let cartOrderType = 'dine-in';
document.addEventListener('DOMContentLoaded', () => {
  const fab = document.getElementById('cart-fab');
  if (fab) fab.addEventListener('click', openCart);
  const closeBtn = document.getElementById('cart-close');
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  const backdrop = document.getElementById('cart-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeCart);
  document.querySelectorAll('.cart-type-toggle button').forEach(btn => {
    btn.addEventListener('click', () => {
      cartOrderType = btn.dataset.type;
      document.querySelectorAll('.cart-type-toggle button').forEach(b => b.classList.toggle('active', b === btn));
      document.getElementById('cart-table-field').style.display = cartOrderType === 'dine-in' ? 'block' : 'none';
    });
  });
  const checkoutBtn = document.getElementById('cart-checkout-btn');
  if (checkoutBtn) checkoutBtn.addEventListener('click', submitOrder);
  renderCart();
});

function submitOrder() {
  if (!cartCount()) return;
  const name = document.getElementById('cart-name').value.trim();
  const phone = document.getElementById('cart-phone').value.trim();
  const tableNumber = document.getElementById('cart-table').value.trim();
  if (!name || !phone) { showToast(t('form.name') + ' / ' + t('form.phone'), 'error'); return; }
  const orders = getOrders();
  orders.unshift({
    id: uid('ord'), name, phone, type: cartOrderType,
    tableNumber: cartOrderType === 'dine-in' ? (Number(tableNumber) || null) : null,
    items: Object.entries(cart).map(([itemId, qty]) => ({ itemId, qty })),
    status: 'new', promo: '', createdAt: nowISO()
  });
  saveOrders(orders);
  cart = {};
  renderCart();
  document.getElementById('cart-name').value = '';
  document.getElementById('cart-phone').value = '';
  document.getElementById('cart-table').value = '';
  showToast(t('cart.success'), 'success');
  closeCart();
}

/* ==========================================================================
   GALLERY — grid + lightbox
   ========================================================================== */
let lightboxIndex = 0;
function renderGallery() {
  const images = getGallery();
  const preview = document.getElementById('gallery-preview');
  const full = document.getElementById('gallery-full');
  if (preview) {
    preview.innerHTML = images.slice(0, 3).map((img, i) => `
      <div class="gallery-item ${i === 0 ? 'gallery-large' : i === 1 ? 'gallery-tall' : 'gallery-small'} reveal visible" data-idx="${i}">
        <img src="${img.src}" alt="${localized(img.label)}" loading="lazy"><span>${localized(img.label)}</span>
      </div>`).join('');
    preview.querySelectorAll('.gallery-item').forEach(el => el.addEventListener('click', () => openLightbox(Number(el.dataset.idx))));
  }
  if (full) {
    full.innerHTML = `<div class="gallery-full-grid">
      ${images.map((img, i) => `
        <div class="gallery-item reveal visible" data-idx="${i}">
          <img src="${img.src}" alt="${localized(img.label)}" loading="lazy"><span>${localized(img.label)}</span>
        </div>`).join('')}
      </div>
      <p class="menu-note" style="margin-top:24px">${currentLang === 'hy' ? '* Լուսանկարները ցուցադրական են։' : currentLang === 'ru' ? '* Фотографии демонстрационные.' : '* Photos are for demonstration purposes.'}</p>`;
    full.querySelectorAll('.gallery-item').forEach(el => el.addEventListener('click', () => openLightbox(Number(el.dataset.idx))));
  }
}
function openLightbox(idx) {
  lightboxIndex = idx;
  updateLightbox();
  document.getElementById('gallery-lightbox').classList.add('open');
}
function updateLightbox() {
  const images = getGallery();
  const img = images[lightboxIndex];
  if (!img) return;
  document.getElementById('lightbox-img').src = img.src;
  document.getElementById('lightbox-caption').textContent = localized(img.label);
}
document.addEventListener('DOMContentLoaded', () => {
  const prev = document.getElementById('lightbox-prev');
  const next = document.getElementById('lightbox-next');
  if (prev) prev.addEventListener('click', () => { const n = getGallery().length; lightboxIndex = (lightboxIndex - 1 + n) % n; updateLightbox(); });
  if (next) next.addEventListener('click', () => { const n = getGallery().length; lightboxIndex = (lightboxIndex + 1) % n; updateLightbox(); });
});

/* ==========================================================================
   REVIEWS — display + guest submission form
   ========================================================================== */
function renderReviews() {
  const grid = document.getElementById('reviews-grid');
  if (!grid) return;
  const reviews = getReviews().filter(r => r.approved);
  grid.innerHTML = reviews.length ? reviews.map(r => `
    <blockquote class="review-card reveal visible">
      <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
      <p>"${r.text}"</p>
      <cite>— ${r.author}</cite>
    </blockquote>`).join('') : `<div class="review-empty">${currentLang === 'hy' ? 'Կարծիքները կհայտնվեն այստեղ՝ հյուրերի հաստատված արձագանքներից հետո։' : currentLang === 'ru' ? 'Здесь появятся отзывы после подтверждения первых гостей.' : 'Guest reviews will appear here once the first responses are approved.'}</div>`;
}

let reviewRating = 5;
document.addEventListener('DOMContentLoaded', () => {
  const starWrap = document.getElementById('review-stars');
  if (starWrap) {
    const spans = starWrap.querySelectorAll('span');
    function paintStars() { spans.forEach((s, i) => s.classList.toggle('on', i < reviewRating)); }
    paintStars();
    spans.forEach((s, i) => s.addEventListener('click', () => { reviewRating = i + 1; paintStars(); }));
  }
  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    reviewForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('review-name').value.trim();
      const text = document.getElementById('review-text').value.trim();
      if (!name || !text) return;
      const reviews = getReviews();
      reviews.unshift({ id: uid('rv'), author: name, text, rating: reviewRating, approved: false, createdAt: nowISO() });
      dbSet(LS.reviews, reviews);
      reviewForm.reset();
      reviewRating = 5;
      document.querySelectorAll('#review-stars span').forEach((s, i) => s.classList.toggle('on', i < 5));
      const msg = document.getElementById('review-form-message');
      if (msg) { msg.textContent = t('review.thanks'); msg.className = 'form-message success'; }
      showToast(t('toast.reviewSent'), 'success');
    });
  }
});

/* ==========================================================================
   RESERVATION — form + "show available tables" picker
   ========================================================================== */
let selectedResTable = null;
document.addEventListener('DOMContentLoaded', () => {
  const showBtn = document.getElementById('res-show-tables-btn');
  if (showBtn) showBtn.addEventListener('click', () => {
    const guests = Number(document.getElementById('guests').value) || 1;
    const picker = document.getElementById('res-picker-grid');
    const wrap = document.getElementById('res-table-picker');
    const available = getTables().filter(tb => tb.status === 'free' && tb.capacity >= guests);
    wrap.style.display = 'block';
    picker.innerHTML = available.length ? available.map(tb => `
      <div class="res-table-card" data-table="${tb.number}">
        <strong>№${tb.number}</strong>
        <span>${tb.capacity} ${t('tables.guests.short')} · ${localized(ZONE_LABELS[tb.zone])}</span>
      </div>`).join('') : `<p style="grid-column:1/-1;color:#8a867b;font-size:12px">${t('menu.empty')}</p>`;
    picker.querySelectorAll('.res-table-card').forEach(card => {
      card.addEventListener('click', () => {
        picker.querySelectorAll('.res-table-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedResTable = Number(card.dataset.table);
        updateSelectedChip();
      });
    });
  });

  const form = document.getElementById('reservation-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bookings = getBookings();
      const booking = {
        id: uid('bk'),
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        date: document.getElementById('date').value,
        time: document.getElementById('time').value,
        guests: document.getElementById('guests').value,
        tableNumber: selectedResTable,
        note: document.getElementById('note').value.trim(),
        promo: (document.getElementById('promo') ? document.getElementById('promo').value.trim() : ''),
        status: 'pending',
        createdAt: nowISO()
      };
      bookings.unshift(booking);
      saveBookings(bookings);
      const msg = document.getElementById('form-message');
      const code = booking.id.slice(-6).toUpperCase();
      msg.textContent = (currentLang === 'hy'
        ? `Շնորհակալություն, ${booking.name}։ Ձեր հայտը (№${code}) ուղարկված է և սպասում է հաստատման։ Մենք կկապվենք ձեզ հետ։`
        : currentLang === 'ru'
        ? `Спасибо, ${booking.name}! Заявка №${code} отправлена и ожидает подтверждения. Мы свяжемся с вами.`
        : `Thank you, ${booking.name}! Request #${code} was sent and is awaiting confirmation. We'll contact you shortly.`);
      msg.className = 'form-message success';
      showToast(t('toast.reservationSent'), 'success');
      form.reset();
      selectedResTable = null;
      updateSelectedChip();
      document.getElementById('res-table-picker').style.display = 'none';
      setTimeout(() => { msg.textContent = ''; msg.className = 'form-message'; }, 9000);
    });
  }
});
function updateSelectedChip() {
  const chip = document.getElementById('res-selected-chip');
  if (!chip) return;
  if (selectedResTable) { chip.style.display = 'inline-flex'; chip.querySelector('b').textContent = '№' + selectedResTable; }
  else chip.style.display = 'none';
}
function preselectTableForReservation(tableNumber) {
  selectedResTable = tableNumber;
  window.location.hash = '#reservation';
  setTimeout(updateSelectedChip, 100);
}

/* ==========================================================================
   INTERACTIVE HALL MAP (floor plan)
   ========================================================================== */
let fpZoom = 1, fpPanX = 0, fpPanY = 0, fpDragging = false, fpLast = { x: 0, y: 0 };

function renderFloorplan() {
  const canvas = document.getElementById('floorplan-canvas');
  if (!canvas) return;
  const minCap = Number((document.getElementById('table-capacity-filter') || {}).value || 0);
  canvas.querySelectorAll('.fp-table').forEach(n => n.remove());
  getTables().forEach(tb => {
    const dim = tb.capacity < minCap;
    const node = document.createElement('div');
    node.className = 'fp-table';
    node.dataset.status = tb.status;
    node.style.left = tb.x + '%';
    node.style.top = tb.y + '%';
    node.style.opacity = dim ? '0.25' : '1';
    node.style.pointerEvents = dim ? 'none' : 'auto';
    node.innerHTML = `№${tb.number}<small>${tb.capacity} ${t('tables.guests.short')}</small>`;
    node.addEventListener('click', () => openTableDetail(tb.number));
    canvas.appendChild(node);
  });
}
function openTableDetail(tableNumber) {
  const tb = getTables().find(t2 => t2.number === tableNumber);
  if (!tb) return;
  document.querySelectorAll('.fp-table').forEach(n => n.classList.toggle('selected', n.textContent.indexOf('№' + tableNumber) === 0));
  const panel = document.getElementById('table-detail-panel');
  const content = document.getElementById('table-detail-content');
  content.innerHTML = `
    <h3>№${tb.number}</h3>
    <span class="status-pill ${tb.status}">${localized(STATUS_LABELS[tb.status])}</span>
    <div class="td-row"><span>${t('tables.capacity')}</span><span>${tb.capacity} ${t('tables.guests.short')}</span></div>
    <div class="td-row"><span>${t('tables.zone')}</span><span>${localized(ZONE_LABELS[tb.zone])}</span></div>
    <div class="td-row"><span>${t('tables.status')}</span><span>${localized(STATUS_LABELS[tb.status])}</span></div>
    <button class="button button-light" style="margin-top:26px;width:100%;justify-content:center" ${tb.status !== 'free' ? 'disabled style="opacity:.4;cursor:not-allowed"' : ''} id="td-book-btn">${t('tables.book')} <span>↗</span></button>`;
  panel.classList.add('open');
  const bookBtn = document.getElementById('td-book-btn');
  if (bookBtn && tb.status === 'free') bookBtn.addEventListener('click', () => preselectTableForReservation(tb.number));
}
document.addEventListener('DOMContentLoaded', () => {
  const closeBtn = document.querySelector('#table-detail-panel .close-x');
  if (closeBtn) closeBtn.addEventListener('click', () => document.getElementById('table-detail-panel').classList.remove('open'));
  const capFilter = document.getElementById('table-capacity-filter');
  if (capFilter) capFilter.addEventListener('change', renderFloorplan);

  const canvas = document.getElementById('floorplan-canvas');
  const zoomIn = document.getElementById('fp-zoom-in');
  const zoomOut = document.getElementById('fp-zoom-out');
  const zoomReset = document.getElementById('fp-zoom-reset');
  function applyZoom() { if (canvas) canvas.style.transform = `translate(${fpPanX}px,${fpPanY}px) scale(${fpZoom})`; }
  if (zoomIn) zoomIn.addEventListener('click', () => { fpZoom = Math.min(2.2, fpZoom + 0.2); applyZoom(); });
  if (zoomOut) zoomOut.addEventListener('click', () => { fpZoom = Math.max(0.6, fpZoom - 0.2); applyZoom(); });
  if (zoomReset) zoomReset.addEventListener('click', () => { fpZoom = 1; fpPanX = 0; fpPanY = 0; applyZoom(); });
  if (canvas) {
    const wrap = canvas.parentElement;
    wrap.addEventListener('pointerdown', (e) => { fpDragging = true; fpLast = { x: e.clientX, y: e.clientY }; });
    window.addEventListener('pointerup', () => fpDragging = false);
    window.addEventListener('pointermove', (e) => {
      if (!fpDragging) return;
      fpPanX += (e.clientX - fpLast.x); fpPanY += (e.clientY - fpLast.y);
      fpLast = { x: e.clientX, y: e.clientY };
      applyZoom();
    });
  }
});

/* ==========================================================================
   GUEST TABLE SESSION (simulated QR-code landing: #table-N)
   ========================================================================== */
function initTableSession(tableNumber) {
  const numEl = document.getElementById('ts-table-num');
  if (numEl) numEl.textContent = t('guest.table') + ' №' + tableNumber;
  const callBtn = document.getElementById('ts-call-waiter');
  const billBtn = document.getElementById('ts-request-bill');
  if (callBtn) callBtn.onclick = () => submitGuestRequest(tableNumber, 'waiter');
  if (billBtn) billBtn.onclick = () => submitGuestRequest(tableNumber, 'bill');
}
function submitGuestRequest(tableNumber, type) {
  const reqs = getRequests();
  reqs.unshift({ id: uid('req'), tableNumber, type, createdAt: nowISO(), resolved: false });
  saveRequests(reqs);
  showToast(type === 'waiter' ? t('toast.waiterCalled') : t('toast.billRequested'), 'success');
}

/* ---------- Reservation form submit also feeds the floor plan nothing by
   default (staff confirm the table from the Admin panel). This keeps the
   demo honest: a pending reservation does not silently lock a table until
   staff act on it — see README for the production (backend) behaviour. */

/* ---------- Init ---------- */
safeRender(renderHomeMenu);
safeRender(renderFullMenu);
safeRender(renderGallery);
safeRender(renderReviews);
