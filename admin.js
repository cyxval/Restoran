/* ==========================================================================
   SOREL Mediterranean Kitchen — ADMIN PANEL logic
   Depends on data.js (shared constants + localStorage helpers).

   ⚠️ SECURITY NOTE — READ BEFORE GOING LIVE
   This demo has NO server, so there is no way to check a password without
   shipping *something* client-side. DEMO_ADMIN below is placeholder-only,
   shown right on the login screen, and must be replaced with real backend
   authentication (hashed passwords, server-issued session tokens, HTTPS)
   before this panel is ever used with real guest data. Treat everything in
   this file as "staff UI prototype", not production access control.
   ========================================================================== */
const DEMO_ADMIN = { username: 'admin', password: 'sorel2026' };

/* ---------------- i18n (same capture mechanism as the public site) -------- */
const A_I18N_ORIGINAL = new Map();
let aLang = dbGet(LS.lang, 'hy');
function aCaptureOriginals() {
  document.querySelectorAll('[data-i18n]').forEach(el => { if (!A_I18N_ORIGINAL.has(el)) A_I18N_ORIGINAL.set(el, el.innerHTML); });
}
function aApplyLang(lang) {
  aLang = lang; dbSet(LS.lang, lang);
  const dict = ADMIN_STR[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.innerHTML = (lang === 'hy' || !dict || !dict[key]) ? (A_I18N_ORIGINAL.get(el) || el.innerHTML) : dict[key];
  });
  document.querySelectorAll('.a-lang-switch button').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
  renderAll();
}
function at(key) { const d = ADMIN_STR[aLang]; return (d && d[key]) || key; }
function aLocalized(obj) { return (obj && (obj[aLang] || obj.hy)) || ''; }

function aToast(msg) {
  const root = document.getElementById('a-toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'a-toast';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ---------------- AUTH ----------------------------------------------------- */
function isAdminLoggedIn() { return sessionStorage.getItem(SESSION_ADMIN_KEY) === 'true'; }
function showLogin() { document.getElementById('a-login').style.display = 'grid'; document.getElementById('a-shell').style.display = 'none'; }
function showShell() { document.getElementById('a-login').style.display = 'none'; document.getElementById('a-shell').style.display = 'flex'; renderAll(); }

document.addEventListener('DOMContentLoaded', () => {
  aCaptureOriginals();
  aApplyLang(aLang);
  if (isAdminLoggedIn()) showShell(); else showLogin();

  document.querySelectorAll('.a-lang-switch button').forEach(b => b.addEventListener('click', () => aApplyLang(b.dataset.lang)));

  const loginForm = document.getElementById('a-login-form');
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('a-login-user').value.trim();
    const p = document.getElementById('a-login-pass').value;
    const errEl = document.getElementById('a-login-error');
    if (u === DEMO_ADMIN.username && p === DEMO_ADMIN.password) {
      sessionStorage.setItem(SESSION_ADMIN_KEY, 'true');
      errEl.textContent = '';
      showShell();
    } else {
      errEl.textContent = at('a.login.error');
    }
  });

  document.getElementById('a-logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_ADMIN_KEY);
    showLogin();
  });

  document.querySelectorAll('.a-nav button[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.a-nav button[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.a-view').forEach(v => v.classList.remove('active'));
      document.getElementById('view-' + btn.dataset.view).classList.add('active');
      document.getElementById('a-topbar-title').textContent = btn.textContent.trim();
      document.getElementById('a-sidebar').classList.remove('open');
      renderAll();
    });
  });
  document.getElementById('a-menu-toggle').addEventListener('click', () => document.getElementById('a-sidebar').classList.toggle('open'));

  wireTables(); wireBookings(); wireOrders(); wireMenu(); wireGallery(); wireReviews(); wireSettings(); wireStaff();
  document.getElementById('a-date').textContent = new Date().toLocaleDateString(aLang === 'hy' ? 'hy-AM' : aLang === 'ru' ? 'ru-RU' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
});

function renderAll() {
  if (!isAdminLoggedIn()) return;
  renderDashboard(); renderTablesAdmin(); renderBookingsAdmin(); renderOrdersAdmin(); renderMenuAdmin(); renderGalleryAdmin(); renderReviewsAdmin(); renderSettingsForm(); renderStaffAdmin();
}

/* ---------------- DASHBOARD ------------------------------------------------- */
function renderDashboard() {
  const bookings = dbGet(LS.bookings, []);
  const tables = dbGet(LS.tables, DEFAULT_TABLES);
  const orders = dbGet(LS.orders, []);
  const requests = dbGet(LS.requests, []);
  const today = todayISO(0);
  const todayBookings = bookings.filter(b => b.date === today);
  const guestsToday = todayBookings.reduce((sum, b) => sum + (parseInt(b.guests) || 0), 0);
  const msDay = 86400000;
  const now = Date.now();
  const week = bookings.filter(b => { const d = new Date(b.date).getTime(); return now - d <= 7 * msDay && now - d >= -msDay; }).length;
  const month = bookings.filter(b => { const d = new Date(b.date).getTime(); return now - d <= 30 * msDay && now - d >= -msDay; }).length;

  const isToday = (iso) => { const d = new Date(iso); return d.toDateString() === new Date().toDateString(); };
  const ordersToday = orders.filter(o => isToday(o.createdAt));
  const revenueToday = ordersToday.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + orderTotal(o), 0);
  const revenueAll = orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + orderTotal(o), 0);

  const stats = [
    [todayBookings.length, at('a.dash.todayBookings')],
    [ordersToday.length, at('a.dash.ordersToday')],
    [revenueToday.toLocaleString() + ' ֏', at('a.dash.revenueToday')],
    [tables.filter(t => t.status === 'free').length, at('a.dash.freeTables')],
    [tables.filter(t => t.status === 'occupied').length, at('a.dash.occupiedTables')],
    [bookings.filter(b => b.status === 'pending').length, at('a.dash.pending')],
    [orders.filter(o => !['completed', 'cancelled'].includes(o.status)).length, at('a.dash.activeOrders')],
    [guestsToday, at('a.dash.guestsToday')],
    [week, at('a.dash.week')],
    [month, at('a.dash.month')],
    [revenueAll.toLocaleString() + ' ֏', at('a.dash.revenueAll')],
    [dbGet(LS.visits, 0), at('a.dash.visits')]
  ];
  document.getElementById('a-stat-grid').innerHTML = stats.map(([n, l]) => `<div class="a-stat-card"><div class="n">${n}</div><div class="l">${l}</div></div>`).join('');

  const reqWrap = document.getElementById('a-requests-list');
  const unresolved = requests.filter(r => !r.resolved).slice(0, 10);
  reqWrap.innerHTML = unresolved.length ? unresolved.map(r => `
    <div class="a-req-item">
      <span>${t_icon(r.type)} ${at('a.common.table')} №${r.tableNumber} — ${r.type === 'waiter' ? (aLang === 'hy' ? 'Կանչում է մատուցողին' : aLang === 'ru' ? 'Зовёт официанта' : 'Calling a waiter') : (aLang === 'hy' ? 'Խնդրում է հաշիվը' : aLang === 'ru' ? 'Просит счёт' : 'Requesting the bill')}</span>
      <button class="a-btn sm ghost" data-resolve-req="${r.id}">✓</button>
    </div>`).join('') : `<div class="a-empty">—</div>`;
  reqWrap.querySelectorAll('[data-resolve-req]').forEach(b => b.addEventListener('click', () => {
    const list = dbGet(LS.requests, []).map(r => r.id === b.dataset.resolveReq ? { ...r, resolved: true } : r);
    dbSet(LS.requests, list); renderDashboard();
  }));
}
function t_icon(type) { return type === 'waiter' ? '🔔' : '🧾'; }

/* ---------------- TABLES ---------------------------------------------------- */
function renderTablesAdmin() {
  const tbody = document.getElementById('a-tables-body');
  if (!tbody) return;
  const tables = dbGet(LS.tables, DEFAULT_TABLES).sort((a, b) => a.number - b.number);
  tbody.innerHTML = tables.map(tb => `
    <tr>
      <td>№${tb.number}</td>
      <td>${tb.capacity}</td>
      <td>${aLocalized(ZONE_LABELS[tb.zone])}</td>
      <td><span class="a-badge ${tb.status}">${aLocalized(STATUS_LABELS[tb.status])}</span></td>
      <td class="a-row-actions">
        <button class="a-btn sm ghost" data-edit-table="${tb.id}">${at('a.tables.edit')}</button>
        <button class="a-btn sm ghost" data-qr-table="${tb.number}">${at('a.tables.qr')}</button>
        <button class="a-btn sm danger" data-del-table="${tb.id}">${at('a.tables.delete')}</button>
      </td>
    </tr>`).join('');
  tbody.querySelectorAll('[data-edit-table]').forEach(b => b.addEventListener('click', () => openTableModal(Number(b.dataset.editTable))));
  tbody.querySelectorAll('[data-del-table]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(at('a.tables.delete') + '?')) return;
    dbSet(LS.tables, dbGet(LS.tables, DEFAULT_TABLES).filter(t2 => t2.id !== Number(b.dataset.delTable)));
    renderTablesAdmin();
  }));
  tbody.querySelectorAll('[data-qr-table]').forEach(b => b.addEventListener('click', () => openQrModal(Number(b.dataset.qrTable))));
}
function openQrModal(tableNumber) {
  const base = location.href.replace(/admin\.html.*$/, 'index.html');
  const url = base + '#table-' + tableNumber;
  const modal = document.getElementById('a-generic-modal');
  modal.querySelector('.a-modal-body').innerHTML = `
    <h2>${at('a.tables.qr')} — №${tableNumber}</h2>
    <div style="text-align:center">
      <img alt="QR" style="width:220px;height:220px;border:1px solid var(--a-border)" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}">
      <p style="font-size:11px;color:var(--a-muted);word-break:break-all;margin-top:14px">${url}</p>
    </div>`;
  modal.classList.add('open');
}
function openTableModal(id) {
  const tables = dbGet(LS.tables, DEFAULT_TABLES);
  const tb = tables.find(t2 => t2.id === id) || null;
  const modal = document.getElementById('a-generic-modal');
  modal.querySelector('.a-modal-body').innerHTML = `
    <h2>${at('a.tables.add')}</h2>
    <div class="a-grid-2">
      <div class="a-field"><label>${at('a.tables.number')}</label><input id="tf-number" type="number" value="${tb ? tb.number : ''}"></div>
      <div class="a-field"><label>${at('a.tables.capacity')}</label><input id="tf-capacity" type="number" value="${tb ? tb.capacity : 2}"></div>
    </div>
    <div class="a-grid-2">
      <div class="a-field"><label>${at('a.tables.zone')}</label>
        <select id="tf-zone"><option value="terrace">${aLocalized(ZONE_LABELS.terrace)}</option><option value="hall">${aLocalized(ZONE_LABELS.hall)}</option><option value="bar">${aLocalized(ZONE_LABELS.bar)}</option></select></div>
      <div class="a-field"><label>${at('a.tables.status')}</label>
        <select id="tf-status">${Object.keys(STATUS_LABELS).map(s => `<option value="${s}">${aLocalized(STATUS_LABELS[s])}</option>`).join('')}</select></div>
    </div>
    <button class="a-btn gold" id="tf-save">${at('a.tables.save')}</button>`;
  if (tb) { modal.querySelector('#tf-zone').value = tb.zone; modal.querySelector('#tf-status').value = tb.status; }
  modal.classList.add('open');
  modal.querySelector('#tf-save').addEventListener('click', () => {
    const number = Number(modal.querySelector('#tf-number').value);
    const capacity = Number(modal.querySelector('#tf-capacity').value);
    const zone = modal.querySelector('#tf-zone').value;
    const status = modal.querySelector('#tf-status').value;
    if (!number || !capacity) return;
    let list = dbGet(LS.tables, DEFAULT_TABLES);
    if (tb) list = list.map(t2 => t2.id === id ? { ...t2, number, capacity, zone, status } : t2);
    else list = [...list, { id: Date.now(), number, capacity, zone, status, x: 50, y: 50 }];
    dbSet(LS.tables, list);
    modal.classList.remove('open');
    renderTablesAdmin();
    aToast(at('a.tables.save') + ' ✓');
  });
}

/* ---------------- BOOKINGS --------------------------------------------------- */
let bookingFilter = 'all';
function renderBookingsAdmin() {
  const tbody = document.getElementById('a-bookings-body');
  if (!tbody) return;
  let list = dbGet(LS.bookings, []).slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  if (bookingFilter !== 'all') list = list.filter(b => b.status === bookingFilter);
  tbody.innerHTML = list.length ? list.map(b => `
    <tr>
      <td>${b.name}</td><td>${b.phone}</td><td>${b.date}</td><td>${b.time}</td><td>${b.guests}</td>
      <td>${b.tableNumber ? '№' + b.tableNumber : '—'}</td>
      <td><span class="a-badge ${b.status}">${aLocalized(BOOKING_STATUS_LABELS[b.status])}</span></td>
      <td class="a-row-actions">
        ${b.status !== 'confirmed' ? `<button class="a-btn sm ghost" data-bk-confirm="${b.id}">${at('a.bookings.confirm')}</button>` : ''}
        ${b.status !== 'completed' ? `<button class="a-btn sm ghost" data-bk-complete="${b.id}">${at('a.bookings.complete')}</button>` : ''}
        ${b.status !== 'cancelled' ? `<button class="a-btn sm danger" data-bk-cancel="${b.id}">${at('a.bookings.cancel')}</button>` : ''}
      </td>
    </tr>`).join('') : `<tr><td colspan="8"><div class="a-empty">—</div></td></tr>`;
  tbody.querySelectorAll('[data-bk-confirm]').forEach(b => b.addEventListener('click', () => setBookingStatus(b.dataset.bkConfirm, 'confirmed')));
  tbody.querySelectorAll('[data-bk-complete]').forEach(b => b.addEventListener('click', () => setBookingStatus(b.dataset.bkComplete, 'completed')));
  tbody.querySelectorAll('[data-bk-cancel]').forEach(b => b.addEventListener('click', () => setBookingStatus(b.dataset.bkCancel, 'cancelled')));
}
function setBookingStatus(id, status) {
  const bookings = dbGet(LS.bookings, []);
  const booking = bookings.find(b => b.id === id);
  if (!booking) return;
  booking.status = status;
  dbSet(LS.bookings, bookings);
  if (booking.tableNumber) {
    let tables = dbGet(LS.tables, DEFAULT_TABLES);
    tables = tables.map(tb => {
      if (tb.number !== booking.tableNumber) return tb;
      if (status === 'confirmed') return { ...tb, status: 'reserved' };
      if (status === 'completed' || status === 'cancelled') return { ...tb, status: 'free' };
      return tb;
    });
    dbSet(LS.tables, tables);
  }
  renderBookingsAdmin(); renderTablesAdmin(); renderDashboard();
  aToast('✓');
}
function wireBookings() {
  document.querySelectorAll('#bookings-filters button').forEach(b => b.addEventListener('click', () => {
    bookingFilter = b.dataset.filter;
    document.querySelectorAll('#bookings-filters button').forEach(x => x.classList.toggle('active', x === b));
    renderBookingsAdmin();
  }));
  document.getElementById('a-export-bookings').addEventListener('click', () => {
    const list = dbGet(LS.bookings, []);
    const rows = [['Name', 'Phone', 'Date', 'Time', 'Guests', 'Table', 'Status'].join(',')]
      .concat(list.map(b => [b.name, b.phone, b.date, b.time, b.guests, b.tableNumber || '', b.status].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sorel-bookings.csv';
    a.click();
  });
}

/* ---------------- ORDERS ----------------------------------------------------- */
function orderTotal(order) {
  const menu = dbGet(LS.menu, DEFAULT_MENU);
  return order.items.reduce((sum, it) => { const m = menu.find(x => x.id === it.itemId); return sum + (m ? m.price * it.qty : 0); }, 0);
}
function renderOrdersAdmin() {
  const tbody = document.getElementById('a-orders-body');
  if (!tbody) return;
  const menu = dbGet(LS.menu, DEFAULT_MENU);
  const list = dbGet(LS.orders, []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  tbody.innerHTML = list.length ? list.map(o => `
    <tr>
      <td>${o.name}<br><small style="color:var(--a-muted)">${o.phone}</small></td>
      <td>${o.items.map(it => { const m = menu.find(x => x.id === it.itemId); return (m ? aLocalized(m.name) : it.itemId) + ' ×' + it.qty; }).join(', ')}</td>
      <td>${orderTotal(o).toLocaleString()} ֏</td>
      <td>${o.type === 'dine-in' ? ('№' + (o.tableNumber || '—')) : (aLang === 'hy' ? 'Առաքում՝ ինքնուրույն' : aLang === 'ru' ? 'Самовывоз' : 'Pickup')}</td>
      <td>
        <select data-order-status="${o.id}">
          ${Object.keys(ORDER_STATUS_LABELS).map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${aLocalized(ORDER_STATUS_LABELS[s])}</option>`).join('')}
        </select>
      </td>
    </tr>`).join('') : `<tr><td colspan="5"><div class="a-empty">—</div></td></tr>`;
  tbody.querySelectorAll('[data-order-status]').forEach(sel => sel.addEventListener('change', () => {
    const orders = dbGet(LS.orders, []).map(o => o.id === sel.dataset.orderStatus ? { ...o, status: sel.value } : o);
    dbSet(LS.orders, orders);
    renderOrdersAdmin(); renderDashboard();
  }));
}
function wireOrders() {}

/* ---------------- MENU ------------------------------------------------------- */
function renderMenuAdmin() {
  const tbody = document.getElementById('a-menu-body');
  if (!tbody) return;
  const list = dbGet(LS.menu, DEFAULT_MENU);
  tbody.innerHTML = list.map(item => {
    const cat = MENU_CATEGORIES.find(c => c.id === item.cat);
    return `<tr style="${item.hidden ? 'opacity:.45' : ''}">
      <td>${aLocalized(item.name)}</td>
      <td>${cat ? aLocalized(cat.name) : item.cat}</td>
      <td>${item.price.toLocaleString()} ֏</td>
      <td>${item.popular ? '★' : ''}</td>
      <td class="a-row-actions">
        <button class="a-btn sm ghost" data-edit-item="${item.id}">${at('a.tables.edit')}</button>
        <button class="a-btn sm ghost" data-toggle-item="${item.id}">${item.hidden ? at('a.menu.show') : at('a.menu.hide')}</button>
        <button class="a-btn sm danger" data-del-item="${item.id}">${at('a.tables.delete')}</button>
      </td>
    </tr>`;
  }).join('');
  tbody.querySelectorAll('[data-edit-item]').forEach(b => b.addEventListener('click', () => openMenuItemModal(b.dataset.editItem)));
  tbody.querySelectorAll('[data-toggle-item]').forEach(b => b.addEventListener('click', () => {
    const l = dbGet(LS.menu, DEFAULT_MENU).map(i => i.id === b.dataset.toggleItem ? { ...i, hidden: !i.hidden } : i);
    dbSet(LS.menu, l); renderMenuAdmin();
  }));
  tbody.querySelectorAll('[data-del-item]').forEach(b => b.addEventListener('click', () => {
    if (!confirm(at('a.tables.delete') + '?')) return;
    dbSet(LS.menu, dbGet(LS.menu, DEFAULT_MENU).filter(i => i.id !== b.dataset.delItem));
    renderMenuAdmin();
  }));
}
let menuModalLang = 'hy';
function openMenuItemModal(id) {
  const list = dbGet(LS.menu, DEFAULT_MENU);
  const item = list.find(i => i.id === id) || null;
  menuModalLang = 'hy';
  const modal = document.getElementById('a-generic-modal');
  modal.querySelector('.a-modal-body').innerHTML = `
    <h2>${at('a.menu.add')}</h2>
    <div class="a-lang-tabs">
      <button data-mlang="hy" class="active">Հայերեն</button><button data-mlang="ru">Русский</button><button data-mlang="en">English</button>
    </div>
    <div class="a-field"><label>${at('a.common.name')}</label><input id="mf-name"></div>
    <div class="a-field"><label>${at('a.common.name')} (desc)</label><input id="mf-desc"></div>
    <div class="a-grid-2">
      <div class="a-field"><label>${at('a.common.price')} (֏)</label><input id="mf-price" type="number" value="${item ? item.price : 2000}"></div>
      <div class="a-field"><label>${at('a.common.category')}</label><select id="mf-cat">${MENU_CATEGORIES.map(c => `<option value="${c.id}">${aLocalized(c.name)}</option>`).join('')}</select></div>
    </div>
    <div class="a-grid-2">
      <div class="a-field"><label>Tag</label><select id="mf-tag"><option value="">—</option><option value="hit">Hit</option><option value="chef">Chef's</option><option value="new">New</option></select></div>
      <div class="a-field" style="display:flex;align-items:end"><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" id="mf-popular"> ${at('a.menu.popular')}</label></div>
    </div>
    <button class="a-btn gold" id="mf-save">${at('a.tables.save')}</button>`;
  const names = item ? { ...item.name } : { hy: '', ru: '', en: '' };
  const descs = item ? { ...item.desc } : { hy: '', ru: '', en: '' };
  function loadFields() { modal.querySelector('#mf-name').value = names[menuModalLang] || ''; modal.querySelector('#mf-desc').value = descs[menuModalLang] || ''; }
  function saveFields() { names[menuModalLang] = modal.querySelector('#mf-name').value; descs[menuModalLang] = modal.querySelector('#mf-desc').value; }
  loadFields();
  modal.querySelectorAll('[data-mlang]').forEach(tb => tb.addEventListener('click', () => {
    saveFields();
    menuModalLang = tb.dataset.mlang;
    modal.querySelectorAll('[data-mlang]').forEach(x => x.classList.toggle('active', x === tb));
    loadFields();
  }));
  if (item) { modal.querySelector('#mf-cat').value = item.cat; modal.querySelector('#mf-tag').value = item.tag || ''; modal.querySelector('#mf-popular').checked = !!item.popular; }
  modal.classList.add('open');
  modal.querySelector('#mf-save').addEventListener('click', () => {
    saveFields();
    const price = Number(modal.querySelector('#mf-price').value) || 0;
    const cat = modal.querySelector('#mf-cat').value;
    const tag = modal.querySelector('#mf-tag').value;
    const popular = modal.querySelector('#mf-popular').checked;
    let newList = dbGet(LS.menu, DEFAULT_MENU);
    if (item) newList = newList.map(i => i.id === id ? { ...i, name: names, desc: descs, price, cat, tag: tag || undefined, popular } : i);
    else newList = [...newList, { id: uid('item'), name: names, desc: descs, price, cat, tag: tag || undefined, popular, hidden: false }];
    dbSet(LS.menu, newList);
    modal.classList.remove('open');
    renderMenuAdmin();
    aToast(at('a.tables.save') + ' ✓');
  });
}

/* ---------------- GALLERY ----------------------------------------------------- */
function renderGalleryAdmin() {
  const wrap = document.getElementById('a-gallery-grid');
  if (!wrap) return;
  const list = dbGet(LS.gallery, DEFAULT_GALLERY);
  wrap.innerHTML = list.map(g => `
    <div style="position:relative">
      <img src="${g.src}" style="width:100%;height:110px;object-fit:cover;border-radius:6px" alt="">
      <button data-del-gallery="${g.id}" style="position:absolute;top:6px;right:6px;background:#fff;border:0;border-radius:50%;width:24px;height:24px;cursor:pointer">✕</button>
    </div>`).join('');
  wrap.querySelectorAll('[data-del-gallery]').forEach(b => b.addEventListener('click', () => {
    dbSet(LS.gallery, dbGet(LS.gallery, DEFAULT_GALLERY).filter(g => g.id !== b.dataset.delGallery));
    renderGalleryAdmin();
  }));
}
function wireGallery() {
  document.getElementById('a-gallery-add').addEventListener('click', () => {
    const url = document.getElementById('a-gallery-url').value.trim();
    const label = document.getElementById('a-gallery-label').value.trim() || 'SOREL';
    if (!url) return;
    const list = dbGet(LS.gallery, DEFAULT_GALLERY);
    list.push({ id: uid('g'), src: url, cat: 'food', label: { hy: label, ru: label, en: label }, demo: false });
    dbSet(LS.gallery, list);
    document.getElementById('a-gallery-url').value = '';
    document.getElementById('a-gallery-label').value = '';
    renderGalleryAdmin();
    aToast('✓');
  });
}

/* ---------------- REVIEWS ----------------------------------------------------- */
function renderReviewsAdmin() {
  const wrap = document.getElementById('a-reviews-list');
  if (!wrap) return;
  const list = dbGet(LS.reviews, DEFAULT_REVIEWS).slice().sort((a, b) => (a.approved === b.approved) ? 0 : a.approved ? 1 : -1);
  wrap.innerHTML = list.map(r => `
    <div class="a-card" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:start">
        <div>
          <strong>${r.author}</strong> <span style="color:var(--a-accent)">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          <span class="a-badge ${r.approved ? 'confirmed' : 'pending'}" style="margin-left:8px">${r.approved ? at('a.reviews.approve') : at('a.bookings.all')}</span>
          <p style="margin:10px 0 0;color:var(--a-muted);font-size:13px">${r.text}</p>
        </div>
        <div class="a-row-actions">
          ${!r.approved ? `<button class="a-btn sm gold" data-approve-review="${r.id}">${at('a.reviews.approve')}</button>` : ''}
          <button class="a-btn sm danger" data-reject-review="${r.id}">${at('a.reviews.reject')}</button>
        </div>
      </div>
    </div>`).join('');
  wrap.querySelectorAll('[data-approve-review]').forEach(b => b.addEventListener('click', () => {
    dbSet(LS.reviews, dbGet(LS.reviews, DEFAULT_REVIEWS).map(r => r.id === b.dataset.approveReview ? { ...r, approved: true } : r));
    renderReviewsAdmin();
  }));
  wrap.querySelectorAll('[data-reject-review]').forEach(b => b.addEventListener('click', () => {
    dbSet(LS.reviews, dbGet(LS.reviews, DEFAULT_REVIEWS).filter(r => r.id !== b.dataset.rejectReview));
    renderReviewsAdmin();
  }));
}
function wireReviews() {}

/* ---------------- SETTINGS ----------------------------------------------------- */
function renderSettingsForm() {
  const s = dbGet(LS.settings, DEFAULT_SETTINGS);
  const map = { 'set-address': s.addressHy, 'set-phone': s.phoneDisplay, 'set-whatsapp': s.whatsapp, 'set-instagram': s.instagram, 'set-facebook': s.facebook, 'set-hours-from': s.hoursFrom, 'set-hours-to': s.hoursTo };
  Object.entries(map).forEach(([id, val]) => { const el = document.getElementById(id); if (el) el.value = val; });
}
function wireSettings() {
  document.getElementById('a-settings-save').addEventListener('click', () => {
    const s = dbGet(LS.settings, DEFAULT_SETTINGS);
    const updated = {
      ...s,
      addressHy: document.getElementById('set-address').value,
      phoneDisplay: document.getElementById('set-phone').value,
      whatsapp: document.getElementById('set-whatsapp').value,
      instagram: document.getElementById('set-instagram').value,
      facebook: document.getElementById('set-facebook').value,
      hoursFrom: document.getElementById('set-hours-from').value,
      hoursTo: document.getElementById('set-hours-to').value
    };
    dbSet(LS.settings, updated);
    aToast(at('a.settings.saved'));
  });
}

/* ---------------- STAFF ----------------------------------------------------- */
function renderStaffAdmin() {
  const wrap = document.getElementById('a-staff-list');
  if (!wrap) return;
  const list = dbGet(LS.staff, DEFAULT_STAFF);
  wrap.innerHTML = `<table class="a-table"><thead><tr><th>${at('a.common.name')}</th><th>${at('a.common.status')}</th><th></th></tr></thead><tbody>
    ${list.map(s => `<tr><td>${s.name}</td><td>${aLocalized(ROLE_LABELS[s.role])}</td><td><button class="a-btn sm danger" data-del-staff="${s.id}">${at('a.tables.delete')}</button></td></tr>`).join('')}
  </tbody></table>
  <p style="font-size:11px;color:var(--a-muted);margin-top:14px">${aLang === 'hy' ? 'Դերերի իրական սահմանափակումներ (ում ինչ թույլատրվի) կպահանջեն backend-ով հաստատված մուտքի իրավունքներ։' : aLang === 'ru' ? 'Реальные ограничения по ролям потребуют прав доступа, подтверждённых на бэкенде.' : 'Real role-based permission enforcement needs a backend-verified login system.'}</p>`;
  wrap.querySelectorAll('[data-del-staff]').forEach(b => b.addEventListener('click', () => {
    dbSet(LS.staff, dbGet(LS.staff, DEFAULT_STAFF).filter(s => s.id !== b.dataset.delStaff));
    renderStaffAdmin();
  }));
}
function wireStaff() {
  document.getElementById('a-staff-add').addEventListener('click', () => {
    const name = document.getElementById('a-staff-name').value.trim();
    const role = document.getElementById('a-staff-role').value;
    if (!name) return;
    const list = dbGet(LS.staff, DEFAULT_STAFF);
    list.push({ id: uid('staff'), name, role });
    dbSet(LS.staff, list);
    document.getElementById('a-staff-name').value = '';
    renderStaffAdmin();
  });
}

function wireTables() {
  document.getElementById('a-add-table-btn').addEventListener('click', () => openTableModal(null));
}
function wireMenu() {
  document.getElementById('a-add-item-btn').addEventListener('click', () => openMenuItemModal(null));
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.a-modal-close').forEach(b => b.addEventListener('click', () => b.closest('.a-modal-overlay').classList.remove('open')));
  document.querySelectorAll('.a-modal-overlay').forEach(ov => ov.addEventListener('click', (e) => { if (e.target === ov) ov.classList.remove('open'); }));
});
