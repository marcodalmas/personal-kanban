// model.js — Regole del Personal Kanban: contenitori, card, quadranti, sequenze, tempo del giorno, agenda.
// Nessuna dipendenza dall'interfaccia: tutte funzioni pure, testabili.

export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const hm = (s) => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const atMin = (day, min) => { const d = startOfDay(day); d.setMinutes(min); return d; };
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const MIN = 60000;

// ---------------- Colori dei contenitori ----------------
// Ogni contenitore ha un colore diverso: la tavolozza propone solo quelli liberi.
export const PALETTE = [
  { id: 'verde', name: 'Verde', hex: '#2FA84F' },
  { id: 'azzurro', name: 'Azzurro', hex: '#2E9BDA' },
  { id: 'giallo', name: 'Giallo', hex: '#E0B100' },
  { id: 'arancione', name: 'Arancione', hex: '#F08A24' },
  { id: 'rosso', name: 'Rosso', hex: '#E5484D' },
  { id: 'viola', name: 'Viola', hex: '#8E5CD9' },
  { id: 'rosa', name: 'Rosa', hex: '#E05FA6' },
  { id: 'turchese', name: 'Turchese', hex: '#14A3A3' },
  { id: 'blu', name: 'Blu', hex: '#3E63DD' },
  { id: 'lime', name: 'Lime', hex: '#86B300' },
  { id: 'marrone', name: 'Marrone', hex: '#A0703F' },
  { id: 'corallo', name: 'Corallo', hex: '#FF7A59' },
  { id: 'indaco', name: 'Indaco', hex: '#5B5BD6' },
  { id: 'grigio', name: 'Grigio', hex: '#7C7C86' },
];
export const colorHex = (id) => (PALETTE.find((p) => p.id === id) || PALETTE[PALETTE.length - 1]).hex;
export const DEFAULT_CONTS = [['Personale', 'verde'], ['Famiglia', 'azzurro'], ['Amici', 'giallo'], ['Lavoro', 'arancione']];
export function freeColors(conts, exceptId = null) {
  const used = new Set([...conts.values()].filter((c) => c.id !== exceptId).map((c) => c.color));
  return PALETTE.filter((p) => !used.has(p.id));
}

// ---------------- Colonne, quadranti, durate ----------------
export const COLS = ['backlog', 'ready', 'today', 'pen', 'done'];
export const COL_LABEL = { backlog: 'Backlog', ready: 'Ready', today: 'Today', pen: 'The Pen', done: 'Done' };
export const QUADS = [
  { id: 'q1', imp: false, urg: false, title: 'Né importante né urgente', short: 'Quando puoi', hint: 'Quando puoi' },
  { id: 'q2', imp: false, urg: true, title: 'Urgente, non importante', short: 'Sbriga in fretta', hint: 'Sbriga in fretta' },
  { id: 'q3', imp: true, urg: false, title: 'Importante, non urgente', short: 'Pianifica', hint: 'Pianifica' },
  { id: 'q4', imp: true, urg: true, title: 'Importante e urgente', short: 'Fai subito', hint: 'Fai subito' },
];
export const quadOf = (c) => QUADS.find((q) => q.imp === !!c.imp && q.urg === !!c.urg);
// Ordine di priorità per pianificare: prima importante e urgente, poi importante, poi urgente.
export const prioRank = (c) => (c.imp && c.urg ? 0 : c.imp ? 1 : c.urg ? 2 : 3);

export const DUR_PRESETS = [15, 30, 45, 60, 90, 120, 'half', 'day'];
export function durMin(c, cfg) {
  const d = c && c.dur;
  if (d === 'half') return Math.round((cfg.halfDay || 4) * 60);
  if (d === 'day') return Math.round((cfg.fullDay || 8) * 60);
  return Math.max(0, Number(d) || 0);
}
// Durata di una card come l'hai scelta: 15′ … 120′, ½ giornata, Giornata, o ore e minuti.
export function durLabel(d) {
  if (d === 'half') return '½ giornata';
  if (d === 'day') return 'Giornata';
  const m = Number(d) || 0;
  return m <= 120 && m % 15 === 0 ? `${m}′` : fmtMin(m);
}
// Totali: 45′, 1h, 1h30, 22h.
export function fmtMin(m) {
  m = Math.round(m || 0);
  if (m < 60) return `${m}′`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h${pad(r)}` : `${h}h`;
}

export const DEFAULT_CFG = {
  // Finestra di lavoro per giorno della settimana (0 = domenica). null = giorno senza finestra.
  window: { 0: ['10:00', '18:00'], 1: ['09:00', '19:00'], 2: ['09:00', '19:00'], 3: ['09:00', '19:00'], 4: ['09:00', '19:00'], 5: ['09:00', '19:00'], 6: ['10:00', '18:00'] },
  margin: 20,          // % di tempo libero tenuto da parte per gli imprevisti
  wipReady: 6,         // limite di card in Ready
  halfDay: 4, fullDay: 8,
  penDays: 7,          // sollecito proposto quando una card entra in The Pen
  shortcut: 'Kanban Sync',
  calendar: 'Kanban',
  autoRun: true,       // apre il Comando Rapido dopo ogni modifica all'agenda
};
export const cfgOf = (cfg) => ({ ...DEFAULT_CFG, ...(cfg || {}), window: { ...DEFAULT_CFG.window, ...((cfg && cfg.window) || {}) } });

// ---------------- Tag ----------------
export const norm = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = v[0]; v[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = v[j];
      v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return v[b.length];
}
export function findTag(tags, name) {
  const n = norm(name);
  return [...tags.values()].find((t) => norm(t.name) === n) || null;
}
// Suggerimenti mentre scrivi: prima quelli che iniziano con il testo, poi quelli che lo contengono.
export function suggestTags(tags, q, limit = 6) {
  const n = norm(q);
  const all = [...tags.values()].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  if (!n) return all.slice(0, limit);
  const starts = all.filter((t) => norm(t.name).startsWith(n));
  const has = all.filter((t) => !norm(t.name).startsWith(n) && norm(t.name).includes(n));
  return [...starts, ...has].slice(0, limit);
}
// Tag esistente con un nome quasi uguale (errore di battitura): «Bonduele» → Bonduelle.
export function similarTag(tags, name) {
  const n = norm(name);
  if (n.length < 3 || findTag(tags, name)) return null;
  let best = null, bd = 9;
  for (const t of tags.values()) {
    const d = lev(n, norm(t.name));
    if (d < bd) { bd = d; best = t; }
  }
  return bd <= (n.length >= 6 ? 2 : 1) ? best : null;
}

// ---------------- Sequenze ----------------
export function isBlocked(c, cards) {
  if (!c.afterId) return false;
  const p = cards.get(c.afterId);
  return !!(p && p.col !== 'done');
}
// Quante card aspettano dopo questa nella sua sequenza.
export function queueAfter(c, cards) {
  let n = 0, cur = c.id;
  const byAfter = new Map();
  for (const x of cards.values()) if (x.afterId && x.col !== 'done') byAfter.set(x.afterId, x);
  const seen = new Set();
  while (byAfter.has(cur) && !seen.has(cur)) { seen.add(cur); cur = byAfter.get(cur).id; n++; }
  return n;
}
export function seqPos(c, cards) {
  let pos = 1, cur = c, seen = new Set();
  while (cur && cur.afterId && cards.get(cur.afterId) && !seen.has(cur.id)) { seen.add(cur.id); cur = cards.get(cur.afterId); pos++; }
  return pos;
}

// ---------------- Manutenzione automatica ----------------
// 1) una card di sequenza marcata «va in The Pen» entra nel recinto appena si sblocca;
// 2) le card in The Pen con sollecito scaduto tornano in Today.
// Restituisce le card modificate (copie), da salvare.
export function housekeeping(cards, cfg, now = new Date()) {
  const today = ymd(now);
  const out = [];
  for (const c of cards.values()) {
    if (c.col === 'backlog' && c.penDays != null && !c.penApplied && !isBlocked(c, cards)) {
      out.push({ ...c, col: 'pen', penApplied: true, followUp: ymd(addDays(now, Number(c.penDays) || 0)), waitSince: today, movedAt: now.getTime(), order: now.getTime() });
    } else if (c.col === 'pen' && c.followUp && c.followUp <= today) {
      out.push({ ...c, col: 'today', followDue: true, movedAt: now.getTime(), order: now.getTime() });
    }
  }
  return out;
}

export const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);

// ---------------- Filtri ----------------
export function matches(c, f, tags) {
  if (f.conts && f.conts.length && !f.conts.includes(c.contId)) return false;
  if (f.tags && f.tags.length && !f.tags.includes(c.tagId || '')) return false;
  if (f.q) {
    const n = norm(f.q);
    const t = c.tagId && tags.get(c.tagId) ? tags.get(c.tagId).name : '';
    if (!norm(c.action).includes(n) && !norm(t).includes(n) && !norm(c.notes).includes(n) && !norm(c.waitWho).includes(n)) return false;
  }
  return true;
}

// ---------------- Matrice ----------------
export function matrix(cards, tags, cfg, filterFn = () => true) {
  return QUADS.slice().reverse().map((q) => {
    const list = [...cards.values()].filter((c) => c.col !== 'done' && !!c.imp === q.imp && !!c.urg === q.urg && filterFn(c));
    const groups = new Map();
    for (const c of list) {
      const k = c.tagId && tags.get(c.tagId) ? c.tagId : '';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    }
    const g = [...groups.entries()].map(([tagId, items]) => ({
      tagId, name: tagId ? tags.get(tagId).name : '', items: items.sort((a, b) => statusRank(a, cards) - statusRank(b, cards) || (a.order || 0) - (b.order || 0)),
      minutes: items.reduce((s, c) => s + durMin(c, cfg), 0),
    })).sort((a, b) => (a.tagId ? 0 : 1) - (b.tagId ? 0 : 1) || a.name.localeCompare(b.name, 'it'));
    return { ...q, groups: g, count: list.length, minutes: list.reduce((s, c) => s + durMin(c, cfg), 0) };
  });
}
export function statusOf(c, cards) { return c.col === 'backlog' && isBlocked(c, cards) ? 'seq' : c.col; }
const RANK = { today: 0, ready: 1, pen: 2, backlog: 3, seq: 4, done: 5 };
const statusRank = (c, cards) => RANK[statusOf(c, cards)];
export const STATUS_LABEL = { today: 'Today', ready: 'Ready', pen: 'The Pen', backlog: 'Backlog', seq: 'In sequenza', done: 'Done' };

// ---------------- Tempo del giorno ----------------
export function windowOf(day, cfg) {
  const w = cfg.window[day.getDay()];
  if (!w || !w[0] || !w[1] || hm(w[1]) <= hm(w[0])) return null;
  return { start: atMin(day, hm(w[0])), end: atMin(day, hm(w[1])) };
}
// Unione di intervalli [s,e] (Date), ordinata.
export function union(iv) {
  const a = iv.filter((x) => x[1] > x[0]).sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const [s, e] of a) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) { if (e > last[1]) last[1] = e; } else out.push([new Date(s), new Date(e)]);
  }
  return out;
}
const clip = (iv, s, e) => iv.map(([a, b]) => [a < s ? s : a, b > e ? e : b]).filter(([a, b]) => b > a);
const sumMin = (iv) => iv.reduce((t, [a, b]) => t + (b - a) / MIN, 0);

// Eventi di agenda veri (non quelli del calendario Kanban, non quelli di tutto il giorno).
export function agendaBusy(events, cfg) {
  return events.filter((e) => !e.all_day && !e.card_id && e.calendar !== cfg.calendar).map((e) => [new Date(e.starts), new Date(e.ends)]);
}

// Tempo disponibile nella giornata: finestra − agenda − margine.
// Per oggi conta solo il tempo che resta da adesso (con «now»): il passato non si può più usare.
export function capacity(day, cfg, events, now = null) {
  const w = windowOf(day, cfg);
  if (!w) return { windowMin: 0, busyMin: 0, marginMin: 0, capMin: 0, window: null, from: null, busy: [] };
  const from = now && ymd(now) === ymd(day) && now > w.start ? new Date(Math.min(now, w.end)) : w.start;
  const all = clip(union(agendaBusy(events, cfg)), w.start, w.end);
  const busy = clip(all, from, w.end);
  const windowMin = (w.end - from) / MIN;
  const busyMin = sumMin(busy);
  const free = Math.max(0, windowMin - busyMin);
  const marginMin = Math.round(free * (cfg.margin || 0) / 100);
  return { windowMin, busyMin, marginMin, capMin: free - marginMin, window: w, from, busy: all, trimmed: from > w.start };
}

// Fasce libere del giorno per mettere attività in agenda: finestra − agenda − attività già in agenda − passato.
export function freeSlots(day, cfg, events, cards, { now = new Date(), exceptCard = null, step = 15 } = {}) {
  const w = windowOf(day, cfg);
  if (!w) return [];
  let start = w.start;
  if (ymd(day) === ymd(now)) {
    const n = new Date(now); const m = n.getHours() * 60 + n.getMinutes();
    const r = atMin(day, Math.ceil(m / step) * step);
    if (r > start) start = r;
  }
  if (start >= w.end) return [];
  const taken = agendaBusy(events, cfg);
  for (const c of cards.values()) {
    if (c.id === exceptCard || !c.sched || c.col === 'done') continue;
    taken.push([new Date(c.sched.start), new Date(c.sched.end)]);
  }
  const busy = clip(union(taken), start, w.end);
  const free = [];
  let cur = start;
  for (const [a, b] of busy) { if (a > cur) free.push([cur, a]); if (b > cur) cur = b; }
  if (w.end > cur) free.push([cur, w.end]);
  return free.filter(([a, b]) => (b - a) / MIN >= step);
}

// Pianifica la giornata: sistema le card di Today non ancora in agenda negli spazi liberi,
// in ordine di priorità (importante e urgente per prime). Chi non ci sta resta fuori.
export function planDay(day, cfg, events, cards, opts = {}) {
  const slots = freeSlots(day, cfg, events, cards, opts).map(([a, b]) => [new Date(a), new Date(b)]);
  const todo = [...cards.values()].filter((c) => c.col === 'today' && !c.sched)
    .sort((a, b) => prioRank(a) - prioRank(b) || (a.order || 0) - (b.order || 0));
  const placed = [], left = [];
  for (const c of todo) {
    const need = durMin(c, cfg);
    const s = slots.find(([a, b]) => (b - a) / MIN >= need);
    if (!s || !need) { left.push(c); continue; }
    const start = new Date(s[0]), end = new Date(start.getTime() + need * MIN);
    placed.push({ card: c, start, end });
    s[0] = end;
  }
  return { placed, left };
}

// ---------------- Agenda: operazioni per il Comando Rapido ----------------
export const calTitle = (c, tags) => {
  const t = c.tagId && tags.get(c.tagId) ? tags.get(c.tagId).name : '';
  return (t ? t + ' · ' : '') + (c.action || '');
};
// Da un orario in agenda a un altro (o a nessuno): cancella l'evento vecchio e crea quello nuovo.
export function schedOps(card, next, tags) {
  const ops = [];
  if (card.sched) ops.push({ id: uid(), kind: 'delete', card: card.id });
  if (next) ops.push({ id: uid(), kind: 'create', card: card.id, title: calTitle(card, tags), start: new Date(next.start).toISOString(), end: new Date(next.end).toISOString() });
  return ops;
}
// Regole concordate quando una card in agenda cambia colonna.
//  - chiusa prima dell'inizio → evento cancellato
//  - chiusa durante           → evento accorciato all'ora di chiusura
//  - chiusa dopo la fine      → evento lasciato com'è
//  - tornata in Backlog/Ready o in The Pen → evento cancellato
export function schedOnMove(card, toCol, now = new Date()) {
  if (!card.sched) return { sched: undefined, change: false };
  const s = new Date(card.sched.start), e = new Date(card.sched.end);
  if (toCol === 'done') {
    if (now < s) return { sched: null, change: true };
    if (now < e) { const ne = new Date(Math.max(s.getTime() + 5 * MIN, now.getTime())); return { sched: { start: s.toISOString(), end: ne.toISOString() }, change: true }; }
    return { sched: card.sched, change: false };
  }
  if (toCol === 'today') return { sched: card.sched, change: false };
  return { sched: null, change: true };
}

// Allinea le card agli eventi letti da Calendario (anche quelli spostati a mano nel calendario Kanban).
// ops: operazioni note (id → {card_id, kind, done_at}); link.last_push: ultima lettura del Comando Rapido.
export function reconcile(cards, events, ops, link) {
  const changed = [];
  if (!link || !link.last_push) return changed;
  const lastPush = new Date(link.last_push);
  const byCard = new Map();
  for (const e of events) if (e.card_id) byCard.set(e.card_id, e);
  const pendingCards = new Set(ops.filter((o) => !o.done_at).map((o) => o.card_id));
  for (const c of cards.values()) {
    if (!c.sched || pendingCards.has(c.id)) continue;
    const op = c.sched.op && ops.find((o) => o.id === c.sched.op);
    if (op && (!op.done_at || new Date(op.done_at) > lastPush)) continue; // non ancora riletto
    if (!op && c.sched.at && new Date(c.sched.at) > lastPush) continue;
    const ev = byCard.get(c.id);
    // Il Comando Rapido legge da oggi a 14 giorni: fuori da quel periodo non si può sapere nulla.
    const from = startOfDay(lastPush), to = addDays(from, 14), st = new Date(c.sched.start);
    if (!ev) { if (events.length && st >= from && st < to) changed.push({ ...c, sched: null }); continue; }
    const s = new Date(ev.starts).toISOString(), e = new Date(ev.ends).toISOString();
    if (s !== new Date(c.sched.start).toISOString() || e !== new Date(c.sched.end).toISOString()) changed.push({ ...c, sched: { ...c.sched, start: s, end: e } });
  }
  return changed;
}

// ---------------- Modelli ----------------
// Crea le card di un modello, collegate in sequenza: solo la prima è subito disponibile.
export function applyTemplate(tpl, tagId, now = new Date()) {
  const cards = [];
  let prev = null;
  tpl.steps.forEach((s, i) => {
    const c = {
      id: uid(), action: s.action, tagId: tagId || '', contId: s.contId, dur: s.dur, imp: !!s.imp, urg: !!s.urg,
      col: 'backlog', order: now.getTime() + i, created: now.getTime(), movedAt: now.getTime(), afterId: prev ? prev.id : '',
      tplId: tpl.id,
    };
    if (s.toPen) { c.penDays = Number(s.penDays) || 7; c.waitWho = s.waitWho || ''; }
    cards.push(c); prev = c;
  });
  return cards;
}
// Modello dalle card di un tag (in ordine di creazione).
export function templateFromCards(name, list) {
  return {
    id: uid(), name,
    steps: list.slice().sort((a, b) => (a.created || 0) - (b.created || 0)).map((c) => ({
      action: c.action, dur: c.dur, contId: c.contId, imp: !!c.imp, urg: !!c.urg, toPen: c.penDays != null, penDays: c.penDays != null ? c.penDays : 7,
    })),
  };
}

// Settimana corrente (da lunedì) per la colonna Done.
export function weekStart(d = new Date()) { const x = startOfDay(d); const k = (x.getDay() + 6) % 7; return addDays(x, -k); }
