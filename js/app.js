// app.js — Interfaccia del Personal Kanban.
import {
  PALETTE, colorHex, DEFAULT_CONTS, freeColors, COLS, COL_LABEL, QUADS, quadOf, prioRank, DUR_PRESETS, durMin, durLabel, fmtMin,
  cfgOf, norm, findTag, suggestTags, similarTag, isBlocked, queueAfter, seqPos, housekeeping, daysBetween, matches, matrix, statusOf,
  STATUS_LABEL, windowOf, capacity, freeSlots, planDay, schedOps, schedOnMove, calTitle, reconcile, applyTemplate, templateFromCards,
  weekStart, ymd, parseYmd, addDays, startOfDay, hm, hhmm, uid, pad, MIN,
} from './model.js';
import { Store } from './store.js';
import { Sync } from './sync.js';

const VERSION = '1.0.3';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const GG = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const MES = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const fday = (d) => `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`;
const fshort = (d) => `${d.getDate()} ${MES[d.getMonth()]}`;
const LS_F = 'pk.filters', LS_OPS = 'pk.ops', LS_THEME = 'pk.theme', LS_VIEW = 'pk.view', LS_BACKUP = 'pk.lastBackup';
const GUIDE = 'https://github.com/marcodalmas/personal-kanban/blob/main/LEGGIMI.md';

const I = {
  plus: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5v11M1.5 7h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  gear: '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M4.2 15.8l1.7-1.7M14.1 5.9l1.7-1.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  check: '<svg width="13" height="13" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 4.8 9 10 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg class="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 2 6.5 5 3.5 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  tag: '<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M1.5 7.5V2a.5.5 0 0 1 .5-.5h5.5L13 7l-6 6-5.5-5.5Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="4.5" cy="4.5" r="1" fill="currentColor"/></svg>',
  cal: '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  sync: '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 6.5A5.5 5.5 0 0 0 3.2 4.8M2.5 9.5a5.5 5.5 0 0 0 10.3 1.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3 1.8v3.3h3.3M13 14.2v-3.3H9.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  logo: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="2" y="3" width="6" height="20" rx="2" fill="#2FA84F"/><rect x="10" y="3" width="6" height="14" rx="2" fill="#2E9BDA"/><rect x="18" y="3" width="6" height="9" rx="2" fill="#F08A24"/></svg>',
  board: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="2.5" y="3.5" width="5" height="15" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="8.5" y="3.5" width="5" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="14.5" y="3.5" width="5" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  matrix: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="12" y="3" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="12" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="12" y="12" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  today: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 6.5V11l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  tpl: '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="3.5" y="3.5" width="15" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 8h8M7 11h8M7 14h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

const app = {
  store: null, sync: new Sync(), state: null, cfg: cfgOf({}),
  view: localStorage.getItem(LS_VIEW) || 'board',
  filters: loadFilters(), events: [], ops: [], link: null, agendaErr: '',
  syncStatus: { state: 'idle', msg: '' }, mxClosed: new Set(), mxStatus: '', mxAllClosed: false,
};
function loadFilters() { try { return { conts: [], tags: [], q: '', ...JSON.parse(localStorage.getItem(LS_F) || '{}'), q: '' }; } catch { return { conts: [], tags: [], q: '' }; } }
const saveFilters = () => localStorage.setItem(LS_F, JSON.stringify({ conts: app.filters.conts, tags: app.filters.tags }));
const S = () => app.state;
const contOf = (c) => S().conts.get(c.contId);
const colorOf = (c) => { const k = contOf(c); return k ? colorHex(k.color) : '#7C7C86'; };
const tagName = (c) => (c.tagId && S().tags.get(c.tagId) ? S().tags.get(c.tagId).name : '');
const cardsIn = (col) => [...S().cards.values()].filter((c) => c.col === col).sort((a, b) => (a.order || 0) - (b.order || 0));
const visible = (c) => matches(c, app.filters, S().tags);
const conts = () => [...S().conts.values()].sort((a, b) => (a.order || 0) - (b.order || 0));

// ---------------- Utilità interfaccia ----------------
function toast(msg, kind = '', action = null) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { t.remove(); action.fn(); };
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, action ? 7000 : kind === 'err' ? 5000 : 2800);
}
function modal(title, html, { wide = false, onClose = null } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Chiudi">✕</button></div>
    <div class="modal-body">${html}</div></div>`;
  document.body.appendChild(wrap);
  document.body.classList.add('noscroll');
  const close = () => { wrap.remove(); if (!$('.modal-wrap')) document.body.classList.remove('noscroll'); if (onClose) onClose(); };
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  wrap._close = close;
  setTimeout(() => { const f = $('[autofocus]', wrap); if (f && matchMedia('(pointer: fine)').matches && !wrap.contains(document.activeElement)) f.focus(); }, 30);
  return { el: $('.modal-body', wrap), close, wrap };
}
function confirmBox(title, text, okLabel = 'Conferma', danger = false) {
  return new Promise((res) => {
    let done = false;
    const m = modal(title, `<p>${text}</p><div class="actions"><button class="btn" data-no>Annulla</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div>`, { onClose: () => { if (!done) res(false); } });
    m.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-ok]')) { done = true; m.close(); res(true); }
      if (e.target.closest('[data-no]')) { done = true; m.close(); res(false); }
    });
  });
}
function schedLabel(s) {
  const a = new Date(s.start), b = new Date(s.end), now = new Date();
  const d = daysBetween(now, a);
  const day = d === 0 ? 'Oggi' : d === 1 ? 'Domani' : d === -1 ? 'Ieri' : `${GG[a.getDay()]} ${fshort(a)}`;
  return `${day} ${hhmm(a)}–${hhmm(b)}`;
}
function download(name, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const file = new File([blob], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------------- Tema: giorno e notte ----------------
const THEMES = [['auto', 'Come iPhone / Mac'], ['sun', 'Giorno e notte (alba e tramonto)'], ['light', 'Sempre chiaro'], ['dark', 'Sempre scuro']];
function sunTimes(date, lat = 41.9, lon = 12.5) {
  const rad = Math.PI / 180;
  const day0 = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const N = Math.round((day0 - Date.UTC(date.getFullYear(), 0, 1)) / 86400000) + 1;
  const g = (2 * Math.PI / 365) * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  return { rise: new Date(day0 + (720 - 4 * (lon + ha) - eq) * 60000), set: new Date(day0 + (720 - 4 * (lon - ha) - eq) * 60000) };
}
const themeMode = () => localStorage.getItem(LS_THEME) || 'auto';
function applyTheme() {
  const m = themeMode();
  let r = m;
  if (m === 'auto') r = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  if (m === 'sun') { const now = new Date(), t = sunTimes(now); r = now >= t.rise && now < t.set ? 'light' : 'dark'; }
  const root = document.documentElement;
  if (root.dataset.theme !== r) root.dataset.theme = r;
  let meta = document.querySelector('meta[name=theme-color]:not([media])');
  if (!meta) { $$('meta[name=theme-color]').forEach((x) => x.remove()); meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = r === 'dark' ? '#1c1c1f' : '#ffffff';
}

// ---------------- Persistenza ----------------
async function putCard(c, { quiet = false } = {}) {
  const clean = { ...c }; delete clean.id;
  await app.store.put('card:' + c.id, clean);
  S().cards.set(c.id, { ...c });
  if (!quiet) changed();
}
async function delCard(id) { await app.store.remove('card:' + id); S().cards.delete(id); changed(); }
async function putCont(k) { const x = { ...k }; delete x.id; await app.store.put('cont:' + k.id, x); S().conts.set(k.id, { ...k }); changed(); }
async function delCont(id) { await app.store.remove('cont:' + id); S().conts.delete(id); changed(); }
async function putTag(t) { const x = { ...t }; delete x.id; await app.store.put('tag:' + t.id, x); S().tags.set(t.id, { ...t }); changed(); }
async function delTag(id) { await app.store.remove('tag:' + id); S().tags.delete(id); changed(); }
async function putTpl(t) { const x = { ...t }; delete x.id; await app.store.put('tpl:' + t.id, x); S().tpls.set(t.id, { ...t }); changed(); }
async function delTpl(id) { await app.store.remove('tpl:' + id); S().tpls.delete(id); changed(); }
async function putCfg(patch) {
  S().cfg = { ...S().cfg, ...patch };
  app.cfg = cfgOf(S().cfg);
  await app.store.put('cfg:main', S().cfg);
  changed();
}
let renderTimer = null;
function changed() { scheduleSync(1500); clearTimeout(renderTimer); renderTimer = setTimeout(render, 0); }

async function seedDefaults() {
  if (S().conts.size) return;
  let i = 0;
  for (const [name, color] of DEFAULT_CONTS) await putCont({ id: uid(), name, color, order: i++ });
}
async function runHousekeeping() {
  const ch = housekeeping(S().cards, app.cfg);
  for (const c of ch) await putCard(c, { quiet: true });
  if (ch.length) {
    const due = ch.filter((c) => c.col === 'today');
    if (due.length) toast(due.length === 1 ? `Sollecito di oggi: ${calTitle(due[0], S().tags)}` : `${due.length} solleciti tornati in Today`);
    changed();
  }
}

// ---------------- Avvio, creazione e sblocco ----------------
async function boot() {
  applyTheme();
  setInterval(applyTheme, 60000);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  app.store = await new Store().open();
  const meta = await app.store.getMeta();
  if (!meta) renderWelcome();
  else if (await app.store.tryAutoUnlock()) await enter();
  else renderLock();
  let lastDay = ymd(new Date());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !app.store.key) return;
    applyTheme();
    if (ymd(new Date()) !== lastDay) { lastDay = ymd(new Date()); runHousekeeping().then(render); }
    scheduleSync(200);
  });
  setInterval(() => { if (app.store.key && !document.hidden) { scheduleSync(0); runHousekeeping(); } }, 5 * 60000);
  setInterval(() => { if (app.store.key && !document.hidden && app.view === 'today' && !$('.modal-wrap')) render(); }, 60000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
function gate(html) { $('#root').innerHTML = `<div class="gate">${html}</div>`; }
function renderWelcome() {
  gate(`<div class="logo">${I.logo.replace(/26/g, '64')}</div><h1>Personal Kanban</h1>
    <p class="muted">Lavagna, matrice delle priorità e pianificazione della giornata, su iPhone e Mac. Le card sono cifrate sul dispositivo con una password che scegli tu.</p>
    <button class="btn primary" id="new">Inizia su questo dispositivo</button>
    <button class="btn" id="join">Ho già il Kanban su un altro dispositivo</button>`);
  $('#new').onclick = renderCreate;
  $('#join').onclick = renderJoin;
}
function renderCreate() {
  gate(`<h1>Crea l'archivio</h1>
    <p class="muted small">La password cifra le card. Ti verrà chiesta solo la prima volta su ogni dispositivo: salvala nel Portachiavi iCloud o nel tuo gestore password, perché <b>senza password i dati non si recuperano</b>.</p>
    <form id="f" class="stack">
      <label class="f">Password dell'archivio<input type="password" id="p1" autocomplete="new-password" minlength="8" required></label>
      <label class="f">Ripeti la password<input type="password" id="p2" autocomplete="new-password" required></label>
      <p class="bad small" id="err" hidden></p>
      <div class="actions"><button type="button" class="btn" id="back">Indietro</button><button class="btn primary">Crea</button></div>
    </form>`);
  $('#back').onclick = renderWelcome;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const p1 = $('#p1').value, p2 = $('#p2').value, err = $('#err');
    if (p1.length < 8) { err.hidden = false; err.textContent = 'Almeno 8 caratteri.'; return; }
    if (p1 !== p2) { err.hidden = false; err.textContent = 'Le due password non coincidono.'; return; }
    await app.store.createVault(p1);
    await enter(true);
    toast('Archivio creato. Per usarlo anche sugli altri dispositivi collega il database nelle Impostazioni.');
  };
}
function syncFields(prefix = '') {
  const c = app.sync.cfg;
  return `<label class="f">Indirizzo del progetto Supabase<input type="url" id="${prefix}url" value="${esc(c.url || '')}" placeholder="https://xxxx.supabase.co" autocomplete="off"></label>
    <label class="f">Chiave pubblica (anon o publishable)<input type="text" id="${prefix}key" value="${esc(c.key || '')}" autocomplete="off" spellcheck="false"></label>
    ${c.fromLedger ? '<p class="small muted">Indirizzo e chiave sono quelli del Bilancio: va bene usare lo stesso progetto.</p>' : ''}
    <label class="f">Email dell'utente<input type="email" id="${prefix}em" value="${esc((c.session && c.session.email) || '')}" autocomplete="username"></label>
    <label class="f">Password dell'utente Supabase<input type="password" id="${prefix}pw" autocomplete="current-password"></label>`;
}
function renderJoin() {
  gate(`<h1>Collega questo dispositivo</h1>
    <p class="muted small">Inserisci i dati del database e la password dell'archivio scelta sul primo dispositivo.</p>
    <form id="f" class="stack">${syncFields()}
      <label class="f">Password dell'archivio<input type="password" id="vp" autocomplete="current-password" required></label>
      <p class="bad small" id="err" hidden></p>
      <div class="actions"><button type="button" class="btn" id="back">Indietro</button><button class="btn primary">Collega</button></div>
    </form>`);
  $('#back').onclick = renderWelcome;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#err'); err.hidden = true;
    const btn = e.submitter || $('#f .primary'); btn.disabled = true; btn.textContent = 'Collego…';
    try {
      app.sync.setServer($('#url').value.trim(), $('#key').value.trim());
      await app.sync.signIn($('#em').value.trim(), $('#pw').value);
      const rmeta = await app.sync.remoteMeta();
      if (!rmeta) throw new Error('Nel database non c\'è ancora un Kanban: crealo prima sul primo dispositivo e collegalo al database.');
      await app.store.adoptMeta(rmeta, $('#vp').value);
      await app.sync.run(app.store);
      await enter();
      toast('Dispositivo collegato');
    } catch (ex) {
      err.hidden = false; err.textContent = ex.message;
      btn.disabled = false; btn.textContent = 'Collega';
    }
  };
}
function renderLock() {
  gate(`<div class="logo">${I.logo.replace(/26/g, '64')}</div><h1>Personal Kanban</h1>
    <form id="f" class="stack"><label class="f">Password dell'archivio<input type="password" id="p" autocomplete="current-password" autofocus required></label>
    <p class="bad small" id="err" hidden></p><button class="btn primary">Apri</button></form>`);
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try { await app.store.unlock($('#p').value); await enter(); } catch (ex) { $('#err').hidden = false; $('#err').textContent = ex.message; }
  };
}
async function enter(fresh = false) {
  app.state = await app.store.loadState();
  app.cfg = cfgOf(app.state.cfg);
  if (fresh || !S().conts.size) await seedDefaults();
  await runHousekeeping();
  shell();
  render();
  scheduleSync(300);
}

// ---------------- Struttura ----------------
const VIEWS = [['board', 'Lavagna', I.board], ['matrix', 'Matrice', I.matrix], ['today', 'Today', I.today], ['tpl', 'Modelli', I.tpl]];
function shell() {
  $('#root').innerHTML = `
  <header class="top">
    <div class="brand">${I.logo}<span>Kanban</span></div>
    <nav class="views" aria-label="Viste">${VIEWS.map(([v, l]) => `<button data-view="${v}">${l}</button>`).join('')}</nav>
    <div class="filters" id="filters"></div>
    <div class="top-right">
      <span class="syncdot" id="syncdot" title=""></span>
      <button class="icon-btn" data-view="settings" aria-label="Impostazioni">${I.gear}</button>
      <button class="btn primary newbtn" data-new>${I.plus}<span class="lbl">Nuova attività</span></button>
    </div>
  </header>
  <main id="view"></main>
  <nav class="tabs" aria-label="Navigazione">
    <button data-view="board">${I.board}Lavagna</button>
    <button data-view="matrix">${I.matrix}Matrice</button>
    <button data-new aria-label="Nuova attività"><span class="plus">${I.plus}</span></button>
    <button data-view="today">${I.today}Today</button>
    <button data-view="tpl">${I.tpl}Modelli</button>
  </nav>`;
  document.body.addEventListener('click', onGlobalClick);
  document.addEventListener('keydown', onKey);
  setupDnD();
  renderStatus();
}
function onGlobalClick(e) {
  const v = e.target.closest('[data-view]');
  if (v) { app.view = v.dataset.view; if (app.view !== 'settings') localStorage.setItem(LS_VIEW, app.view); render(); window.scrollTo(0, 0); return; }
  if (e.target.closest('[data-new]')) { openCardForm(null); return; }
}
function onKey(e) {
  if (e.key === 'Escape') { const w = $$('.modal-wrap').pop(); if (w && w._close) { e.preventDefault(); w._close(); } return; }
  if ($('.modal-wrap') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'n') { e.preventDefault(); openCardForm(null); }
  if (e.key === '/') { e.preventDefault(); const s = $('#q'); if (s) s.focus(); }
}
function render() {
  if (!app.state || !$('#view')) return;
  $$('[data-view]').forEach((b) => { if (b.closest('.views, .tabs')) b.toggleAttribute('aria-current', b.dataset.view === app.view); if (b.hasAttribute('aria-current')) b.setAttribute('aria-current', 'page'); });
  renderFilters();
  const v = $('#view');
  const y = window.scrollY;
  if (app.view === 'board') renderBoard(v);
  else if (app.view === 'matrix') renderMatrix(v);
  else if (app.view === 'today') renderToday(v);
  else if (app.view === 'tpl') renderTemplates(v);
  else renderSettings(v);
  window.scrollTo(0, y);
}
function renderFilters() {
  const f = $('#filters');
  if (!f) return;
  if (app.view === 'settings' || app.view === 'tpl') { f.innerHTML = ''; return; }
  const tf = app.filters.tags;
  const tagLabel = !tf.length ? 'Tag: tutti' : tf.length === 1 ? (tf[0] ? (S().tags.get(tf[0]) || { name: '?' }).name : 'Senza tag') : `Tag: ${tf.length}`;
  const active = document.activeElement && document.activeElement.id === 'q';
  f.innerHTML = conts().map((k) => `<button class="fchip" style="--c:${colorHex(k.color)}" data-fc="${k.id}" aria-pressed="${app.filters.conts.includes(k.id)}"><span class="dot"></span>${esc(k.name)}</button>`).join('')
    + `<button class="fchip tagf" data-ft aria-pressed="${!!tf.length}">${I.tag}${esc(tagLabel)}${I.down}</button>`
    + `<input type="search" id="q" class="search" placeholder="Cerca" aria-label="Cerca attività" value="${esc(app.filters.q)}">`
    + (app.filters.conts.length || tf.length || app.filters.q ? '<button class="btn ghost sm" data-fclear>Azzera</button>' : '');
  f.onclick = (e) => {
    const c = e.target.closest('[data-fc]');
    if (c) { const id = c.dataset.fc; const a = app.filters.conts; app.filters.conts = a.includes(id) ? a.filter((x) => x !== id) : [...a, id]; saveFilters(); render(); }
    if (e.target.closest('[data-ft]')) openTagFilter();
    if (e.target.closest('[data-fclear]')) { app.filters = { conts: [], tags: [], q: '' }; saveFilters(); render(); }
  };
  const q = $('#q');
  q.oninput = () => { app.filters.q = q.value; clearTimeout(q._t); q._t = setTimeout(() => { render(); const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200); };
  if (active) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function openTagFilter() {
  const tags = [...S().tags.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const count = (id) => [...S().cards.values()].filter((c) => c.col !== 'done' && (c.tagId || '') === id).length;
  const sel = new Set(app.filters.tags);
  const m = modal('Filtra per tag', `<div class="stack">
    <input type="search" id="tq" placeholder="Cerca un tag" autofocus>
    <div class="chips" id="tl"></div>
    <div class="actions"><button class="btn" data-all>Tutti i tag</button><button class="btn primary" data-ok>Applica</button></div></div>`);
  const draw = () => {
    const q = norm($('#tq', m.el).value);
    $('#tl', m.el).innerHTML = [{ id: '', name: 'Senza tag' }, ...tags].filter((t) => !q || norm(t.name).includes(q))
      .map((t) => `<button class="choice" data-t="${t.id}" aria-pressed="${sel.has(t.id)}">${esc(t.name)} <span class="muted">${count(t.id)}</span></button>`).join('');
  };
  draw();
  $('#tq', m.el).oninput = draw;
  m.el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t) { const id = t.dataset.t; sel.has(id) ? sel.delete(id) : sel.add(id); t.setAttribute('aria-pressed', sel.has(id)); }
    if (e.target.closest('[data-all]')) { app.filters.tags = []; saveFilters(); m.close(); render(); }
    if (e.target.closest('[data-ok]')) { app.filters.tags = [...sel]; saveFilters(); m.close(); render(); }
  });
}

// Semaforo: verde = sì, rosso = no.
const lamp = (on, what) => `<span class="sem">${what}<i class="lamp ${on ? 'go' : 'stop'}" role="img" aria-label="${on ? 'sì' : 'no'}" title="${on ? 'Sì' : 'No'}"></i></span>`;
const sems = (q) => lamp(q.imp, 'IMPORTANTE') + lamp(q.urg, 'URGENTE');

// ---------------- Card ----------------
function cardHTML(c) {
  const cards = S().cards;
  const tag = tagName(c);
  const meta = [`<span class="dur">${esc(durLabel(c.dur))}</span>`];
  if (c.sched && c.col !== 'done') meta.push(`<span class="when">${esc(schedLabel(c.sched))}</span>`);
  if (c.deadline && c.col !== 'done') {
    const d = daysBetween(new Date(), parseYmd(c.deadline));
    meta.push(`<span class="${d <= 1 ? 'warn' : ''}">Scade ${d === 0 ? 'oggi' : d === 1 ? 'domani' : d < 0 ? 'scaduta' : fshort(parseYmd(c.deadline))}</span>`);
  }
  if (c.col !== 'done') {
    const q = queueAfter(c, cards), pos = seqPos(c, cards);
    if (q + pos > 1) meta.push(`<span>Sequenza ${pos}/${pos + q}</span>`);
  }
  let extra = '';
  if (c.col === 'pen') {
    const days = c.waitSince ? daysBetween(parseYmd(c.waitSince), new Date()) : 0;
    const fu = c.followUp ? daysBetween(new Date(), parseYmd(c.followUp)) : null;
    const late = days >= 14 || (fu != null && fu <= 1);
    extra = `<div class="wait ${late ? 'late' : ''}">In attesa${c.waitWho ? ' di ' + esc(c.waitWho) : ''} da ${days} gg${c.followUp ? ' · sollecito ' + (fu === 0 ? 'oggi' : fu === 1 ? 'domani' : fshort(parseYmd(c.followUp))) : ''}</div>`;
  }
  if (c.followDue && c.col === 'today') extra = `<div class="flag">Sollecito${c.waitWho ? ' a ' + esc(c.waitWho) : ''}: tornata da The Pen</div>`;
  return `<article class="card ${c.col === 'done' ? 'done' : ''}" draggable="true" data-card="${c.id}" style="--c:${colorOf(c)}" tabindex="0" role="button" aria-label="${esc((tag ? tag + ': ' : '') + c.action)}">
    <div class="top"><span class="tag ${tag ? '' : 'none'}">${c.col === 'done' ? I.check + ' ' : ''}${esc(tag || 'Senza tag')}</span><span class="dot" style="--c:${colorOf(c)}"></span></div>
    <div class="act">${esc(c.action)}</div>
    <div class="meta">${meta.join('')}</div>${extra}</article>`;
}
function bindCards(root) {
  root.onclick = (e) => {
    const a = e.target.closest('[data-act]');
    if (a) { handleAct(a); return; }
    const c = e.target.closest('[data-card]');
    if (c) openCardForm(S().cards.get(c.dataset.card));
  };
  root.onkeydown = (e) => {
    const c = e.target.closest('[data-card]');
    if (c && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); openCardForm(S().cards.get(c.dataset.card)); }
  };
}
function handleAct(a) {
  const k = a.dataset.act, id = a.dataset.id;
  if (k === 'done') moveCard(id, 'done');
  else if (k === 'totoday') moveCard(id, 'today');
  else if (k === 'archive') openArchive();
  else if (k === 'plan') openPlanDay();
  else if (k === 'runsc') runShortcut();
  else if (k === 'refresh') { scheduleSync(0); }
  else if (k === 'goto') { const el = document.getElementById('col-' + a.dataset.col); if (el) el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); }
  else if (k === 'settings') { app.view = 'settings'; render(); }
}

// ---------------- Lavagna ----------------
function todayLoad() {
  const list = cardsIn('today');
  const load = list.reduce((s, c) => s + durMin(c, app.cfg), 0);
  const cap = capacity(new Date(), app.cfg, app.events, new Date());
  return { list, load, cap };
}
function renderBoard(v) {
  const cards = S().cards;
  const backlog = cardsIn('backlog').filter((c) => !isBlocked(c, cards));
  const blockedN = cardsIn('backlog').length - backlog.length;
  const quads = QUADS.map((q) => ({ ...q, cards: backlog.filter((c) => !!c.imp === q.imp && !!c.urg === q.urg && visible(c)) }));
  const ready = cardsIn('ready');
  const { load, cap } = todayLoad();
  const pen = cardsIn('pen').sort((a, b) => (a.followUp || '9') .localeCompare(b.followUp || '9'));
  const ws = weekStart().getTime();
  const done = cardsIn('done').filter((c) => (c.doneAt || 0) >= ws).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const col = (id, head, list, drop, extra = '') => `<section class="col ${id.startsWith('q') ? '' : 'flow'}" id="col-${id}" data-drop="${drop}" aria-label="${esc(head.label || head.title)}">
      <div class="col-head ${head.quad ? 'quad-col' : ''}">${head.quad ? `<div class="t">${lamp(head.quad.imp, 'IMPORTANTE')}<b>${esc(head.meta)}</b></div>${lamp(head.quad.urg, 'URGENTE')}`
        : `<div class="t"><h2>${esc(head.title)}</h2><b>${esc(head.meta || '')}</b></div>${head.sub || ''}${head.bar || ''}`}</div>
      ${list.length ? list.map(cardHTML).join('') : '<div class="empty">Vuota</div>'}${extra}</section>`;
  const qhead = (q) => ({ quad: q, label: q.title, meta: String(q.cards.length) });

  const wip = app.cfg.wipReady;
  const overCap = load > cap.capMin;
  const pct = cap.capMin ? Math.min(100, Math.round(load / cap.capMin * 100)) : (load ? 100 : 0);
  const shownDone = done.slice(0, 8);
  v.innerHTML = `
    <div class="colnav" role="toolbar" aria-label="Vai alla colonna">
      ${QUADS.map((q) => `<button class="fchip" data-act="goto" data-col="${q.id}">${esc(q.title)}</button>`).join('')}
      ${['ready', 'today', 'pen', 'done'].map((c) => `<button class="fchip" data-act="goto" data-col="${c}">${COL_LABEL[c]}</button>`).join('')}
    </div>
    <div class="board" id="board">
      <section class="backlog" aria-label="Backlog">
        <div class="backlog-head"><h2>Backlog</h2><span class="small muted">${backlog.length} attività${blockedN ? ` · ${blockedN} in sequenza` : ''}</span></div>
        <div class="quads">${quads.map((q) => col(q.id, qhead(q), q.cards, `backlog:${q.id}`)).join('')}</div>
      </section>
      ${col('ready', { title: 'Ready', meta: `${ready.length} / ${wip}`, sub: `<span class="sub ${ready.length > wip ? 'over' : ''}">${ready.length > wip ? 'Limite superato' : 'limite WIP ' + wip}</span>` }, ready.filter(visible), 'ready')}
      ${col('today', { title: 'Today', meta: `${fmtMin(load)} / ${fmtMin(cap.capMin)}`, sub: `<span class="sub ${overCap ? 'over' : ''}">${overCap ? 'Oltre di ' + fmtMin(load - cap.capMin) : fmtMin(cap.capMin - load) + ' ancora libere'}</span>`, bar: `<div class="bar ${overCap ? 'over' : ''}"><i style="width:${pct}%"></i></div>` }, cardsIn('today').filter(visible), 'today')}
      ${col('pen', { title: 'The Pen', meta: String(pen.length), sub: '<span class="sub">in attesa di altri</span>' }, pen.filter(visible), 'pen')}
      ${col('done', { title: 'Done', meta: String(done.length), sub: '<span class="sub">chiuse questa settimana</span>' }, shownDone.filter(visible), 'done',
        `<button class="more" data-act="archive">${done.length > 8 ? `+ altre ${done.length - 8} · ` : ''}Archivio</button>`)}
    </div>`;
  bindCards(v);
}

// ---------------- Matrice ----------------
function renderMatrix(v) {
  const cards = S().cards;
  const st = app.mxStatus;
  const mx = matrix(cards, S().tags, app.cfg, (c) => visible(c) && (!st || statusOf(c, cards) === st));
  const total = mx.reduce((s, q) => s + q.count, 0), mins = mx.reduce((s, q) => s + q.minutes, 0);
  const stBtn = (k, l) => `<button class="fchip tagf" data-mxs="${k}" aria-pressed="${st === k}">${l}</button>`;
  v.innerHTML = `<div class="mx-head"><h1>Matrice</h1><span class="muted small">${total} attività aperte · ${fmtMin(mins)} di lavoro stimato</span>
      <span class="grow"></span><div class="row">${stBtn('', 'Tutte')}${['backlog', 'ready', 'today', 'pen', 'seq'].map((k) => stBtn(k, STATUS_LABEL[k])).join('')}</div>
      <button class="btn ghost sm" data-mxall>${app.mxAllClosed ? 'Espandi tutto' : 'Comprimi tutto'}</button></div>
    <div class="mx">${mx.map((q) => `<section class="quad" data-dropq="${q.id}" aria-label="${esc(q.title)}">
        <div class="quad-head"><h2>${esc(q.title)}</h2>${sems(q)}
          <span class="grow"></span><b class="small">${q.count} attività · ${fmtMin(q.minutes)}</b></div>
        ${q.groups.length ? q.groups.map((g) => {
          const key = q.id + ':' + g.tagId;
          const open = !app.mxClosed.has(key);
          const dots = [...new Set(g.items.map(colorOf))];
          return `<div class="grp"><button class="grp-h" data-grp="${esc(key)}" aria-expanded="${open}">${I.chev}${dots.map((c) => `<span class="dot" style="--c:${c}"></span>`).join('')}
              <span class="${g.tagId ? '' : 'muted'}" style="${g.tagId ? '' : 'font-style:italic'}">${esc(g.name || 'Senza tag')}</span><span class="n">${g.items.length}</span><span class="h">${fmtMin(g.minutes)}</span></button>
            ${open ? `<div class="grp-items">${g.items.map((c) => { const s = statusOf(c, cards); return `<button class="it" data-card="${c.id}" draggable="true"><span class="dot" style="--c:${colorOf(c)}"></span><span class="a">${esc(c.action)}</span><span class="st s-${s}">${STATUS_LABEL[s]}</span><span class="d">${esc(durLabel(c.dur))}</span></button>`; }).join('')}</div>` : ''}</div>`;
        }).join('') : '<div class="empty">Nessuna attività</div>'}
      </section>`).join('')}</div>`;
  bindCards(v);
  const cardClick = v.onclick;
  v.onclick = (e) => {
    const g = e.target.closest('[data-grp]');
    if (g) { const k = g.dataset.grp; app.mxClosed.has(k) ? app.mxClosed.delete(k) : app.mxClosed.add(k); render(); return; }
    const s = e.target.closest('[data-mxs]');
    if (s) { app.mxStatus = s.dataset.mxs; render(); return; }
    if (e.target.closest('[data-mxall]')) {
      app.mxAllClosed = !app.mxAllClosed;
      app.mxClosed = new Set();
      if (app.mxAllClosed) mx.forEach((q) => q.groups.forEach((g) => app.mxClosed.add(q.id + ':' + g.tagId)));
      render(); return;
    }
    cardClick(e);
  };
}

// ---------------- Today ----------------
function renderToday(v) {
  const now = new Date();
  const { list, load, cap } = todayLoad();
  const over = load > cap.capMin;
  const byCont = new Map();
  for (const c of list) byCont.set(colorOf(c), (byCont.get(colorOf(c)) || 0) + durMin(c, app.cfg));
  const scale = Math.max(cap.capMin, load) || 1;
  const w = cap.window;
  const sorted = list.slice().sort((a, b) => (a.sched ? new Date(a.sched.start) : Infinity) - (b.sched ? new Date(b.sched.start) : Infinity) || prioRank(a) - prioRank(b) || a.order - b.order);
  const left = cap.capMin - load;
  const sugg = left > 0 ? cardsIn('ready').filter((c) => !isBlocked(c, S().cards) && durMin(c, app.cfg) <= left).sort((a, b) => prioRank(a) - prioRank(b) || a.order - b.order).slice(0, 3) : [];
  const doneToday = cardsIn('done').filter((c) => c.doneAt && ymd(new Date(c.doneAt)) === ymd(now));
  const pend = pendingCount();
  let timeline = '<p class="small muted">Oggi non hai una finestra di lavoro: impostala nelle Impostazioni.</p>';
  if (w) {
    const span = w.end - w.start;
    const pos = (d) => Math.max(0, Math.min(100, (d - w.start) / span * 100));
    const blocks = (cap.busy || []).map(([a, b]) => `<i class="busy" style="left:${pos(a)}%;width:${pos(b) - pos(a)}%" title="Occupato ${hhmm(a)}–${hhmm(b)}"></i>`).join('')
      + list.filter((c) => c.sched && ymd(new Date(c.sched.start)) === ymd(now)).map((c) => { const a = new Date(c.sched.start), b = new Date(c.sched.end); return `<i class="task" style="--c:${colorOf(c)};left:${pos(a)}%;width:${pos(b) - pos(a)}%" title="${esc(c.action)}"></i>`; }).join('')
      + (now > w.start && now < w.end ? `<i class="now" style="left:${pos(now)}%"></i>` : '');
    const hs = [], step = span > 6 * 3600000 ? 2 : 1;
    for (let h = w.start.getHours() + (w.start.getMinutes() ? 1 : 0); h <= w.end.getHours(); h += step) hs.push(h);
    timeline = `<div class="tl" role="img" aria-label="Giornata dalle ${hhmm(w.start)} alle ${hhmm(w.end)}">${blocks}</div><div class="ticks">${hs.map((h) => `<span>${h}</span>`).join('')}</div>
      ${cap.busy && cap.busy.length ? `<div class="split" style="justify-content:flex-start;gap:14px">${cap.busy.map(([a, b]) => `<span>${hhmm(a)}–${hhmm(b)} occupato</span>`).join('')}</div>` : ''}`;
  }
  let agendaNote;
  if (!app.cfg.linked) agendaNote = `<div class="note">L'agenda non è ancora collegata: il tempo libero non tiene conto dei tuoi impegni. <a href="#" data-act="settings">Collegala nelle Impostazioni</a>.</div>`;
  else if (app.agendaErr) agendaNote = `<div class="note warn">${esc(app.agendaErr)}</div>`;
  else {
    const lp = app.link && app.link.last_push ? new Date(app.link.last_push) : null;
    const stale = !lp || ymd(lp) !== ymd(now);
    agendaNote = `<div class="split"><span class="${stale ? 'warn' : ''}">${lp ? `Agenda letta ${ymd(lp) === ymd(now) ? 'alle ' + hhmm(lp) : 'il ' + fshort(lp) + ' alle ' + hhmm(lp)}` : 'Agenda non ancora letta'}${pend ? ` · ${pend} ${pend === 1 ? 'modifica' : 'modifiche'} da scrivere` : ''}</span>
      <button class="btn ghost sm" data-act="runsc">${I.sync} Aggiorna agenda</button></div>`;
  }
  const row = (c, sugg = false) => `<li class="li ${sugg ? 'sugg' : ''} ${c.col === 'done' ? 'done' : ''}" data-card="${c.id}" style="--c:${colorOf(c)}">
      ${sugg ? '' : c.col === 'done' ? `<span class="chk" aria-hidden="true">${I.check}</span>` : `<button class="chk" data-act="done" data-id="${c.id}" aria-label="Segna come fatta"></button>`}
      <div class="body"><div class="tg">${esc(tagName(c) || 'Senza tag')}${c.followDue ? ' · <span class="warn">sollecito</span>' : ''}</div><div class="ac">${esc(c.action)}</div></div>
      ${c.sched && c.col !== 'done' ? `<span class="tm">${hhmm(new Date(c.sched.start))}</span>` : ''}<span class="du">${esc(durLabel(c.dur))}</span>
      ${sugg ? `<button class="btn primary sm" data-act="totoday" data-id="${c.id}">Aggiungi</button>` : ''}</li>`;
  v.innerHTML = `<div class="today">
    <div class="today-head"><div><h1>Today</h1><div class="muted">${fday(now).replace(/^./, (x) => x.toUpperCase())}</div></div><span class="grow"></span>
      <button class="btn" data-act="plan">${I.cal} Pianifica la giornata</button></div>
    <div class="stack">
      <section class="panel" aria-label="Tempo disponibile">
        <div class="row" style="align-items:baseline"><span class="big">${fmtMin(load)}</span><span class="muted">caricate su ${fmtMin(cap.capMin)} libere</span><span class="grow"></span>
          <b class="${over ? 'bad' : 'small'}" style="color:${over ? '' : 'var(--link)'}">${over ? 'Oltre di ' + fmtMin(load - cap.capMin) : fmtMin(cap.capMin - load) + ' libere'}</b></div>
        <div class="bar ${over ? 'over' : ''}" style="height:9px">${[...byCont.entries()].map(([c, m]) => `<i style="--c:${c};width:${m / scale * 100}%"></i>`).join('')}</div>
        <div class="split"><span>${!w ? 'Nessuna finestra oggi' : cap.trimmed ? 'Da adesso alle ' + hhmm(w.end) + ' · ' + fmtMin(cap.windowMin) : 'Finestra ' + hhmm(w.start) + '–' + hhmm(w.end) + ' · ' + fmtMin(cap.windowMin)}</span><span>Agenda −${fmtMin(cap.busyMin)}</span><span>Margine ${app.cfg.margin}% −${fmtMin(cap.marginMin)}</span></div>
      </section>
      <section class="panel" aria-label="Agenda"><div class="row" style="justify-content:space-between"><b class="small">Agenda</b></div>${timeline}${agendaNote}</section>
    </div>
    <div class="stack">
      <div class="sec-h"><h2>Da fare oggi</h2><span class="small muted">${list.length} attività</span></div>
      ${sorted.length ? `<ul class="list">${sorted.map((c) => row(c)).join('')}</ul>` : '<div class="empty">Niente in Today: scegli qualcosa da Ready o dal backlog.</div>'}
      ${sugg.length ? `<div class="sec-h"><h2>Ci sta ancora</h2><span class="small muted">da Ready</span></div><ul class="list">${sugg.map((c) => row(c, true)).join('')}</ul>` : ''}
      ${doneToday.length ? `<div class="sec-h"><h2>Fatte oggi</h2><span class="small muted">${doneToday.length}</span></div><ul class="list">${doneToday.map((c) => row(c)).join('')}</ul>` : ''}
    </div></div>`;
  bindCards(v);
}

// ---------------- Spostamenti e agenda ----------------
function setSched(c, next) {
  const ops = schedOps(c, next, S().tags);
  const cr = ops.find((o) => o.kind === 'create');
  c.sched = next ? { start: new Date(next.start).toISOString(), end: new Date(next.end).toISOString(), op: cr && cr.id, at: Date.now() } : null;
  return ops;
}
function penPrompt(c) {
  return new Promise((res) => {
    let done = false;
    const def = c.followUp || ymd(addDays(new Date(), app.cfg.penDays));
    const m = modal('In attesa di altri', `<form class="stack" id="pf">
      <label class="f">Chi aspetti <span class="opt">· facoltativo</span><input type="text" id="who" value="${esc(c.waitWho || tagName(c))}" autofocus></label>
      <label class="f">Quando sollecitare<input type="date" id="fu" value="${def}" required></label>
      <p class="small muted">Quel giorno la card torna da sola in Today.</p>
      <div class="actions"><button type="button" class="btn" data-close>Annulla</button><button class="btn primary">Metti in The Pen</button></div></form>`, { onClose: () => { if (!done) res(null); } });
    $('#pf', m.el).onsubmit = (e) => { e.preventDefault(); done = true; const r = { who: $('#who', m.el).value.trim(), date: $('#fu', m.el).value }; m.close(); res(r); };
  });
}
async function moveCard(id, toCol, opts = {}) {
  const old = S().cards.get(id);
  if (!old) return;
  const c = { ...old };
  const from = c.col;
  if (toCol === 'ready' && from !== 'ready') {
    const n = cardsIn('ready').length;
    if (n >= app.cfg.wipReady && !(await confirmBox('Limite di Ready', `In Ready ci sono già ${n} attività su un limite di ${app.cfg.wipReady}. La sposti lo stesso?`, 'Sposta'))) return;
  }
  if (toCol === 'pen' && from !== 'pen') {
    const r = opts.pen || (await penPrompt(c));
    if (!r) return;
    c.waitWho = r.who; c.followUp = r.date; c.waitSince = ymd(new Date());
  }
  if (toCol === 'done') c.doneAt = Date.now(); else if (from === 'done') c.doneAt = null;
  if (toCol !== 'today') c.followDue = false;
  if (toCol !== 'pen' && from === 'pen') c.followUp = '';
  if ('imp' in opts) c.imp = opts.imp;
  if ('urg' in opts) c.urg = opts.urg;
  c.order = opts.order != null ? opts.order : from === toCol ? c.order : Date.now();
  if (from !== toCol) c.movedAt = Date.now();
  c.col = toCol;
  let ops = [];
  if (from !== toCol) {
    const r = schedOnMove(old, toCol);
    if (r.change) ops = setSched(c, r.sched);
  }
  await putCard(c);
  if (ops.length) await queueOps(ops);
  if (toCol === 'done' && from !== 'done') {
    const next = [...S().cards.values()].filter((x) => x.afterId === c.id && x.col !== 'done');
    await runHousekeeping();
    if (next.length) toast(`Ora disponibile: ${next.map((x) => x.action).join(', ')}`);
    else toast('Fatta!', '', { label: 'Annulla', fn: () => moveCard(id, from, { order: old.order, pen: { who: old.waitWho, date: old.followUp } }) });
  }
  if (toCol === 'today' && from !== 'today') {
    const { load, cap } = todayLoad();
    if (load > cap.capMin) toast(`Today supera il tempo libero di ${fmtMin(load - cap.capMin)}`, 'err');
  }
}

function loadPending() { try { return JSON.parse(localStorage.getItem(LS_OPS) || '[]'); } catch { return []; } }
function savePending(p) { localStorage.setItem(LS_OPS, JSON.stringify(p)); }
function pendingCount() { return loadPending().length + app.ops.filter((o) => !o.done_at).length; }
async function flushOps() {
  const p = loadPending();
  if (!p.length || !app.sync.loggedIn || !app.cfg.linked) return false;
  try { await app.sync.insertOps(p); savePending(loadPending().filter((x) => !p.some((y) => y.id === x.id))); return true; } catch (e) { app.agendaErr = e.message; return false; }
}
async function queueOps(ops) {
  if (!app.cfg.linked) return; // agenda non collegata: l'orario resta solo sulla card
  savePending([...loadPending(), ...ops]);
  await flushOps();
  if (app.cfg.autoRun) runShortcut(true);
  else toast('Agenda da aggiornare', '', { label: 'Aggiorna', fn: runShortcut });
}
async function runShortcut(auto = false) {
  if (!app.cfg.linked) { toast('Collega prima l\'agenda nelle Impostazioni'); return; }
  if (loadPending().length) await flushOps();
  if (loadPending().length && !app.sync.loggedIn) { toast('Accedi al database (Impostazioni) per scrivere in agenda', 'err'); return; }
  app.waitingShortcut = Date.now();
  const url = 'shortcuts://run-shortcut?name=' + encodeURIComponent(app.cfg.shortcut);
  if (auto) setTimeout(() => { window.location.href = url; }, 250); else window.location.href = url;
}
async function refreshAgenda() {
  if (!app.sync.loggedIn || !app.cfg.linked) return;
  try {
    const from = addDays(startOfDay(new Date()), -1), to = addDays(from, 16);
    const [link, events, ops] = await Promise.all([app.sync.link(), app.sync.events(from.toISOString(), to.toISOString()), app.sync.ops(addDays(new Date(), -60).toISOString())]);
    app.link = link; app.events = events; app.ops = ops; app.agendaErr = '';
    const ch = reconcile(S().cards, events, ops, link);
    for (const c of ch) await putCard(c, { quiet: true });
    if (ch.length) toast(ch.length === 1 ? 'Un orario è stato aggiornato da Calendario' : `${ch.length} orari aggiornati da Calendario`);
  } catch (e) { app.agendaErr = 'Agenda: ' + e.message; }
}

function openSchedule(card, after = null) {
  const c = S().cards.get(card.id) || card;
  const need = durMin(c, app.cfg);
  let day = c.sched ? startOfDay(new Date(c.sched.start)) : startOfDay(new Date());
  const m = modal(c.sched ? 'Sposta in agenda' : 'Metti in agenda', `<div class="stack">
    <div><b>${esc(calTitle(c, S().tags))}</b> <span class="muted">· ${esc(durLabel(c.dur))}</span></div>
    <div class="chips" id="days"></div>
    <div id="slots" class="stack" style="gap:8px"></div>
    <div class="row"><label class="f grow">Inizio<input type="time" id="st" step="900"></label><label class="f grow">Fine<input type="time" id="en" step="900"></label></div>
    <p class="small muted" id="hint"></p>
    <div class="actions">${c.sched ? '<button class="btn danger" data-rm>Togli dall\'agenda</button>' : ''}<button class="btn" data-close>Annulla</button><button class="btn primary" data-ok>${c.sched ? 'Sposta' : 'Metti in agenda'}</button></div></div>`);
  const drawDays = () => {
    const opts = [0, 1, 2].map((i) => addDays(startOfDay(new Date()), i));
    $('#days', m.el).innerHTML = opts.map((d, i) => `<button class="choice" data-d="${ymd(d)}" aria-pressed="${ymd(d) === ymd(day)}">${['Oggi', 'Domani', 'Dopodomani'][i]}</button>`).join('')
      + `<input type="date" id="dd" value="${ymd(day)}" style="width:auto;min-height:36px" aria-label="Altro giorno">`;
  };
  const drawSlots = () => {
    const slots = freeSlots(day, app.cfg, app.events, S().cards, { exceptCard: c.id });
    const w = windowOf(day, app.cfg);
    const far = daysBetween(new Date(), day) > 13;
    $('#slots', m.el).innerHTML = !w ? '<div class="note">In questo giorno non hai una finestra di lavoro.</div>'
      : (slots.length ? `<div class="small muted">Fasce libere${app.cfg.linked ? '' : ' (agenda non collegata: contano solo le attività già pianificate)'}</div><div class="chips">${slots.map(([a, b]) => {
        const mins = (b - a) / MIN; return `<button class="choice" data-s="${hhmm(a)}" ${mins < need ? 'style="opacity:.55"' : ''}>${hhmm(a)}–${hhmm(b)} · ${fmtMin(mins)}</button>`;
      }).join('')}</div>` : '<div class="note">Nessuna fascia libera in questo giorno.</div>')
      + (far ? '<div class="note warn">L\'agenda viene letta solo per i prossimi 14 giorni: controlla di essere libero.</div>' : '');
    const st = $('#st', m.el);
    if (!st.value) {
      const fit = slots.find(([a, b]) => (b - a) / MIN >= need) || slots[0];
      st.value = c.sched && ymd(new Date(c.sched.start)) === ymd(day) ? hhmm(new Date(c.sched.start)) : fit ? hhmm(fit[0]) : w ? hhmm(w.start) : '09:00';
    }
    syncEnd();
  };
  const syncEnd = () => {
    const s = hm($('#st', m.el).value);
    $('#en', m.el).value = `${pad(Math.floor((s + need) / 60) % 24)}:${pad((s + need) % 60)}`;
    $('#hint', m.el).textContent = need ? `Durata ${fmtMin(need)}.` : 'Questa attività non ha una durata.';
  };
  drawDays(); drawSlots();
  m.el.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-d]');
    if (d) { day = parseYmd(d.dataset.d); $('#st', m.el).value = ''; drawDays(); drawSlots(); }
    const s = e.target.closest('[data-s]');
    if (s) { $('#st', m.el).value = s.dataset.s; syncEnd(); }
    if (e.target.closest('[data-rm]')) {
      const x = { ...S().cards.get(c.id) };
      const ops = setSched(x, null);
      await putCard(x); m.close(); await queueOps(ops); if (after) after();
    }
    if (e.target.closest('[data-ok]')) {
      const st = hm($('#st', m.el).value), en = hm($('#en', m.el).value);
      const start = new Date(day); start.setHours(0, st, 0, 0);
      const end = new Date(day); end.setHours(0, en > st ? en : st + Math.max(need, 15), 0, 0);
      const x = { ...S().cards.get(c.id) };
      const ops = setSched(x, { start, end });
      if (en > st && en - st !== need) x.dur = en - st;
      if (ymd(day) === ymd(new Date()) && x.col !== 'today' && x.col !== 'done') { x.col = 'today'; x.movedAt = Date.now(); x.order = Date.now(); }
      await putCard(x); m.close(); await queueOps(ops); if (after) after();
    }
  });
  m.el.addEventListener('change', (e) => {
    if (e.target.id === 'dd' && e.target.value) { day = parseYmd(e.target.value); $('#st', m.el).value = ''; drawDays(); drawSlots(); }
    if (e.target.id === 'st') syncEnd();
  });
}
function openPlanDay() {
  const day = startOfDay(new Date());
  const { placed, left } = planDay(day, app.cfg, app.events, S().cards);
  const already = cardsIn('today').filter((c) => c.sched);
  const m = modal('Pianifica la giornata', `<div class="stack">
    ${placed.length ? `<p class="small muted">Ecco come sistemerei le attività di Today negli spazi liberi, partendo dalle più importanti e urgenti.</p>
      <ul class="list">${placed.map((p) => `<li class="li" style="--c:${colorOf(p.card)};cursor:default"><span class="dot"></span><div class="body"><div class="tg">${esc(tagName(p.card) || 'Senza tag')}</div><div class="ac">${esc(p.card.action)}</div></div><span class="tm">${hhmm(p.start)}–${hhmm(p.end)}</span></li>`).join('')}</ul>`
      : '<div class="note">Non c\'è nulla da sistemare: le attività di Today sono già in agenda o non ci sono spazi liberi abbastanza lunghi.</div>'}
    ${left.length ? `<div class="note warn">Non ci stanno oggi: ${left.map((c) => esc(c.action)).join(', ')}.</div>` : ''}
    ${already.length ? `<p class="small muted">Già in agenda: ${already.length}.</p>` : ''}
    ${app.cfg.linked ? '' : '<div class="note">L\'agenda non è collegata: gli spazi liberi non tengono conto dei tuoi impegni.</div>'}
    <div class="actions"><button class="btn" data-close>Annulla</button>${placed.length ? '<button class="btn primary" data-ok>Metti in agenda</button>' : ''}</div></div>`);
  m.el.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-ok]')) return;
    let ops = [];
    for (const p of placed) {
      const x = { ...S().cards.get(p.card.id) };
      ops = ops.concat(setSched(x, { start: p.start, end: p.end }));
      await putCard(x, { quiet: true });
    }
    m.close(); changed();
    await queueOps(ops);
  });
}
function openArchive() {
  const done = cardsIn('done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  const weeks = new Map();
  for (const c of done) { const k = ymd(weekStart(new Date(c.doneAt || 0))); if (!weeks.has(k)) weeks.set(k, []); weeks.get(k).push(c); }
  const m = modal('Archivio delle attività fatte', done.length ? [...weeks.entries()].map(([k, list]) => `<div class="sec-h"><h2 style="font-size:15px">Settimana del ${fshort(parseYmd(k))}</h2><span class="small muted">${list.length} · ${fmtMin(list.reduce((s, c) => s + durMin(c, app.cfg), 0))}</span></div>
    <ul class="list" style="margin:6px 0 12px">${list.map((c) => `<li class="li done" style="--c:${colorOf(c)}"><span class="chk">${I.check}</span><div class="body"><div class="tg">${esc(tagName(c) || 'Senza tag')}</div><div class="ac">${esc(c.action)}</div></div><button class="btn sm" data-reopen="${c.id}">Riapri</button></li>`).join('')}</ul>`).join('') : '<p class="muted">Ancora nessuna attività chiusa.</p>', { wide: true });
  m.el.addEventListener('click', async (e) => { const b = e.target.closest('[data-reopen]'); if (b) { m.close(); await moveCard(b.dataset.reopen, 'backlog'); } });
}

// ---------------- Nuova attività / modifica ----------------
function contChips(sel) {
  return conts().map((k) => `<button type="button" class="choice cont" style="--c:${colorHex(k.color)}" data-cont="${k.id}" aria-pressed="${k.id === sel}"><span class="dot"></span>${esc(k.name)}</button>`).join('')
    + '<button type="button" class="choice add" data-addcont aria-label="Nuovo contenitore">' + I.plus + '</button>';
}
function durChips(d) {
  const custom = d != null && d !== '' && !DUR_PRESETS.includes(d);
  return DUR_PRESETS.map((p) => `<button type="button" class="choice" data-dur="${p}" aria-pressed="${p === d}">${durLabel(p)}</button>`).join('')
    + `<button type="button" class="choice" data-dur="other" aria-pressed="${custom}">Altro…</button>`;
}
function newContForm(onDone) {
  const free = freeColors(S().conts);
  if (!free.length) { toast('Tutti i colori sono già usati'); return; }
  let color = free[0].id;
  const m = modal('Nuovo contenitore', `<form class="stack" id="cf"><label class="f">Nome<input type="text" id="cn" required autofocus maxlength="30"></label>
    <div class="f"><span>Colore <span class="opt">· solo quelli liberi</span></span><div class="swatches">${free.map((p) => `<button type="button" class="sw" style="--c:${p.hex}" data-sw="${p.id}" aria-label="${p.name}" aria-pressed="${p.id === color}"></button>`).join('')}</div></div>
    <div class="actions"><button type="button" class="btn" data-close>Annulla</button><button class="btn primary">Crea</button></div></form>`);
  m.el.addEventListener('click', (e) => { const s = e.target.closest('[data-sw]'); if (s) { color = s.dataset.sw; $$('[data-sw]', m.el).forEach((b) => b.setAttribute('aria-pressed', b === s)); } });
  $('#cf', m.el).onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#cn', m.el).value.trim();
    if (!name) return;
    if (conts().some((k) => norm(k.name) === norm(name))) { toast('Esiste già un contenitore con questo nome', 'err'); return; }
    const k = { id: uid(), name, color, order: conts().length };
    await putCont(k); m.close(); onDone && onDone(k);
  };
}
// Campo tag con suggerimenti: niente doppioni scritti in modo diverso.
function tagField(host, f, onChange) {
  const openCount = (id) => [...S().cards.values()].filter((c) => c.tagId === id && c.col !== 'done').length;
  const draw = () => {
    if (f.tagId || f.tagNew) {
      const name = f.tagId ? (S().tags.get(f.tagId) || { name: '?' }).name : f.tagNew;
      host.innerHTML = `<span class="tagsel">${I.tag} ${esc(name)}${f.tagNew ? ' <span class="muted small">(nuovo)</span>' : ''}<button type="button" class="icon-btn" style="width:28px;height:28px" data-untag aria-label="Togli il tag">✕</button></span>`;
      return;
    }
    host.innerHTML = `<div class="ac-wrap"><input type="text" id="tagq" autocomplete="off" placeholder="Cliente o progetto" role="combobox" aria-autocomplete="list" aria-expanded="false"><div class="ac-list" id="tagl" hidden role="listbox"></div></div>`;
    const q = $('#tagq', host), l = $('#tagl', host);
    let hi = 0, items = [];
    const list = () => {
      const t = q.value.trim();
      const sug = suggestTags(S().tags, t, 6);
      const exact = findTag(S().tags, t);
      const sim = similarTag(S().tags, t);
      items = sug.map((x) => ({ kind: 'tag', id: x.id, name: x.name }));
      if (sim && !items.some((x) => x.id === sim.id)) items.unshift({ kind: 'tag', id: sim.id, name: sim.name, hint: 'Forse intendevi questo?' });
      if (t && !exact) items.push({ kind: 'new', name: t });
      hi = Math.min(hi, Math.max(0, items.length - 1));
      l.hidden = !items.length || document.activeElement !== q;
      q.setAttribute('aria-expanded', !l.hidden);
      l.innerHTML = items.map((x, i) => x.kind === 'tag'
        ? `<button type="button" role="option" class="${i === hi ? 'hl' : ''}" data-i="${i}">${I.tag}<span>${esc(x.name)}</span>${x.hint ? `<span class="small warn">${x.hint}</span>` : ''}<span class="grow"></span><span class="small muted">${openCount(x.id)} ${openCount(x.id) === 1 ? "aperta" : "aperte"}</span></button>`
        : `<button type="button" role="option" class="create ${i === hi ? 'hl' : ''}" data-i="${i}">${I.plus}Crea tag «${esc(x.name)}»${sim ? ' <span class="small muted">(attento: simile a ' + esc(sim.name) + ')</span>' : ''}</button>`).join('');
    };
    const pick = (x) => {
      if (x.kind === 'tag') { f.tagId = x.id; f.tagNew = ''; } else { f.tagNew = x.name.replace(/\s+/g, ' ').trim(); f.tagId = ''; }
      draw(); onChange();
      const next = host.closest('form, .stack') && $('#act', host.closest('.modal-body') || document);
      if (next) next.focus();
    };
    q.oninput = () => { hi = 0; list(); };
    q.onfocus = list;
    q.onblur = () => setTimeout(() => { l.hidden = true; }, 150);
    q.onkeydown = (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(items.length - 1, hi + 1); list(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); list(); }
      if (e.key === 'Enter' && items.length && q.value.trim()) { e.preventDefault(); pick(items[hi]); }
    };
    l.onmousedown = (e) => e.preventDefault();
    l.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) pick(items[Number(b.dataset.i)]); };
  };
  host.onclick = (e) => { if (e.target.closest('[data-untag]')) { f.tagId = ''; f.tagNew = ''; draw(); onChange(); setTimeout(() => { const q = $('#tagq', host); if (q) q.focus(); }, 0); } };
  draw();
}

function openCardForm(card, preset = {}) {
  const isNew = !card;
  const c = card ? S().cards.get(card.id) : null;
  const f = c ? { tagId: c.tagId || '', tagNew: '', action: c.action, dur: c.dur, contId: c.contId, imp: !!c.imp, urg: !!c.urg, notes: c.notes || '', deadline: c.deadline || '', waitWho: c.waitWho || '', followUp: c.followUp || '', afterId: c.afterId || '' }
    : { tagId: '', tagNew: '', action: '', dur: null, contId: '', imp: null, urg: null, notes: '', deadline: '', waitWho: '', followUp: '', afterId: '', ...preset };
  const custom = f.dur != null && !DUR_PRESETS.includes(f.dur);
  const seqOpts = c ? [...S().cards.values()].filter((x) => x.id !== c.id && x.col !== 'done' && x.afterId !== c.id).sort((a, b) => (a.tagId === c.tagId ? 0 : 1) - (b.tagId === c.tagId ? 0 : 1) || a.action.localeCompare(b.action, 'it')) : [];
  const status = c ? statusOf(c, S().cards) : '';
  const m = modal(isNew ? 'Nuova attività' : 'Attività', `<form class="stack" id="cardf" novalidate>
    <div class="f"><span style="font-size:13px;font-weight:600">Tag <span class="opt">· facoltativo</span></span><div id="tagbox"></div></div>
    <label class="f">Azione *<input type="text" id="act" value="${esc(f.action)}" maxlength="200" placeholder="Es. Pianificare value proposition" ${isNew ? 'autofocus' : ''}></label>
    <div class="f"><span>Durata *</span><div class="chips" id="durs">${durChips(f.dur)}</div>
      <div class="row" id="custom" ${custom ? '' : 'hidden'}><label class="f grow">Ore<input type="number" id="ch" min="0" max="24" value="${custom ? Math.floor(f.dur / 60) : ''}"></label><label class="f grow">Minuti<input type="number" id="cm" min="0" max="59" step="5" value="${custom ? f.dur % 60 : ''}"></label></div></div>
    <div class="f"><span>Contenitore *</span><div class="chips" id="conts">${contChips(f.contId)}</div></div>
    <div class="row" style="align-items:flex-start">
      <div class="f grow"><span>Importanza *</span><div class="seg" data-seg="imp"><button type="button" data-v="1" aria-pressed="${f.imp === true}">Alta</button><button type="button" data-v="0" aria-pressed="${f.imp === false}">Bassa</button></div></div>
      <div class="f grow"><span>Urgenza *</span><div class="seg" data-seg="urg"><button type="button" data-v="1" aria-pressed="${f.urg === true}">Alta</button><button type="button" data-v="0" aria-pressed="${f.urg === false}">Bassa</button></div></div>
    </div>
    ${isNew ? `<button type="button" class="btn" data-usetpl>${I.tpl.replace(/22/g, '16')} Applica un modello…</button>` : `
    <div class="hr"></div>
    <div class="f"><span>Dove si trova <span class="opt">· ${STATUS_LABEL[status]}</span></span><div class="chips">${COLS.map((k) => `<button type="button" class="choice" data-move="${k}" aria-pressed="${c.col === k}">${COL_LABEL[k]}</button>`).join('')}</div>
      ${status === 'seq' ? `<p class="small muted">È in sequenza: comparirà nel backlog quando chiudi «${esc((S().cards.get(c.afterId) || {}).action || '')}».</p>` : ''}</div>
    ${c.col === 'pen' ? `<div class="row"><label class="f grow">In attesa di<input type="text" id="who" value="${esc(f.waitWho)}"></label><label class="f grow">Sollecito il<input type="date" id="fu" value="${esc(f.followUp)}"></label></div>` : ''}
    <div class="f"><span>Agenda</span><div class="row">${c.sched ? `<span class="small"><b>${esc(schedLabel(c.sched))}</b></span><button type="button" class="btn sm" data-sched>Sposta</button>` : `<button type="button" class="btn sm" data-sched>${I.cal} Metti in agenda</button>`}</div></div>
    <div class="row"><label class="f grow">Scadenza <input type="date" id="dl" value="${esc(f.deadline)}"></label>
      <label class="f grow">Dopo di <span class="opt">(sequenza)</span><select id="after"><option value="">— nessuna —</option>${seqOpts.map((x) => `<option value="${x.id}" ${x.id === f.afterId ? 'selected' : ''}>${esc((tagName(x) ? tagName(x) + ' · ' : '') + x.action)}</option>`).join('')}</select></label></div>
    <label class="f">Note <span class="opt">· facoltative</span><textarea id="notes">${esc(f.notes)}</textarea></label>`}
    <p class="bad small" id="ferr" hidden></p>
    <div class="actions">${isNew ? '' : '<button type="button" class="btn danger" data-del style="margin-right:auto">Elimina</button>'}
      ${isNew ? '<button type="button" class="btn" data-totoday disabled>In Today</button>' : ''}
      <button class="btn primary" id="save" disabled>${isNew ? 'Aggiungi al backlog' : 'Salva'}</button></div>
  </form>`);
  const el = m.el;
  const valid = () => !!$('#act', el).value.trim() && f.dur != null && f.dur !== '' && (f.dur === 'half' || f.dur === 'day' || Number(f.dur) > 0) && !!f.contId && S().conts.has(f.contId) && f.imp != null && f.urg != null;
  const check = () => { const ok = valid(); $('#save', el).disabled = !ok; const t = $('[data-totoday]', el); if (t) t.disabled = !ok; };
  tagField($('#tagbox', el), f, check);
  $('#act', el).oninput = check;
  const readCustom = () => { const h = Number($('#ch', el).value) || 0, mm = Number($('#cm', el).value) || 0; f.dur = h * 60 + mm || null; check(); };
  $('#ch', el).oninput = readCustom; $('#cm', el).oninput = readCustom;
  el.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-dur]');
    if (d) {
      const v = d.dataset.dur;
      $$('[data-dur]', el).forEach((b) => b.setAttribute('aria-pressed', b === d));
      if (v === 'other') { $('#custom', el).hidden = false; readCustom(); $('#ch', el).focus(); }
      else { $('#custom', el).hidden = true; f.dur = v === 'half' || v === 'day' ? v : Number(v); }
      check();
    }
    const k = e.target.closest('[data-cont]');
    if (k) { f.contId = k.dataset.cont; $$('[data-cont]', el).forEach((b) => b.setAttribute('aria-pressed', b === k)); check(); }
    if (e.target.closest('[data-addcont]')) newContForm((nk) => { f.contId = nk.id; $('#conts', el).innerHTML = contChips(f.contId); check(); });
    const sb = e.target.closest('.seg button');
    if (sb) { const key = sb.parentElement.dataset.seg; f[key] = sb.dataset.v === '1'; $$('button', sb.parentElement).forEach((b) => b.setAttribute('aria-pressed', b === sb)); check(); }
    if (e.target.closest('[data-usetpl]')) { m.close(); openApplyTemplate(null, f.tagId ? S().tags.get(f.tagId) : f.tagNew ? { name: f.tagNew } : null); }
    if (e.target.closest('[data-totoday]')) { const id = await save('today'); if (id) m.close(); }
    const mv = e.target.closest('[data-move]');
    if (mv && c) {
      if (valid()) await save(null, true);
      m.close();
      if (mv.dataset.move !== c.col) await moveCard(c.id, mv.dataset.move);
    }
    if (e.target.closest('[data-sched]') && c) {
      if (valid()) await save(null, true);
      m.close();
      openSchedule(S().cards.get(c.id));
    }
    if (e.target.closest('[data-del]') && c) {
      if (!(await confirmBox('Eliminare l\'attività?', `«${esc(c.action)}» verrà eliminata${c.sched ? ' e tolta dall\'agenda' : ''}. Se ti serve solo toglierla dalla lavagna, spostala in Done.`, 'Elimina', true))) return;
      const x = { ...S().cards.get(c.id) };
      const ops = x.sched ? setSched(x, null) : [];
      for (const y of S().cards.values()) if (y.afterId === c.id) await putCard({ ...y, afterId: x.afterId || '' }, { quiet: true });
      m.close();
      await delCard(c.id);
      if (ops.length) await queueOps(ops);
      toast('Attività eliminata');
    }
  });
  async function save(toCol = null, quiet = false) {
    if (!valid()) { $('#ferr', el).hidden = false; $('#ferr', el).textContent = 'Completa i campi con l\'asterisco.'; return null; }
    let tagId = f.tagId;
    if (f.tagNew) {
      const ex = findTag(S().tags, f.tagNew);
      if (ex) tagId = ex.id; else { const t = { id: uid(), name: f.tagNew, created: Date.now() }; await putTag(t); tagId = t.id; }
      f.tagId = tagId; f.tagNew = '';
    }
    const now = Date.now();
    const base = c ? { ...S().cards.get(c.id) } : { id: uid(), col: 'backlog', order: now, created: now, movedAt: now };
    const before = { ...base };
    Object.assign(base, { tagId: tagId || '', action: $('#act', el).value.trim(), dur: f.dur, contId: f.contId, imp: f.imp, urg: f.urg });
    if (c) {
      base.notes = $('#notes', el).value.trim();
      base.deadline = $('#dl', el).value;
      base.afterId = $('#after', el).value;
      if ($('#who', el)) { base.waitWho = $('#who', el).value.trim(); base.followUp = $('#fu', el).value; }
    }
    let ops = [];
    if (c && base.sched && (durMin(before, app.cfg) !== durMin(base, app.cfg) || calTitle(before, S().tags) !== calTitle(base, S().tags))) {
      const start = new Date(base.sched.start);
      ops = setSched(base, { start, end: new Date(start.getTime() + Math.max(15, durMin(base, app.cfg)) * MIN) });
    }
    await putCard(base, { quiet });
    if (ops.length) await queueOps(ops);
    if (toCol && toCol !== base.col) await moveCard(base.id, toCol);
    if (isNew && !toCol) toast('Aggiunta al backlog');
    return base.id;
  }
  $('#cardf', el).onsubmit = async (e) => { e.preventDefault(); if (await save()) m.close(); };
  check();
}

// ---------------- Modelli ----------------
function renderTemplates(v) {
  const tpls = [...S().tpls.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  v.innerHTML = `<div class="page">
    <div class="row"><h1 class="grow">Modelli</h1><button class="btn" data-fromtag>Crea dalle card di un tag</button><button class="btn primary" data-newtpl>${I.plus} Nuovo modello</button></div>
    <p class="muted small">Un modello è una sequenza di attività che ripeti spesso. Quando lo applichi scegli il tag (per esempio il cliente) e l'app crea tutte le card collegate: solo la prima è subito disponibile, le altre arrivano quando chiudi la precedente.</p>
    ${tpls.length ? tpls.map((t) => `<section class="panel"><div class="tpl"><h2 class="grow">${esc(t.name)}</h2><span class="small muted">${t.steps.length} passi · ${fmtMin(t.steps.reduce((s, x) => s + durMin(x, app.cfg), 0))}</span>
        <button class="btn sm" data-edittpl="${t.id}">Modifica</button><button class="btn primary sm" data-applytpl="${t.id}">Applica</button></div>
        <ol class="steps">${t.steps.map((s) => `<li>${esc(s.action)} · ${esc(durLabel(s.dur))}${s.toPen ? ` · poi in The Pen, sollecito dopo ${s.penDays} gg` : ''}</li>`).join('')}</ol></section>`).join('')
      : '<div class="empty" style="padding:30px">Nessun modello. Creane uno, ad esempio «Proposta di collaborazione».</div>'}
  </div>`;
  v.onclick = (e) => {
    if (e.target.closest('[data-newtpl]')) openTemplateEditor(null);
    const ed = e.target.closest('[data-edittpl]'); if (ed) openTemplateEditor(S().tpls.get(ed.dataset.edittpl));
    const ap = e.target.closest('[data-applytpl]'); if (ap) openApplyTemplate(S().tpls.get(ap.dataset.applytpl));
    if (e.target.closest('[data-fromtag]')) openTemplateFromTag();
  };
}
function openTemplateEditor(tpl, draft = null) {
  const t = draft || (tpl ? JSON.parse(JSON.stringify(tpl)) : { id: uid(), name: '', steps: [] });
  const isNew = !tpl;
  const m = modal(isNew ? 'Nuovo modello' : 'Modifica modello', `<div class="stack"><label class="f">Nome del modello<input type="text" id="tn" value="${esc(t.name)}" placeholder="Es. Proposta di collaborazione" autofocus></label>
    <div id="steps" class="stack" style="gap:10px"></div><button type="button" class="btn" data-addstep>${I.plus} Aggiungi un passo</button>
    <div class="actions">${isNew ? '' : '<button class="btn danger" data-deltpl style="margin-right:auto">Elimina</button>'}<button class="btn" data-close>Annulla</button><button class="btn primary" data-savetpl>Salva</button></div></div>`, { wide: true });
  const el = m.el;
  const durOpts = (d) => [...DUR_PRESETS].map((p) => `<option value="${p}" ${p === d ? 'selected' : ''}>${durLabel(p)}</option>`).join('') + (d != null && !DUR_PRESETS.includes(d) ? `<option value="${d}" selected>${durLabel(d)}</option>` : '');
  const draw = () => {
    $('#steps', el).innerHTML = t.steps.map((s, i) => `<div class="panel" data-i="${i}" style="padding:10px;gap:8px">
      <div class="row"><b class="small muted">${i + 1}.</b><input type="text" class="grow" data-k="action" value="${esc(s.action)}" placeholder="Azione" style="flex:1">
        <button class="icon-btn" data-up aria-label="Su" ${i ? '' : 'disabled'}>↑</button><button class="icon-btn" data-dn aria-label="Giù" ${i < t.steps.length - 1 ? '' : 'disabled'}>↓</button><button class="icon-btn" data-rm aria-label="Togli">✕</button></div>
      <div class="row"><select data-k="dur" style="width:auto">${durOpts(s.dur)}</select>
        <select data-k="contId" style="width:auto">${conts().map((k) => `<option value="${k.id}" ${k.id === s.contId ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select>
        <label class="row small"><input type="checkbox" data-k="imp" ${s.imp ? 'checked' : ''}> Importante</label>
        <label class="row small"><input type="checkbox" data-k="urg" ${s.urg ? 'checked' : ''}> Urgente</label>
        <label class="row small"><input type="checkbox" data-k="toPen" ${s.toPen ? 'checked' : ''}> poi in The Pen, sollecito dopo</label>
        <input type="number" data-k="penDays" value="${s.penDays || 7}" min="1" max="90" style="width:70px" aria-label="Giorni"> <span class="small">gg</span></div></div>`).join('') || '<p class="small muted">Aggiungi i passi nell\'ordine in cui li fai.</p>';
  };
  draw();
  const read = () => {
    t.name = $('#tn', el).value.trim();
    $$('[data-i]', el).forEach((row) => {
      const s = t.steps[Number(row.dataset.i)];
      $$('[data-k]', row).forEach((inp) => {
        const k = inp.dataset.k;
        if (inp.type === 'checkbox') s[k] = inp.checked;
        else if (k === 'dur') s.dur = inp.value === 'half' || inp.value === 'day' ? inp.value : Number(inp.value);
        else if (k === 'penDays') s.penDays = Number(inp.value) || 7;
        else s[k] = inp.value;
      });
    });
  };
  el.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-i]');
    const i = row ? Number(row.dataset.i) : -1;
    if (e.target.closest('[data-addstep]')) { read(); const last = t.steps[t.steps.length - 1]; t.steps.push({ action: '', dur: 60, contId: last ? last.contId : (conts().find((k) => k.name === 'Lavoro') || conts()[0] || {}).id, imp: last ? last.imp : true, urg: false, toPen: false, penDays: app.cfg.penDays }); draw(); const ins = $$('[data-k=action]', el); ins[ins.length - 1].focus(); }
    if (e.target.closest('[data-rm]')) { read(); t.steps.splice(i, 1); draw(); }
    if (e.target.closest('[data-up]')) { read(); [t.steps[i - 1], t.steps[i]] = [t.steps[i], t.steps[i - 1]]; draw(); }
    if (e.target.closest('[data-dn]')) { read(); [t.steps[i + 1], t.steps[i]] = [t.steps[i], t.steps[i + 1]]; draw(); }
    if (e.target.closest('[data-savetpl]')) {
      read();
      t.steps = t.steps.filter((s) => s.action.trim());
      if (!t.name) { toast('Dai un nome al modello', 'err'); return; }
      if (!t.steps.length) { toast('Aggiungi almeno un passo', 'err'); return; }
      await putTpl(t); m.close(); toast('Modello salvato');
    }
    if (e.target.closest('[data-deltpl]')) { if (await confirmBox('Eliminare il modello?', 'Le card già create con questo modello restano.', 'Elimina', true)) { await delTpl(t.id); m.close(); } }
  });
}
function openTemplateFromTag() {
  const tags = [...S().tags.values()].filter((t) => [...S().cards.values()].some((c) => c.tagId === t.id)).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  if (!tags.length) { toast('Nessun tag con attività'); return; }
  const m = modal('Crea un modello da un tag', `<div class="stack"><p class="small muted">Scegli il tag: i passi del modello saranno le sue attività, nell'ordine in cui le hai create. Potrai modificarli prima di salvare.</p>
    <div class="chips">${tags.map((t) => `<button class="choice" data-t="${t.id}">${esc(t.name)}</button>`).join('')}</div></div>`);
  m.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    const t = S().tags.get(b.dataset.t);
    const list = [...S().cards.values()].filter((c) => c.tagId === t.id);
    m.close();
    const draft = templateFromCards('', list);
    openTemplateEditor(null, draft);
  });
}
function openApplyTemplate(tpl, tagPreset = null) {
  const tpls = [...S().tpls.values()];
  if (!tpls.length) { toast('Non hai ancora modelli: creali dalla sezione Modelli'); app.view = 'tpl'; render(); return; }
  let sel = tpl || (tpls.length === 1 ? tpls[0] : null);
  const f = { tagId: tagPreset && tagPreset.id ? tagPreset.id : '', tagNew: tagPreset && !tagPreset.id ? tagPreset.name : '' };
  const m = modal('Applica un modello', `<div class="stack">
    <div class="f"><span>Modello</span><div class="chips" id="tp">${tpls.map((t) => `<button class="choice" data-tp="${t.id}" aria-pressed="${sel && sel.id === t.id}">${esc(t.name)}</button>`).join('')}</div></div>
    <div class="f"><span>Tag <span class="opt">· per esempio il cliente</span></span><div id="tagbox"></div></div>
    <div id="prev" class="small muted"></div>
    <div class="actions"><button class="btn" data-close>Annulla</button><button class="btn primary" data-go>Crea le attività</button></div></div>`);
  const prev = () => { $('#prev', m.el).innerHTML = sel ? `Verranno create ${sel.steps.length} attività: ${sel.steps.map((s) => esc(s.action)).join(' → ')}.` : ''; };
  tagField($('#tagbox', m.el), f, () => {});
  prev();
  m.el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-tp]');
    if (b) { sel = S().tpls.get(b.dataset.tp); $$('[data-tp]', m.el).forEach((x) => x.setAttribute('aria-pressed', x === b)); prev(); }
    if (e.target.closest('[data-go]')) {
      if (!sel) { toast('Scegli un modello', 'err'); return; }
      let tagId = f.tagId;
      if (f.tagNew) { const ex = findTag(S().tags, f.tagNew); if (ex) tagId = ex.id; else { const t = { id: uid(), name: f.tagNew, created: Date.now() }; await putTag(t); tagId = t.id; } }
      const fallback = conts()[0];
      for (const c of applyTemplate(sel, tagId)) { if (!S().conts.has(c.contId) && fallback) c.contId = fallback.id; await putCard(c, { quiet: true }); }
      m.close(); changed();
      toast(`Create ${sel.steps.length} attività dal modello «${sel.name}»`);
    }
  });
}

// ---------------- Impostazioni ----------------
function renderSettings(v) {
  const cfg = app.cfg;
  const tags = [...S().tags.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const usage = (id, key) => [...S().cards.values()].filter((c) => c[key] === id).length;
  const sc = app.sync.cfg;
  v.innerHTML = `<div class="page">
    <h1>Impostazioni</h1>
    <section class="panel"><h2>Contenitori</h2>
      ${conts().map((k) => `<div class="set-row"><span class="dot" style="--c:${colorHex(k.color)};width:14px;height:14px"></span><b class="grow">${esc(k.name)}</b><span class="small muted">${usage(k.id, 'contId')} card</span>
        <button class="btn sm" data-editcont="${k.id}">Modifica</button></div>`).join('')}
      <div><button class="btn sm" data-newcont>${I.plus} Nuovo contenitore</button></div></section>
    <section class="panel"><h2>Tag</h2>
      ${tags.length ? tags.map((t) => `<div class="set-row"><b class="grow">${esc(t.name)}</b><span class="small muted">${usage(t.id, 'tagId')} card</span><button class="btn sm" data-edittag="${t.id}">Rinomina o unisci</button></div>`).join('') : '<p class="small muted">I tag nascono quando li scrivi in una nuova attività.</p>'}</section>
    <section class="panel"><h2>Tempo</h2>
      <p class="small muted">La finestra di ogni giorno è il tempo in cui lavori alle attività. Today calcola il tempo libero togliendo gli impegni in agenda e un margine per gli imprevisti.</p>
      <div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => { const w = cfg.window[d]; return `<span>${GIORNI[d].replace(/^./, (x) => x.toUpperCase())}</span>
        <input type="time" data-wd="${d}" data-k="0" value="${w ? w[0] : ''}" ${w ? '' : 'disabled'} aria-label="Inizio ${GIORNI[d]}"><input type="time" data-wd="${d}" data-k="1" value="${w ? w[1] : ''}" ${w ? '' : 'disabled'} aria-label="Fine ${GIORNI[d]}">
        <label class="row small off"><input type="checkbox" data-off="${d}" ${w ? '' : 'checked'}> libero</label>`; }).join('')}</div>
      <div class="row"><label class="f grow">Margine imprevisti (%)<input type="number" id="margin" min="0" max="80" value="${cfg.margin}"></label>
        <label class="f grow">Limite di Ready<input type="number" id="wip" min="1" max="50" value="${cfg.wipReady}"></label></div>
      <div class="row"><label class="f grow">Mezza giornata (ore)<input type="number" id="half" min="1" max="12" step="0.5" value="${cfg.halfDay}"></label>
        <label class="f grow">Giornata (ore)<input type="number" id="full" min="1" max="16" step="0.5" value="${cfg.fullDay}"></label>
        <label class="f grow">Sollecito proposto (giorni)<input type="number" id="pend" min="1" max="90" value="${cfg.penDays}"></label></div></section>
    <section class="panel"><h2>Agenda (Comando Rapido)</h2>
      <p class="small muted">Il Comando Rapido «${esc(cfg.shortcut)}» legge da Calendario gli orari occupati di oggi e dei prossimi 14 giorni, e scrive nel calendario «${esc(cfg.calendar)}» le attività che metti in agenda. <a href="${GUIDE}" target="_blank" rel="noopener">Come crearlo, passo passo</a>.</p>
      <div class="row"><label class="f grow">Nome del Comando Rapido<input type="text" id="scname" value="${esc(cfg.shortcut)}"></label><label class="f grow">Calendario delle attività<input type="text" id="calname" value="${esc(cfg.calendar)}"></label></div>
      <label class="row small"><input type="checkbox" id="autorun" ${cfg.autoRun ? 'checked' : ''}> Apri il Comando Rapido da solo dopo ogni modifica all'agenda</label>
      <div class="row">${cfg.linked ? `<span class="small ok">Collegato</span>${app.link && app.link.last_push ? `<span class="small muted">· ultima lettura ${fshort(new Date(app.link.last_push))} ${hhmm(new Date(app.link.last_push))}</span>` : '<span class="small muted">· non ancora letto</span>'}` : '<span class="small muted">Non collegato</span>'}
        <span class="grow"></span><button class="btn sm" data-token ${app.sync.loggedIn ? '' : 'disabled'}>${cfg.linked ? 'Rigenera il codice' : 'Genera il codice per il Comando Rapido'}</button>${cfg.linked ? `<button class="btn sm" data-act="runsc">${I.sync} Esegui ora</button>` : ''}</div>
      ${app.sync.loggedIn ? '' : '<p class="small warn">Prima collega il database qui sotto: il Comando Rapido passa da lì.</p>'}
      ${pendingCount() ? `<div class="row"><span class="small muted">${pendingCount() === 1 ? '1 modifica in attesa di essere scritta' : pendingCount() + ' modifiche in attesa di essere scritte'} in Calendario.</span><button class="btn ghost sm" data-clearops>Annulla le modifiche in attesa</button></div>` : ''}</section>
    <section class="panel"><h2>Database e sincronizzazione</h2>
      ${app.sync.loggedIn ? `<p class="small">Collegato come <b>${esc(sc.session.email || '')}</b> a ${esc((sc.url || '').replace(/^https:\/\//, ''))}. ${sc.lastSync ? 'Ultima sincronizzazione: ' + fshort(new Date(sc.lastSync)) + ' ' + hhmm(new Date(sc.lastSync)) : ''}</p>
        <p class="small ${app.syncStatus.state === 'err' ? 'bad' : 'muted'}">${esc(app.syncStatus.msg || '')}</p>
        <div class="row"><button class="btn sm" data-act="refresh">${I.sync} Sincronizza ora</button><button class="btn sm danger" data-logout>Esci dal database</button></div>`
      : `<p class="small muted">Serve per avere le stesse card su iPhone e Mac e per collegare l'agenda. Puoi usare lo stesso progetto Supabase del Bilancio, dopo averci eseguito lo script <code>supabase.sql</code> del Kanban.</p>
        <form id="dbf" class="stack">${syncFields('db')}<p class="bad small" id="dberr" hidden></p><div><button class="btn primary">Accedi e sincronizza</button></div></form>`}</section>
    <section class="panel"><h2>Aspetto</h2><label class="f">Colori<select id="theme">${THEMES.map(([k, l]) => `<option value="${k}" ${themeMode() === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
    <section class="panel"><h2>Backup</h2>
      <p class="small muted">Il backup è cifrato con la password dell'archivio: salvalo su iCloud Drive. ${localStorage.getItem(LS_BACKUP) ? 'Ultimo: ' + fshort(new Date(Number(localStorage.getItem(LS_BACKUP)))) + '.' : ''}</p>
      <div class="row"><button class="btn sm" data-backup>Salva backup cifrato</button><label class="btn sm">Ripristina<input type="file" id="restore" accept="application/json,.json" hidden></label><button class="btn sm" data-export>Esporta dati leggibili (JSON)</button></div></section>
    <p class="small muted" style="text-align:center">Personal Kanban ${VERSION} · <a href="${GUIDE}" target="_blank" rel="noopener">Guida</a></p>
  </div>`;
  v.onclick = async (e) => {
    const a = e.target.closest('[data-act]'); if (a) { handleAct(a); return; }
    if (e.target.closest('[data-newcont]')) newContForm();
    const ec = e.target.closest('[data-editcont]'); if (ec) editCont(S().conts.get(ec.dataset.editcont));
    const et = e.target.closest('[data-edittag]'); if (et) editTag(S().tags.get(et.dataset.edittag));
    if (e.target.closest('[data-token]')) makeToken();
    if (e.target.closest('[data-clearops]')) { if (await confirmBox('Annullare le modifiche in attesa?', 'Gli eventi non ancora scritti in Calendario non verranno scritti. Le card restano come sono.', 'Annulla le modifiche', true)) { savePending([]); try { await app.sync.deletePendingOps(); } catch {} await refreshAgenda(); render(); } }
    if (e.target.closest('[data-logout]')) { if (await confirmBox('Uscire dal database?', 'Le card restano su questo dispositivo ma smettono di sincronizzarsi.', 'Esci')) { app.sync.signOut(); render(); renderStatus(); } }
    if (e.target.closest('[data-backup]')) { const b = await app.store.exportBackup(); download(`kanban-backup-${ymd(new Date())}.json`, JSON.stringify(b)); localStorage.setItem(LS_BACKUP, String(Date.now())); }
    if (e.target.closest('[data-export]')) {
      const s = S();
      const out = { app: 'personal-kanban', exported: new Date().toISOString(), contenitori: [...s.conts.values()], tag: [...s.tags.values()], card: [...s.cards.values()], modelli: [...s.tpls.values()], impostazioni: s.cfg };
      download(`kanban-dati-${ymd(new Date())}.json`, JSON.stringify(out, null, 2));
    }
  };
  v.onchange = async (e) => {
    const t = e.target;
    if (t.dataset.wd != null) { const w = { ...cfg.window }; const cur = w[t.dataset.wd] || ['09:00', '18:00']; cur[Number(t.dataset.k)] = t.value; w[t.dataset.wd] = [...cur]; await putCfg({ window: w }); }
    if (t.dataset.off != null) { const w = { ...cfg.window }; w[t.dataset.off] = t.checked ? null : ['09:00', '18:00']; await putCfg({ window: w }); }
    const num = (id, k, min, max) => { if (t.id === id) { const n = Number(t.value); if (n >= min && n <= max) putCfg({ [k]: n }); } };
    num('margin', 'margin', 0, 80); num('wip', 'wipReady', 1, 50); num('half', 'halfDay', 1, 12); num('full', 'fullDay', 1, 16); num('pend', 'penDays', 1, 90);
    if (t.id === 'scname' && t.value.trim()) await putCfg({ shortcut: t.value.trim() });
    if (t.id === 'calname' && t.value.trim()) await putCfg({ calendar: t.value.trim() });
    if (t.id === 'autorun') await putCfg({ autoRun: t.checked });
    if (t.id === 'theme') { localStorage.setItem(LS_THEME, t.value); applyTheme(); }
    if (t.id === 'restore' && t.files[0]) {
      try {
        const data = JSON.parse(await t.files[0].text());
        const n = await app.store.importBackup(data, null);
        app.state = await app.store.loadState(); app.cfg = cfgOf(S().cfg);
        toast(`Ripristinati ${n} elementi`); changed();
      } catch (ex) { toast(ex.message, 'err'); }
    }
  };
  const dbf = $('#dbf', v);
  if (dbf) dbf.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#dberr', v); err.hidden = true;
    try {
      app.sync.setServer($('#dburl', v).value.trim(), $('#dbkey', v).value.trim());
      await app.sync.signIn($('#dbem', v).value.trim(), $('#dbpw', v).value);
      await runSync();
      toast('Database collegato');
      render();
    } catch (ex) { err.hidden = false; err.textContent = ex.message; }
  };
}
function editCont(k) {
  let color = k.color;
  const free = [PALETTE.find((p) => p.id === k.color), ...freeColors(S().conts, k.id).filter((p) => p.id !== k.color)].filter(Boolean);
  const others = conts().filter((x) => x.id !== k.id);
  const n = [...S().cards.values()].filter((c) => c.contId === k.id).length;
  const m = modal('Contenitore', `<form class="stack" id="cf"><label class="f">Nome<input type="text" id="cn" value="${esc(k.name)}" required maxlength="30"></label>
    <div class="f"><span>Colore <span class="opt">· quelli già usati da altri contenitori non sono disponibili</span></span><div class="swatches">${free.map((p) => `<button type="button" class="sw" style="--c:${p.hex}" data-sw="${p.id}" aria-label="${p.name}" aria-pressed="${p.id === color}"></button>`).join('')}</div></div>
    ${others.length ? `<div class="hr"></div><div class="f"><span>Eliminare il contenitore</span>${n ? `<div class="row"><span class="small">Sposta le sue ${n} card in</span><select id="mvto" style="width:auto">${others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>` : ''}<div><button type="button" class="btn sm danger" data-delc>Elimina «${esc(k.name)}»</button></div></div>` : ''}
    <div class="actions"><button type="button" class="btn" data-close>Annulla</button><button class="btn primary">Salva</button></div></form>`);
  m.el.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-sw]'); if (s) { color = s.dataset.sw; $$('[data-sw]', m.el).forEach((b) => b.setAttribute('aria-pressed', b === s)); }
    if (e.target.closest('[data-delc]')) {
      const to = $('#mvto', m.el) ? $('#mvto', m.el).value : null;
      if (!(await confirmBox('Eliminare il contenitore?', n ? `Le ${n} card passano in «${esc(S().conts.get(to).name)}».` : 'Non ha card.', 'Elimina', true))) return;
      for (const c of [...S().cards.values()]) if (c.contId === k.id) await putCard({ ...c, contId: to }, { quiet: true });
      for (const t of [...S().tpls.values()]) if (t.steps.some((x) => x.contId === k.id)) await putTpl({ ...t, steps: t.steps.map((x) => (x.contId === k.id ? { ...x, contId: to || x.contId } : x)) });
      await delCont(k.id); m.close();
    }
  });
  $('#cf', m.el).onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#cn', m.el).value.trim();
    if (!name) return;
    if (others.some((x) => norm(x.name) === norm(name))) { toast('Esiste già un contenitore con questo nome', 'err'); return; }
    await putCont({ ...k, name, color }); m.close();
  };
}
function editTag(t) {
  const others = [...S().tags.values()].filter((x) => x.id !== t.id).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const n = [...S().cards.values()].filter((c) => c.tagId === t.id).length;
  const m = modal('Tag', `<form class="stack" id="tf"><label class="f">Nome<input type="text" id="tn" value="${esc(t.name)}" required></label>
    <div class="actions"><button class="btn primary">Rinomina</button></div></form>
    ${others.length ? `<div class="hr"></div><div class="stack" style="margin-top:12px"><div class="f"><span>Unisci a un altro tag <span class="opt">· le ${n} card passano all'altro e questo sparisce</span></span>
      <div class="row"><select id="into" style="width:auto">${others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><button class="btn sm" data-merge>Unisci</button></div></div></div>` : ''}
    <div class="hr" style="margin-top:14px"></div><div style="margin-top:12px"><button class="btn sm danger" data-delt>Elimina il tag</button> <span class="small muted">le card restano, senza tag</span></div>`);
  $('#tf', m.el).onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#tn', m.el).value.trim();
    const ex = findTag(S().tags, name);
    if (ex && ex.id !== t.id) { toast(`Esiste già «${ex.name}»: usa «Unisci»`, 'err'); return; }
    await putTag({ ...t, name }); m.close();
  };
  m.el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-merge]')) {
      const into = $('#into', m.el).value;
      for (const c of [...S().cards.values()]) if (c.tagId === t.id) await putCard({ ...c, tagId: into }, { quiet: true });
      await delTag(t.id); m.close(); toast('Tag uniti');
    }
    if (e.target.closest('[data-delt]')) {
      for (const c of [...S().cards.values()]) if (c.tagId === t.id) await putCard({ ...c, tagId: '' }, { quiet: true });
      await delTag(t.id); m.close();
    }
  });
}
async function makeToken() {
  if (app.cfg.linked && !(await confirmBox('Rigenerare il codice?', 'Il codice attuale smetterà di funzionare: dovrai incollare quello nuovo nel Comando Rapido.', 'Rigenera'))) return;
  try {
    const raw = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await app.sync.setToken(hash, Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome');
    await putCfg({ linked: true });
    const sc = app.sync.cfg;
    modal('Dati per il Comando Rapido', `<div class="stack"><p class="small">Copia questi tre valori nelle prime azioni del Comando Rapido «${esc(app.cfg.shortcut)}», come spiega la guida. Il codice viene mostrato <b>solo ora</b>: se lo perdi, rigeneralo.</p>
      <label class="f">Codice segreto<div class="code">${raw}</div></label>
      <label class="f">Indirizzo<div class="code">${esc(sc.url)}/rest/v1/rpc/</div></label>
      <label class="f">Chiave pubblica<div class="code">${esc(sc.key)}</div></label>
      <div class="actions"><button class="btn" data-copy>Copia tutto</button><a class="btn" href="${GUIDE}" target="_blank" rel="noopener">Apri la guida</a><button class="btn primary" data-close>Fatto</button></div></div>`).el.addEventListener('click', (e) => {
      if (e.target.closest('[data-copy]')) navigator.clipboard.writeText(`Codice: ${raw}\nIndirizzo: ${sc.url}/rest/v1/rpc/\nChiave: ${sc.key}`).then(() => toast('Copiato'));
    });
  } catch (ex) { toast(ex.message, 'err'); }
}

// ---------------- Trascinamento (Mac) ----------------
function setupDnD() {
  let dragId = null;
  document.addEventListener('dragstart', (e) => {
    const c = e.target.closest && e.target.closest('[data-card]');
    if (!c) return;
    dragId = c.dataset.card;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragId);
    setTimeout(() => c.classList.add('dragging'), 0);
  });
  document.addEventListener('dragend', () => { dragId = null; $$('.dragging, .over').forEach((x) => x.classList.remove('dragging', 'over')); });
  document.addEventListener('dragover', (e) => {
    if (!dragId) return;
    const z = e.target.closest('[data-drop], [data-dropq]');
    if (!z) return;
    e.preventDefault();
    $$('.over').forEach((x) => { if (x !== z) x.classList.remove('over'); });
    z.classList.add('over');
  });
  document.addEventListener('drop', async (e) => {
    if (!dragId) return;
    const z = e.target.closest('[data-drop], [data-dropq]');
    if (!z) return;
    e.preventDefault();
    const id = dragId; dragId = null;
    $$('.over').forEach((x) => x.classList.remove('over'));
    const card = S().cards.get(id);
    if (z.dataset.dropq) {
      const q = QUADS.find((x) => x.id === z.dataset.dropq);
      await putCard({ ...card, imp: q.imp, urg: q.urg });
      return;
    }
    const [col, qid] = z.dataset.drop.split(':');
    const q = qid ? QUADS.find((x) => x.id === qid) : null;
    // Posizione: prima della card su cui lo lasci.
    const els = $$('[data-card]', z).filter((x) => x.dataset.card !== id);
    const target = els.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    let order;
    if (target) {
      const i = els.indexOf(target);
      const t = S().cards.get(target.dataset.card), p = i > 0 ? S().cards.get(els[i - 1].dataset.card) : null;
      order = p ? (p.order + t.order) / 2 : t.order - 1;
    } else {
      const last = els.length ? S().cards.get(els[els.length - 1].dataset.card) : null;
      order = last ? Math.max(last.order + 1, Date.now()) : Date.now();
    }
    const opts = { order };
    if (q) { opts.imp = q.imp; opts.urg = q.urg; }
    await moveCard(id, col, opts);
  });
}

// ---------------- Sincronizzazione ----------------
let syncTimer = null, syncing = false, syncAgain = false;
function scheduleSync(delay = 1500) { clearTimeout(syncTimer); syncTimer = setTimeout(runSync, delay); }
async function runSync() {
  if (!app.store || !app.store.key) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  try {
    if (app.sync.loggedIn) {
      app.syncStatus = { state: 'busy', msg: 'Sincronizzo…' }; renderStatus();
      const r = await app.sync.run(app.store);
      if (r.pulled) { app.state = await app.store.loadState(); app.cfg = cfgOf(S().cfg); await seedDefaults(); await runHousekeeping(); }
      await flushOps();
      await refreshAgenda();
      app.syncStatus = { state: 'ok', msg: `Sincronizzato alle ${hhmm(new Date())}` };
      if (!$('.modal-wrap')) render();
    }
  } catch (e) {
    app.syncStatus = { state: 'err', msg: e.message };
  } finally {
    syncing = false; renderStatus();
    if (syncAgain) { syncAgain = false; scheduleSync(500); }
  }
}
function renderStatus() {
  const d = $('#syncdot');
  if (!d) return;
  const s = app.sync.loggedIn ? app.syncStatus.state : 'off';
  d.className = 'syncdot ' + (s === 'ok' ? 'ok' : s === 'busy' ? 'busy' : s === 'err' ? 'err' : '');
  d.title = app.sync.loggedIn ? app.syncStatus.msg || 'Database collegato' : 'Solo su questo dispositivo';
}

boot().catch((e) => { $('#root').innerHTML = `<div class="gate"><h1>Qualcosa non va</h1><p>${esc(e.message)}</p></div>`; });
