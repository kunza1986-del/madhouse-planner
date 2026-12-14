'use strict';
// Madhouse Planner – Haushalts-App der Familie Kunz
// Daten: Todoist API v1 (Projekte „Einkauf“ und „Haushalt“), direkt aus dem Browser.

const BUILD = '__BUILD__';
const API = 'https://api.todoist.com/api/v1';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const LS = {
  get(k, d) { try { const v = localStorage.getItem('mh-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mh-' + k, JSON.stringify(v)); } catch (e) { } },
};
const AND = window.MadhouseAndroid || null;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Symbole ----------
const ic = (d, s = 24, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  x: s => ic('<path d="M6 6l12 12M18 6 6 18"/>', s, 2.4),
  reload: s => ic('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>', s),
  spark: s => ic('<path d="M12 3c.6 4.6 3.4 7.4 9 9-5.6 1.6-8.4 4.4-9 9-.6-4.6-3.4-7.4-9-9 5.6-1.6 8.4-4.4 9-9Z"/>', s),
  eye: s => ic('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>', s),
  heute: s => ic('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="m9.5 14.5 2 2 3.5-4"/>', s),
  einkauf: s => ic('<path d="M3 4h2.5l2.2 11.2a1.5 1.5 0 0 0 1.5 1.3h8.6a1.5 1.5 0 0 0 1.5-1.2L21 8H6.3"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/>', s),
  haushalt: s => ic('<path d="M15.5 3 10 10.5"/><path d="M6.5 10.5h7l1.5 9.5h-10z"/><path d="M8.7 14.5 8.3 20M11.5 14.5V20"/>', s),
  kalender: s => ic('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', s),
  plus: s => ic('<path d="M12 5v14M5 12h14"/>', s, 2.6),
  gear: s => ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>', s, 1.6),
  mic: s => ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', s),
  send: s => ic('<path d="M5 12h14M13 6l6 6-6 6"/>', s, 2.4),
  alexa: s => ic('<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>', s, 2),
  waesche: s => ic('<rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="13" r="4.5"/><path d="M7.5 6.5h.01M10.5 6.5h3"/>', s),
  back: s => ic('<path d="M15 5l-7 7 7 7"/>', s),
  check: s => ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', s, 3),
  timer: s => ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/>', s),
};

// ---------- Zeit ----------
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const now = () => new Date(window.__now || Date.now());
const today = () => ymd(now());
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WTL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const dayLong = iso => { const d = new Date(iso + 'T12:00:00'); return `${WTL[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}`; };
const dayShort = iso => { const d = new Date(iso + 'T12:00:00'); return `${WT[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`; };
function relDay(iso) {
  const t = today();
  if (iso === t) return 'heute';
  if (iso === addDays(t, 1)) return 'morgen';
  if (iso === addDays(t, -1)) return 'gestern';
  return dayShort(iso);
}
function dueOf(t) {
  const d = t.due && (t.due.datetime || t.due.date);
  if (!d) return null;
  if (d.length === 10) return { date: d, time: null, ts: new Date(d + 'T23:59:00').getTime(), rec: !!t.due.is_recurring };
  const dt = new Date(d);
  return { date: ymd(dt), time: hm(dt), ts: dt.getTime(), rec: !!t.due.is_recurring };
}
function dueText(t) {
  const d = dueOf(t);
  if (!d) return t.due && t.due.string ? t.due.string : '';
  let s = relDay(d.date) + (d.time ? ' ' + d.time : '');
  if (d.ts < now().getTime() && d.date < today()) s = 'noch offen · ' + s;
  return s;
}

// ---------- Zustand ----------
const S = {
  token: LS.get('token', ''),
  me: LS.get('me', null),
  cfg: LS.get('cfg', null),
  tasks: LS.get('tasks', []),
  collab: LS.get('collab', []),
  queue: LS.get('queue', []),
  done: LS.get('done', { day: '', items: [] }),
  freq: LS.get('freq', {}),
  store: LS.get('store', 'Globus'),
  stores: ['Globus', 'Edeka'],
  theme: LS.get('theme', 'auto'),
  hub: LS.get('hub', null),
  screen: LS.get('screen', 'heute'),
  tab: 'aufgaben',
  shop: false, shopOrder: [],
  showDone: false,
  syncState: 'ok', lastSync: LS.get('lastSync', 0),
  person: LS.get('person', ''),
  nightOff: 0,
};
if (S.hub === null) S.hub = !!(AND && AND.isTablet && AND.isTablet()) || /[?&]hub\b/.test(location.search);
const save = () => { LS.set('tasks', S.tasks); LS.set('queue', S.queue); LS.set('done', S.done); widgetPush(); };
// Startbildschirm-Widget (Android): Heute-Liste wie im Hub an die App geben (gebündelt, höchstens einmal pro Sekunde)
let wgT = 0, wgLast = '';
function widgetPush() {
  if (!AND || !AND.widgetSync || !S.token || !S.cfg) return;
  clearTimeout(wgT);
  wgT = setTimeout(() => {
    try {
      const it = t => { const d = dueOf(t); return { id: String(t.id), c: t.content, p: personOf(t), date: d ? d.date : '', time: d && d.time ? d.time : '', ts: d ? d.ts : 0 }; };
      const t0 = today(), done = S.done.day === t0 ? S.done.items.filter(x => isAufgabe(x) && !String(x.id).startsWith('tmp')) : [];
      const j = JSON.stringify({ token: S.token, proj: S.cfg.haushalt, secM: sec('Müll') || '', secW: sec('Wäsche') || '', sync: S.lastSync || 0, day: t0,
        open: hubList().filter(x => !String(x.id).startsWith('tmp')).map(it), done: done.map(it) });
      if (j !== wgLast) { wgLast = j; AND.widgetSync(j); }
    } catch (e) { }
  }, 1000);
}

const SEC_E = ['Obst & Gemüse', 'Brot & Backwaren', 'Kühlung', 'Tiefkühl', 'Vorrat', 'Getränke', 'Drogerie', 'Baby', 'Sonstiges'];
const SEC_H = ['Aufgaben', 'Putzplan', 'Wäsche', 'Müll'];
const SEC_COL = { 'Obst & Gemüse': '#3D9A5B', 'Brot & Backwaren': '#C98A1B', 'Kühlung': '#2E6FD1', 'Tiefkühl': '#5AA9C9', 'Vorrat': '#9A6B3D', 'Getränke': '#3A6EA5', 'Drogerie': '#7B5EA7', 'Baby': '#E07AA8', 'Sonstiges': '#8A847D' };

// ---------- Todoist ----------
async function api(method, path, body) {
  const r = await fetch(API + path, {
    method,
    headers: Object.assign({ Authorization: 'Bearer ' + S.token }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
// Reihenfolge gibt es nur über die Sync-Schnittstelle
async function syncCmd(type, args) {
  const uuid = (crypto.randomUUID && crypto.randomUUID()) || ('u' + Date.now() + Math.random().toString(16).slice(2));
  const r = await fetch(API + '/sync', { method: 'POST', headers: { Authorization: 'Bearer ' + S.token }, body: new URLSearchParams({ commands: JSON.stringify([{ type, uuid, args }]) }) });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  const j = await r.json();
  const st = j && j.sync_status && j.sync_status[uuid];
  if (st && st !== 'ok') { const e = new Error('sync'); e.status = 400; throw e; }
}
async function getAll(path) {
  let out = [], cursor = null;
  do {
    const sep = path.includes('?') ? '&' : '?';
    const r = await api('GET', path + sep + 'limit=200' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    out = out.concat(Array.isArray(r) ? r : r.results || []);
    cursor = r && !Array.isArray(r) ? r.next_cursor : null;
  } while (cursor);
  return out;
}

// Projekte und Abschnitte per Namen finden (funktioniert auch im geteilten Konto der Frau)
async function discover(create) {
  const me = await api('GET', '/user');
  S.me = { id: String(me.id), name: me.full_name || me.email || '', initial: (me.full_name || me.email || '?').trim().charAt(0).toUpperCase() };
  LS.set('me', S.me);
  const projects = await getAll('/projects');
  const find = n => projects.find(p => String(p.name).trim().toLowerCase() === n && !p.is_archived);
  let pe = find('einkauf'), ph = find('haushalt');
  if ((!pe || !ph) && !create) return { missing: true };
  if (!pe) pe = await api('POST', '/projects', { name: 'Einkauf', color: 'green' });
  if (!ph) ph = await api('POST', '/projects', { name: 'Haushalt', color: 'blue' });
  const secMap = async (p, names) => {
    const secs = await getAll('/sections?project_id=' + p.id);
    const m = {};
    for (const n of names) {
      let s = secs.find(x => String(x.name).trim().toLowerCase() === n.toLowerCase());
      if (!s && create !== false) { try { s = await api('POST', '/sections', { name: n, project_id: p.id }); } catch (e) { } }
      if (s) m[n] = String(s.id);
    }
    return m;
  };
  S.cfg = { einkauf: String(pe.id), haushalt: String(ph.id), secE: await secMap(pe, SEC_E), secH: await secMap(ph, SEC_H), shared: !!(ph.is_shared || pe.is_shared) };
  LS.set('cfg', S.cfg);
  await loadCollab();
  return { ok: true };
}
async function loadCollab() {
  try { S.collab = (await getAll('/projects/' + S.cfg.haushalt + '/collaborators')).map(c => ({ id: String(c.id), name: c.name || c.email || '' })); }
  catch (e) { S.collab = []; }
  LS.set('collab', S.collab);
}

// ---------- Synchronisierung mit Warteschlange ----------
let tmpN = Date.now();
function q(op) { S.queue.push(op); save(); flushSoon(); }
let flushTimer = null;
function flushSoon() { clearTimeout(flushTimer); flushTimer = setTimeout(() => sync(false), 300); }

async function flush() {
  while (S.queue.length) {
    const op = S.queue[0];
    try {
      if (op.op === 'add') {
        const t = await api('POST', '/tasks', op.body);
        const id = String(t.id);
        const loc = S.tasks.find(x => x.id === op.tmp);
        if (loc) Object.assign(loc, t, { id });
        S.queue.forEach(o => { if (o.id === op.tmp) o.id = id; if (o.ids) o.ids = o.ids.map(x => x === op.tmp ? id : x); });
        S.done.items.forEach(o => { if (o.id === op.tmp) o.id = id; });
      } else if (op.op === 'close') await api('POST', '/tasks/' + op.id + '/close');
      else if (op.op === 'reopen') await api('POST', '/tasks/' + op.id + '/reopen');
      else if (op.op === 'delete') await api('DELETE', '/tasks/' + op.id);
      else if (op.op === 'move') await api('POST', '/tasks/' + op.id + '/move', op.body);
      else if (op.op === 'reorder') {
        const items = op.ids.map((id, i) => ({ id, child_order: i + 1 })).filter(x => !String(x.id).startsWith('tmp'));
        if (items.length) await syncCmd('item_reorder', { items });
      }
      else if (op.op === 'update') {
        const t = await api('POST', '/tasks/' + op.id, op.body);
        const loc = S.tasks.find(x => x.id === op.id);
        if (loc && t) Object.assign(loc, t, { id: op.id });
      }
      S.queue.shift(); save();
    } catch (e) {
      if (e.status === 401 || e.status === 403) { S.syncState = 'off'; toast('Todoist-Zugang ungültig. Bitte in den Einstellungen prüfen.'); return false; }
      if (e.status && e.status >= 400 && e.status < 500) { S.queue.shift(); save(); toast('Eine Änderung wurde von Todoist abgelehnt.'); continue; }
      return false; // offline oder Serverfehler: später erneut
    }
  }
  return true;
}

let syncing = false, again = false;
async function sync(full = true) {
  if (!S.token || !S.cfg) return;
  if (syncing) { again = true; return; }
  syncing = true;
  try {
    const ok = await flush();
    if (ok && full) {
      const [a, b] = await Promise.all([getAll('/tasks?project_id=' + S.cfg.einkauf), getAll('/tasks?project_id=' + S.cfg.haushalt)]);
      const server = a.concat(b).map(t => Object.assign({}, t, { id: String(t.id), section_id: t.section_id ? String(t.section_id) : null, project_id: String(t.project_id) }));
      // lokale, noch nicht gesendete Änderungen obendrauf
      const closing = new Set(S.queue.filter(o => o.op === 'close').map(o => o.id));
      const pend = S.tasks.filter(t => String(t.id).startsWith('tmp'));
      S.tasks = server.filter(t => !closing.has(t.id)).concat(pend);
      for (const o of S.queue) if (o.op === 'update') { const t = S.tasks.find(x => x.id === o.id); if (t) Object.assign(t, o.local || {}); }
      for (const o of S.queue) if (o.op === 'reorder') o.ids.forEach((id, i) => { const t = S.tasks.find(x => x.id === id); if (t) t.child_order = i + 1; });
      for (const o of S.queue) if (o.op === 'move') { const t = S.tasks.find(x => x.id === o.id); if (t) t.section_id = o.body.section_id; }
      S.lastSync = Date.now(); LS.set('lastSync', S.lastSync);
      syncShared().catch(() => { });
    }
    S.syncState = S.queue.length ? 'wait' : 'ok';
  } catch (e) {
    S.syncState = e.status === 401 ? 'off' : 'wait';
  }
  save();
  syncing = false;
  render();
  if (again) { again = false; sync(true); }
}

// ---------- Aufgaben ändern (sofort sichtbar, dann senden) ----------
function addTask(body, extra) {
  const tmp = 'tmp' + (tmpN++);
  const t = Object.assign({ id: tmp, content: body.content, project_id: body.project_id, section_id: body.section_id || null, labels: body.labels || [], description: body.description || '', due: null }, extra || {});
  if (body.due_datetime) t.due = { date: body.due_datetime };
  else if (body.due_date) t.due = { date: body.due_date };
  else if (body.due_string) t.due = { string: body.due_string };
  S.tasks.push(t);
  RECENT[tmp] = Date.now();
  q({ op: 'add', tmp, body });
  return t;
}
function closeTask(t, label) {
  const inHub = S.hub && hubList().includes(t), who = personOf(t);
  const row = inHub ? $(`#hub [data-ck="${t.id}"]`) : null, at = row ? (row.closest('.it') || row).getBoundingClientRect() : null;
  S.tasks = S.tasks.filter(x => x !== t);
  if (S.done.day !== today()) S.done = { day: today(), items: [] };
  S.done.items.unshift({ id: t.id, content: t.content, project_id: t.project_id, section_id: t.section_id, labels: t.labels, due: t.due, description: t.description });
  const pendAdd = S.queue.findIndex(o => o.op === 'add' && o.tmp === t.id);
  if (pendAdd >= 0) { S.queue.splice(pendAdd, 1); save(); }
  else q({ op: 'close', id: t.id });
  vib(12);
  render();
  snack(label || `„${t.content}“ erledigt`, 'Rückgängig', () => reopenTask(t.id));
  if (inHub && !hubList().some(x => personOf(x) === who)) setTimeout(() => celebrate(who, at), 120);
}
function reopenTask(id) {
  const i = S.done.items.findIndex(x => x.id === id);
  if (i < 0) return;
  const t = S.done.items.splice(i, 1)[0];
  if (String(id).startsWith('tmp')) { addTask({ content: t.content, project_id: t.project_id, section_id: t.section_id, labels: t.labels, description: t.description }); }
  else {
    const ci = S.queue.findIndex(o => o.op === 'close' && o.id === id);
    if (ci >= 0) S.queue.splice(ci, 1); else q({ op: 'reopen', id });
    S.tasks.push(Object.assign({}, t));
  }
  save(); render();
}
function updateTask(t, body, local) {
  Object.assign(t, local || body);
  if (String(t.id).startsWith('tmp')) { const a = S.queue.find(o => o.op === 'add' && o.tmp === t.id); if (a) Object.assign(a.body, body); save(); }
  else q({ op: 'update', id: t.id, body, local: local || body });
  render();
}

// ---------- Einordnung ----------
const isE = t => t.project_id === S.cfg.einkauf;
const isH = t => t.project_id === S.cfg.haushalt;
const sec = n => S.cfg && S.cfg.secH[n];
const isMuell = t => isH(t) && t.section_id === sec('Müll');
const isWaesche = t => isH(t) && t.section_id === sec('Wäsche');
const isPutz = t => isH(t) && (t.section_id === sec('Putzplan') || (t.due && t.due.is_recurring && !isMuell(t)));
const isKlaeren = t => (t.labels || []).includes('zu-klaeren');
const isTermin = t => (t.labels || []).includes('termin');
const isAufgabe = t => isH(t) && !isMuell(t) && !isWaesche(t) && !isKlaeren(t);

function binsOf(text) {
  const s = String(text).toLowerCase(), out = [];
  if (/bio|grün/.test(s)) out.push(['bio', 'Bio']);
  if (/papier|blau/.test(s)) out.push(['papier', 'Papier']);
  if (/gelb|wertstoff/.test(s)) out.push(['gelb', 'Gelbe Tonne']);
  if (/rest|grau/.test(s)) out.push(['rest', 'Restmüll']);
  return out;
}
const binHTML = b => `<span class="bin" style="background:var(--${b[0]})" title="${b[1]}"></span>`;
function pickups() {
  return S.tasks.filter(isMuell).map(t => { const d = dueOf(t); return d && { t, day: addDays(d.date, 1), bins: binsOf(t.content) }; })
    .filter(Boolean).sort((a, b) => a.day.localeCompare(b.day));
}
function nextPickup() { return pickups().find(p => p.day >= today()); }
const joinDe = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];

function shopOrderFor(store) {
  const o = LS.get('order-' + store, null);
  return o ? o.concat(SEC_E.filter(n => !o.includes(n))) : SEC_E.slice();
}
const secNameE = id => Object.keys(S.cfg.secE).find(k => S.cfg.secE[k] === id) || 'Sonstiges';

// ---------- Personen (Todoist-Labels) ----------
const PEOPLE = [['papa', 'Papa', '#1D4F91'], ['mama', 'Mama', '#2B8A9A'], ['luis', 'Luis', '#B7832F'], ['malea', 'Malea', '#9C4F78']];
const PKEYS = PEOPLE.map(p => p[0]);
const personOf = t => (t.labels || []).find(l => PKEYS.includes(l)) || '';
const pInfo = k => PEOPLE.find(p => p[0] === k);
const pFilter = t => !S.person || personOf(t) === S.person;
function personHTML(t) {
  const k = personOf(t); if (!k) return '';
  const p = pInfo(k);
  return `<span class="pers" style="--pc:${p[2]}">${esc(p[1])}</span>`;
}
function personBar() {
  return `<div class="pbar">${[['', 'Alle', '']].concat(PEOPLE).map(([k, n, c]) => `<button class="pchip ${S.person === k ? 'on' : ''}" data-person="${k}" style="--pc:${c || 'var(--brand)'}">${k ? `<i></i>` : ''}${esc(n)}</button>`).join('')}</div>`;
}
function setPerson(t, k) {
  const labels = (t.labels || []).filter(l => !PKEYS.includes(l)).concat(k ? [k] : []);
  updateTask(t, { labels }, { labels });
}
// „für Mama: …“, „Papa: …“ oder „… für Luis“
const RE_PERS = new RegExp('(?:^\\s*(' + PKEYS.join('|') + ')\\s*[:,-]\\s*)|(?:\\s*\\bfür\\s+(' + PKEYS.join('|') + ')\\b\\s*:?)', 'i');
function takePerson(text) {
  const m = RE_PERS.exec(text);
  if (!m) return { text, person: '' };
  return { text: (text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(), person: (m[1] || m[2]).toLowerCase() };
}

// ---------- Hilfen ----------
function vib(ms) { try { if (AND && AND.vibrate) AND.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
let snackTimer;
function snack(text, btn, fn) {
  const el = $('#snack');
  $('#snackT').textContent = text;
  const b = $('#snackB');
  b.textContent = btn || '';
  b.style.display = btn ? '' : 'none';
  b.onclick = () => { el.classList.remove('on'); fn && fn(); };
  el.classList.add('on');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => el.classList.remove('on'), btn ? 5000 : 2800);
}
const toast = t => snack(t);

// ---------- Darstellung: Bausteine ----------
function whoHTML(t) {
  if (!S.cfg.shared || S.collab.length < 2) return '';
  const c = t.responsible_uid || t.assignee_id;
  const p = c && S.collab.find(x => x.id === String(c));
  return p ? `<span class="who set" title="${esc(p.name)} kümmert sich">${esc(p.name.charAt(0).toUpperCase())}</span>` : '';
}
function srcHTML(t) {
  const l = t.labels || [];
  if (l.includes('diktat')) return `<span class="src" title="Plaud-Diktat">${I.mic(16)}</span>`;
  if (l.includes('alexa')) return `<span class="src" title="Alexa">${I.alexa(16)}</span>`;
  return '';
}
const GRIP = `<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><circle cx="6" cy="4" r="1.6"/><circle cx="12" cy="4" r="1.6"/><circle cx="6" cy="9" r="1.6"/><circle cx="12" cy="9" r="1.6"/><circle cx="6" cy="14" r="1.6"/><circle cx="12" cy="14" r="1.6"/></svg>`;
const RECENT = {};
function itemHTML(t, opts = {}) {
  const sub = opts.sub != null ? opts.sub : dueText(t);
  let name = t.content, qty = '';
  if (isE(t)) { const m = SORT.menge(t.content); name = m.name; const k = SORT.mengeKurz(m); if (k) qty = `<span class="qty" data-open="${esc(t.id)}">${esc(k)}</span>`; }
  const ent = RECENT[t.id] && Date.now() - RECENT[t.id] < 700 ? ' entering' : '';
  return `<div class="it${ent}" data-id="${esc(t.id)}"><button class="ck" data-ck="${esc(t.id)}" aria-label="Abhaken"></button>
    <div class="tx" data-open="${esc(t.id)}"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${qty}${srcHTML(t)}${isE(t) ? '' : personHTML(t)}${opts.grip ? `<span class="grip" aria-label="Verschieben">${GRIP}</span>` : ''}</div>`;
}
const nameOf = t => SORT.menge(t.content).name.toLowerCase();
const orderKey = t => t.child_order != null ? +t.child_order : 1e6 + (parseInt(String(t.id).slice(3)) || 0) / 1e13;

function muellCard(big) {
  const p = nextPickup();
  if (!p || p.day > addDays(today(), 1)) return '';
  const names = joinDe(p.bins.map(b => b[1]));
  const when = p.day === today() ? 'Heute' : 'Morgen';
  return `<button class="card row-card mcard m-tap" data-muell="${esc(p.day)}" aria-label="${esc(names)} rausgestellt – abhaken"><div class="bins">${p.bins.map(binHTML).join('')}</div>
    <div class="grow"><h3>${p.day === today() ? 'Heute Abfuhr' : 'Heute Abend raus'}</h3><div class="line">${esc(names)}</div></div>
    <span class="m-check" aria-hidden="true">${I.check(22)}</span></button>`;
}
function waescheCards() {
  return S.tasks.filter(isWaesche).map(t => {
    const d = dueOf(t);
    if (!d) return '';
    const left = d.ts - now().getTime();
    const m = /start:(\S+)/.exec(t.description || '');
    let bar = '';
    if (m && left > 0) { const st = Date.parse(m[1]); const pct = Math.max(3, Math.min(100, 100 * (now().getTime() - st) / (d.ts - st))); bar = `<div class="bar"><i style="width:${pct.toFixed(0)}%"></i></div>`; }
    const label = t.content.replace(/^Wäsche /, '');
    const prog = (t.description || '').split(' · start:')[0].split('\n')[0].trim();
    if (left > 0) {
      const min = Math.round(left / 60000);
      const rest = min >= 60 ? Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '') : min + ' min';
      return `<div class="card" data-open="${esc(t.id)}"><h3><span style="color:var(--waesche)">${I.waesche(20)}</span>${esc(prog && !/^aus plaud/i.test(prog) ? prog : 'Wäsche')} läuft</h3>
        <div class="line">fertig um ${d.time} · noch ${rest}</div>${bar}</div>`;
    }
    return `<div class="card row-card tint"><span style="color:var(--waesche)">${I.waesche(26)}</span><div class="grow"><h3>Wäsche ist fertig</h3><div class="line">${esc(label.charAt(0).toUpperCase() + label.slice(1))}</div></div>
      <button class="pill pri" data-ck="${esc(t.id)}">Erledigt</button></div>`;
  }).join('');
}
function klaerenCards() {
  return S.tasks.filter(isKlaeren).map(t => {
    const quote = (t.description || '').replace(/Aus Plaud-Diktat vom[^\n]*/i, '').trim() || t.content.replace(/^Zu klären:\s*/i, '');
    return `<div class="card tint klc"><h3>${I.mic(18)} „${esc(quote)}“</h3><div class="line">Aus einem Plaud-Diktat. Was ist das?</div>
      <div class="chips"><button class="chip" data-kl="einkauf" data-id="${esc(t.id)}">Einkauf</button><button class="chip" data-kl="aufgabe" data-id="${esc(t.id)}">Aufgabe</button><button class="chip" data-kl="weg" data-id="${esc(t.id)}">Verwerfen</button></div></div>`;
  }).join('');
}
function heuteDran() {
  const t = today();
  return S.tasks.filter(x => isAufgabe(x)).filter(x => { const d = dueOf(x); return d && d.date <= t; })
    .sort((a, b) => dueOf(a).ts - dueOf(b).ts);
}

// ---------- Screens ----------
function renderHeute() {
  const dran = heuteDran().filter(pFilter);
  const einkauf = S.tasks.filter(isE);
  let h = muellCard() + personBar() + `<div class="sec">Heute dran</div>`;
  h += dran.length ? `<div class="list">${dran.map(x => itemHTML(x, { sub: (dueOf(x).time ? dueOf(x).time + ' Uhr' : '') + (dueOf(x).date < today() ? (dueOf(x).time ? ' · ' : '') + 'noch offen' : '') })).join('')}</div>`
    : `<div class="card empty"><b>Nichts fällig.</b>Das Madhouse ist heute ein Ruhehaus.</div>`;
  const kl = klaerenCards(), ws = waescheCards();
  if (kl) h += `<div class="sec">Zu klären</div>` + kl;
  if (ws) h += `<div class="sec">Wäsche</div>` + ws;
  const morgen = S.tasks.filter(isAufgabe).filter(pFilter).filter(x => { const d = dueOf(x); return d && d.date === addDays(today(), 1) && !dailyDone(x); });
  if (morgen.length) h += `<div class="sec">Morgen</div><div class="list">${morgen.map(x => itemHTML(x, { sub: dueOf(x).time ? dueOf(x).time + ' Uhr' : '' })).join('')}</div>`;
  const offen = undated().filter(pFilter);
  if (offen.length) h += `<div class="sec">Ohne Datum</div><div class="list">${offen.map(x => itemHTML(x, { sub: '' })).join('')}</div>`;
  h += `<button class="card" style="display:block;width:100%;text-align:left" data-go="einkauf"><h3><span style="color:var(--einkauf)">${I.einkauf(20)}</span>Einkauf · ${einkauf.length} ${einkauf.length === 1 ? 'Artikel' : 'Artikel'}</h3>
    <div class="line">${einkauf.length ? esc(joinDe(einkauf.slice(0, 3).map(x => x.content)) + (einkauf.length > 3 ? ` und ${einkauf.length - 3} weitere` : '')) : 'Liste ist leer'}</div></button>`;
  $('#s-heute').innerHTML = h;
}

function renderEinkauf() {
  const items = S.tasks.filter(isE);
  const order = shopOrderFor(S.store);
  const groups = {};
  for (const t of items) (groups[secNameE(t.section_id)] = groups[secNameE(t.section_id)] || []).push(t);
  let h = `<div class="storebar">${S.stores.map(s => `<button class="chip ${s === S.store ? 'on' : ''}" data-store="${s}">${s}</button>`).join('')}<span class="grow"></span>
    <button class="pill ${S.shop ? '' : 'pri'}" id="bShop">${S.shop ? 'Fertig' : 'Einkaufen'}</button></div>`;
  if (!S.shop) {
    h += `<div class="inp" style="margin-bottom:10px"><input id="eAdd" placeholder="Artikel hinzufügen" enterkeyhint="done" autocomplete="off">${canListen() ? `<button class="ibtn" data-mic="eAdd" aria-label="Sprechen">${I.mic(22)}</button>` : ''}<button class="go" id="eAddGo" aria-label="Hinzufügen">${I.plus(22)}</button></div>`;
    const have = new Set(items.map(nameOf));
    const sug = Object.entries(S.freq).filter(([n]) => !have.has(n.toLowerCase())).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (sug.length) h += `<div class="sugg" style="margin:0 0 6px">${sug.map(([n]) => `<button class="chip" data-sug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`;
  }
  if (!items.length) h += `<div class="card empty"><b>Nichts mehr auf der Liste.</b>Kühlschrank voll?</div>`;
  h += `<div id="eGroups">`;
  for (const g of order) {
    if (!groups[g]) continue;
    groups[g].sort((a, b) => orderKey(a) - orderKey(b));
    h += `<div class="grp" data-sec="${esc(g)}"><div class="sec"><span class="dot" style="background:${SEC_COL[g]}"></span>${esc(g)}</div>
      <div class="list" data-sec="${esc(g)}">${groups[g].map(t => itemHTML(t, { sub: '', who: false })).join('')}</div></div>`;
  }
  h += `</div>`;
  const done = S.done.day === today() ? S.done.items.filter(x => x.project_id === S.cfg.einkauf) : [];
  if (done.length && !S.shop) {
    h += `<button class="more" id="bShowDone">${S.showDone ? 'Erledigte ausblenden' : `${done.length} erledigt anzeigen`}</button>`;
    if (S.showDone) h += `<div class="list">${done.map(t => `<div class="it done"><button class="ck" data-reopen="${esc(t.id)}" aria-label="Wieder öffnen"></button><div class="tx"><b>${esc(t.content)}</b></div></div>`).join('')}</div>`;
  }
  $('#s-einkauf').innerHTML = h;
}

const PROGS = LS.get('progs', [
  { n: 'Buntwäsche 40°', m: 120 }, { n: 'Buntwäsche 60°', m: 135 }, { n: 'Pflegeleicht', m: 90 },
  { n: 'Schnell 30', m: 30 }, { n: 'Kochwäsche 90°', m: 180 }, { n: 'Trockner', m: 120, dry: true },
]);
function renderHaushalt() {
  const tabs = [['aufgaben', 'Aufgaben'], ['putzplan', 'Putzplan'], ['waesche', 'Wäsche'], ['muell', 'Müll']];
  let h = `<div class="tabs">${tabs.map(([k, n]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (S.tab === 'aufgaben' || S.tab === 'putzplan') h += personBar();
  if (S.tab === 'aufgaben') {
    const list = S.tasks.filter(isAufgabe).filter(pFilter).filter(t => !isPutz(t)).sort((a, b) => (dueOf(a) ? dueOf(a).ts : 9e15) - (dueOf(b) ? dueOf(b).ts : 9e15));
    h += `<div class="inp" style="margin-bottom:12px"><input id="hAdd" placeholder="${S.person ? 'Neue Aufgabe für ' + esc(pInfo(S.person)[1]) : 'Neue Aufgabe'}" enterkeyhint="done" autocomplete="off"><button class="go" id="hAddGo">${I.plus(22)}</button></div>`;
    h += list.length ? `<div class="list">${list.map(t => itemHTML(t)).join('')}</div>` : `<div class="card empty"><b>Keine offenen Aufgaben.</b>Zeit für einen Kaffee.</div>`;
  } else if (S.tab === 'putzplan') {
    const list = S.tasks.filter(isPutz).filter(pFilter).sort((a, b) => (dueOf(a) ? dueOf(a).ts : 9e15) - (dueOf(b) ? dueOf(b).ts : 9e15));
    h += `<div class="inp" style="margin-bottom:12px"><input id="pAdd" placeholder="z. B. Bad putzen jeden Samstag" enterkeyhint="done" autocomplete="off"><button class="go" id="pAddGo">${I.plus(22)}</button></div>`;
    h += list.length ? `<div class="list">${list.map(t => itemHTML(t, { sub: (t.due && t.due.string ? t.due.string + ' · ' : '') + 'nächstes Mal ' + (dueOf(t) ? relDay(dueOf(t).date) : '') })).join('')}</div>`
      : `<div class="card empty"><b>Noch kein Putzplan.</b>Trag wiederkehrende Arbeiten mit „jeden …“ ein.</div>`;
  } else if (S.tab === 'waesche') {
    h += waescheCards();
    h += `<div class="sec">Maschine starten</div><div class="progs">${PROGS.map((p, i) => `<button class="prog" data-prog="${i}"><b>${esc(p.n)}</b><span>${Math.floor(p.m / 60)}:${pad(p.m % 60)} h</span></button>`).join('')}</div>`;
    h += `<p class="note">Ein Tipp startet den Timer. Zur Endzeit erinnert Todoist auf beiden Handys ans Aufhängen.</p>`;
  } else {
    const ps = pickups().filter(p => p.day >= today());
    h += ps.length ? `<div class="list">${ps.map(p => `<div class="it"><div class="bins">${p.bins.map(binHTML).join('')}</div><div class="tx"><b>${esc(joinDe(p.bins.map(b => b[1])))}</b><small>Abfuhr ${esc(relDay(p.day) === dayShort(p.day) ? dayLong(p.day) : relDay(p.day) + ', ' + dayShort(p.day))}</small></div></div>`).join('')}</div>`
      : `<div class="card empty"><b>Keine Abfuhrtermine.</b>Den neuen Entsorgungsplan eintragen lassen.</div>`;
    h += `<p class="note">Termine aus dem Entsorgungsplan für Einöd. Die Erinnerung kommt am Vorabend um 19 Uhr.</p>`;
  }
  $('#s-haushalt').innerHTML = h;
}

function renderKalender() {
  const t0 = today();
  let h = '', any = false;
  loadCal();
  for (let i = 0; i < 14; i++) {
    const day = addDays(t0, i);
    const ds = new Date(day + 'T00:00:00').getTime(), de = ds + 86400000;
    const gev = CALC.ev.filter(e => e.s < de && e.e > ds);
    const tasks = S.tasks.filter(t => isH(t) && !isMuell(t) && !isWaesche(t)).filter(t => { const d = dueOf(t); return d && d.date === day; })
      .sort((a, b) => dueOf(a).ts - dueOf(b).ts);
    const p = pickups().find(x => x.day === day);
    if (!tasks.length && !p && !gev.length) continue;
    any = true;
    h += `<div class="day"><h4>${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : esc(WTL[new Date(day + 'T12:00').getDay()])} <span class="muted" style="font-weight:600;font-size:14px">${esc(dayShort(day).split(', ')[1])}</span></h4>
      <div class="list">${gev.map(e => `<div class="it gev" style="--cc:${e.col}"><span class="gev-bar"></span><div class="tx"><b>${esc(e.t)}</b><small>${e.allDay ? 'ganztägig' : hm(new Date(e.s)) + '–' + hm(new Date(e.e)) + ' Uhr'} · ${esc(e.cal)}</small></div></div>`).join('')}${p ? `<div class="it"><div class="bins">${p.bins.map(binHTML).join('')}</div><div class="tx"><b>Abfuhr: ${esc(joinDe(p.bins.map(b => b[1])))}</b></div></div>` : ''}${tasks.map(t => itemHTML(t, { sub: (dueOf(t).time ? dueOf(t).time + ' Uhr' : '') + (isTermin(t) ? (dueOf(t).time ? ' · ' : '') + 'Termin' : '') })).join('')}</div></div>`;
  }
  const note = CALS.length ? (CALC.err ? `<p class="note">${esc(CALC.err)}</p>` : '') : `<p class="note">Tipp: Google-Kalender unter Einstellungen → Familienkalender verbinden.</p>`;
  $('#s-kalender').innerHTML = (any ? h : `<div class="card empty"><b>Die nächsten zwei Wochen sind frei.</b>Termine kommen per „+“, Plaud oder Alexa.</div>`) + note;
}

// ---------- Tablet-Hub ----------
// ---------- Wetter (Open-Meteo, ohne Schlüssel) ----------
const WX_DEF = { name: 'Homburg-Einöd', lat: 49.2636, lon: 7.3236 };
let WX = LS.get('wx', null), wxBusy = false;
const wxLoc = () => LS.get('wxloc', WX_DEF);
async function loadWeather(force) {
  const loc = wxLoc();
  if (wxBusy || (!force && WX && WX.loc === loc.name && Date.now() - WX.ts < 15 * 60000)) return;
  wxBusy = true;
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Europe%2FBerlin&forecast_days=3`;
    const r = await fetch(u);
    if (!r.ok) throw new Error('wx');
    WX = { ts: Date.now(), loc: loc.name, d: await r.json() };
    LS.set('wx', WX);
    if (S.hub) renderHub();
  } catch (e) { }
  wxBusy = false;
}
const WXT = { 0: 'Sonnig', 1: 'Überwiegend klar', 2: 'Teils bewölkt', 3: 'Bedeckt', 45: 'Nebel', 48: 'Raureif-Nebel', 51: 'Leichter Niesel', 53: 'Nieselregen', 55: 'Starker Niesel', 56: 'Gefrierender Niesel', 57: 'Gefrierender Niesel', 61: 'Leichter Regen', 63: 'Regen', 65: 'Starker Regen', 66: 'Gefrierender Regen', 67: 'Gefrierender Regen', 71: 'Leichter Schnee', 73: 'Schnee', 75: 'Starker Schnee', 77: 'Schneegriesel', 80: 'Regenschauer', 81: 'Regenschauer', 82: 'Starke Schauer', 85: 'Schneeschauer', 86: 'Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel' };
function wxKind(c) {
  if (c <= 1) return 'clear'; if (c === 2) return 'partly'; if (c === 3) return 'cloud'; if (c === 45 || c === 48) return 'fog';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'; if (c >= 95) return 'storm'; return 'rain';
}
function wxIcon(code, day, sz) {
  const k = wxKind(code), sun = '#FFC53D', cl = 'rgba(255,255,255,.96)', cl2 = 'rgba(226,232,240,.95)';
  const sunG = (cx, cy, r) => `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${sun}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const x1 = cx + Math.cos(a * Math.PI / 180) * (r + 5), y1 = cy + Math.sin(a * Math.PI / 180) * (r + 5), x2 = cx + Math.cos(a * Math.PI / 180) * (r + 11), y2 = cy + Math.sin(a * Math.PI / 180) * (r + 11); return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${sun}" stroke-width="4" stroke-linecap="round"/>`; }).join('')}</g>`;
  const moon = (cx, cy, r) => `<path d="M${cx + r * .35} ${cy - r} a${r} ${r} 0 1 0 ${r * .65} ${r * 1.55} a${r * .8} ${r * .8} 0 0 1 -${r * .65} -${r * 1.55}z" fill="#F4EBC8"/>`;
  const cloud = (x, y, f) => `<path d="M${x + 14} ${y + 30} h40 a14 14 0 0 0 0 -28 a20 20 0 0 0 -38 -4 a13 13 0 0 0 -2 32z" fill="${f}"/>`;
  let g = '';
  if (k === 'clear') g = day ? sunG(40, 40, 15) : moon(40, 40, 18);
  else if (k === 'partly') g = (day ? sunG(30, 30, 12) : moon(30, 28, 14)) + cloud(14, 34, cl);
  else if (k === 'cloud') g = cloud(4, 22, cl2) + cloud(14, 34, cl);
  else if (k === 'fog') g = cloud(10, 14, cl) + [56, 64, 72].map((y, i) => `<line x1="${14 + i * 4}" y1="${y}" x2="${66 - i * 4}" y2="${y}" stroke="${cl}" stroke-width="4" stroke-linecap="round"/>`).join('');
  else if (k === 'rain') g = cloud(10, 10, cl) + [[26, 54], [40, 58], [54, 54]].map(([x, y]) => `<path d="M${x} ${y} l-4 10" stroke="#7DC4FF" stroke-width="4" stroke-linecap="round"/>`).join('');
  else if (k === 'snow') g = cloud(10, 10, cl) + [[26, 58], [40, 64], [54, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff"/>`).join('');
  else g = cloud(10, 10, cl) + `<path d="M42 50 l-8 14 h8 l-4 12 l12 -17 h-8 l5 -9z" fill="#FFD23F"/>`;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 80 80">${g}</svg>`;
}
function wxNow() {
  if (!WX || !WX.d || !WX.d.current) return null;
  const d = WX.d, c = d.current, idx = d.hourly.time.indexOf(c.time.slice(0, 13) + ':00');
  const start = Math.max(0, idx < 0 ? d.hourly.time.findIndex(t => t >= c.time) : idx);
  const hours = [];
  for (let i = start + 1; i < d.hourly.time.length && hours.length < 4; i += 2) hours.push({ t: d.hourly.time[i].slice(11, 16), temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i], p: d.hourly.precipitation_probability[i] });
  const di = Math.max(0, d.daily.time.indexOf(today()));
  return { temp: c.temperature_2m, feel: c.apparent_temperature, code: c.weather_code, day: !!c.is_day, wind: c.wind_speed_10m, hum: c.relative_humidity_2m, max: d.daily.temperature_2m_max[di], min: d.daily.temperature_2m_min[di], rain: d.daily.precipitation_probability_max[di], hours, tomorrow: d.daily.time[di + 1] ? { code: d.daily.weather_code[di + 1], max: d.daily.temperature_2m_max[di + 1], min: d.daily.temperature_2m_min[di + 1] } : null, stale: Date.now() - WX.ts > 3 * 3600000 };
}
const deg = v => Math.round(v) + '°';
function weatherTile() {
  const w = wxNow();
  if (!w) return `<div class="tile wx wx-cloud"><div class="t-h">Wetter</div><div class="wx-wait">Wetter wird geladen …</div></div>`;
  const k = wxKind(w.code);
  return `<div class="tile wx wx-${w.day ? k : 'night'}">
    <div class="wx-top"><div class="wx-ic">${wxIcon(w.code, w.day, 96)}</div>
      <div><div class="wx-temp">${deg(w.temp)}</div><div class="wx-txt">${esc(WXT[w.code] || '')}</div></div>
      <div class="wx-side"><div class="wx-loc">${esc(wxLoc().name)}${w.stale ? ' · nicht aktuell' : ''}</div><div><b>${deg(w.max)}</b> / ${deg(w.min)}</div><div>Gefühlt ${deg(w.feel)}</div><div>Regen ${w.rain != null ? w.rain : 0} %</div></div></div>
    <div class="wx-hours">${w.hours.map(h => `<div><span>${h.t}</span>${wxIcon(h.code, h.day, 34)}<b>${deg(h.temp)}</b><i>${h.p >= 30 ? h.p + ' %' : ''}</i></div>`).join('')}
      ${w.tomorrow ? `<div class="wx-tm"><span>Morgen</span>${wxIcon(w.tomorrow.code, 1, 34)}<b>${deg(w.tomorrow.max)}</b><i>bis ${deg(w.tomorrow.min)}</i></div>` : ''}</div></div>`;
}

// ---------- SCA-Flotte live (adsb.lol, ungefiltert) ----------
const FLEET = ['D-CAFE', 'D-CNNN', 'D-CWAG', 'D-CSCB', 'D-CSGD', 'D-CHDJ'];
// Transponder-Adressen (hexdb.io), damit auch Jets ohne aktuelles Signal ihren letzten Standort bekommen
const FLEET_HEX = { 'D-CAFE': '3cc086', 'D-CNNN': '3ce3b3', 'D-CWAG': '3cfa1e', 'D-CSCB': '3cefbd', 'D-CSGD': '3cf027', 'D-CHDJ': '3cd2d3' };
const APS = { EDRY: [49.3069, 8.4514], EDDK: [50.8659, 7.1427], EDDG: [52.1346, 7.6848], EDDH: [53.6304, 9.9882], EDDM: [48.3538, 11.7861], EDDF: [50.0333, 8.5706], EDDL: [51.2895, 6.7668], EDDS: [48.6899, 9.2220], EDDB: [52.3667, 13.5033], EDDP: [51.4239, 12.2364], EDDN: [49.4987, 11.0669], EDFH: [49.9487, 7.2639], EDSB: [48.7794, 8.0805], EDDV: [52.4611, 9.6850], EDDW: [53.0475, 8.7867], EDNY: [47.6713, 9.5115], EDJA: [47.9888, 10.2395], EDFE: [49.9607, 8.6436], EDFM: [49.4727, 8.5143], EDTY: [49.1181, 9.7839], EDMA: [48.4252, 10.9317], EDXW: [54.9132, 8.3405], EDHL: [53.8054, 10.7192], ETNL: [53.9182, 12.2783],
  LOWW: [48.1103, 16.5697], LOWS: [47.7933, 13.0043], LOWI: [47.2602, 11.3439], LOWG: [46.9911, 15.4396], LOWL: [48.2332, 14.1875], LFPB: [48.9694, 2.4414], LFPG: [49.0097, 2.5479], LFMN: [43.6584, 7.2159], LFML: [43.4393, 5.2214], LFMD: [43.5420, 6.9535], LFTZ: [43.2050, 6.4820], LFLB: [45.6380, 5.8802], LFLL: [45.7256, 5.0811], LFBD: [44.8283, -0.7156], LFSB: [47.5896, 7.5299], LFKJ: [41.9236, 8.8029], LFLS: [45.3629, 5.3294], LFPO: [48.7233, 2.3794], LFST: [48.5383, 7.6282],
  LEPA: [39.5517, 2.7388], LEIB: [38.8729, 1.3731], LEBL: [41.2971, 2.0785], LEMD: [40.4719, -3.5626], LEMG: [36.6749, -4.4991], LEGE: [41.9010, 2.7605], LEAL: [38.2822, -0.5582], LEMH: [39.8626, 4.2186], LPPT: [38.7742, -9.1342], LPFR: [37.0144, -7.9659], LPPR: [41.2481, -8.6814],
  EGKB: [51.3308, 0.0325], EGGW: [51.8747, -0.3683], EGLF: [51.2758, -0.7763], EGLC: [51.5053, 0.0553], EGLL: [51.4700, -0.4543], EGSS: [51.8850, 0.2350], EGPH: [55.9500, -3.3725], EGCC: [53.3537, -2.2750], EGJJ: [49.2079, -2.1955],
  LSGG: [46.2381, 6.1090], LSZH: [47.4647, 8.5492], LSZA: [46.0040, 8.9106], LSGS: [46.2196, 7.3268], LSZS: [46.5341, 9.8841], LIML: [45.4451, 9.2767], LIMC: [45.6306, 8.7281], LIRA: [41.7994, 12.5949], LIRF: [41.8003, 12.2389], LIPZ: [45.5053, 12.3519], LIRQ: [43.8100, 11.2051], LIEO: [40.8987, 9.5176], LICJ: [38.1824, 13.0910], LIMJ: [44.4133, 8.8375], LIPE: [44.5354, 11.2887], LIRN: [40.8860, 14.2908],
  EHAM: [52.3105, 4.7683], EHRD: [51.9569, 4.4372], EBBR: [50.9010, 4.4844], EBAW: [51.1894, 4.4603], ELLX: [49.6233, 6.2044], LKPR: [50.1008, 14.2600], EPWA: [52.1657, 20.9671], LHBP: [47.4298, 19.2611], LZIB: [48.1702, 17.2127], LJLJ: [46.2237, 14.4576], LDZA: [45.7429, 16.0688], LDSP: [43.5389, 16.2980], LDDU: [42.5614, 18.2682], LGAV: [37.9364, 23.9445], LGMK: [37.4351, 25.3481], LGIR: [35.3397, 25.1803], LGKR: [39.6019, 19.9117], LTFM: [41.2753, 28.7519], LTBA: [40.9769, 28.8146], LTAI: [36.8987, 30.8005], LTFE: [37.2506, 27.6643], LMML: [35.8575, 14.4775], LCLK: [34.8751, 33.6249],
  ENGM: [60.1939, 11.1004], EKCH: [55.6180, 12.6560], ESSA: [59.6519, 17.9186], EFHK: [60.3172, 24.9633], EIDW: [53.4213, -6.2701], LROP: [44.5711, 26.0850], LBSF: [42.6952, 23.4062], LYBE: [44.8184, 20.3091], GMMX: [31.6069, -8.0363], DTTA: [36.8510, 10.2272] };
let FL = LS.get('fleet', {}), flBusy = false, flTs = 0, flErr = '';
const httpCbs = {};
window.__httpCb = (id, st, text) => { const f = httpCbs[id]; delete httpCbs[id]; if (f) f(st, text); };
// Anfragen: in der Android-App über die Brücke (ohne CORS, auch Heimnetz), sonst fetch
function http(url, opt = {}) {
  const method = opt.method || 'GET', headers = opt.headers || {}, body = opt.body || '', b64 = !!opt.b64;
  if (AND && AND.request) return new Promise((res, rej) => {
    const id = 'h' + Date.now() + Math.random().toString(16).slice(2);
    httpCbs[id] = (st, text) => (st >= 200 && st < 300) ? res(text) : rej(Object.assign(new Error('HTTP ' + st), { status: st }));
    AND.request(id, method, url, JSON.stringify(headers), body, b64);
    setTimeout(() => { if (httpCbs[id]) { delete httpCbs[id]; rej(new Error('timeout')); } }, 25000);
  });
  if (AND && AND.httpGet && method === 'GET' && !b64 && !Object.keys(headers).length) return new Promise((res, rej) => {
    const id = 'h' + Date.now() + Math.random().toString(16).slice(2);
    httpCbs[id] = (st, text) => (st >= 200 && st < 300) ? res(text) : rej(new Error('HTTP ' + st));
    AND.httpGet(id, url);
    setTimeout(() => { if (httpCbs[id]) { delete httpCbs[id]; rej(new Error('timeout')); } }, 25000);
  });
  return fetch(url, { method, headers, body: method === 'GET' ? undefined : body }).then(async r => {
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
    if (!b64) return r.text();
    const buf = new Uint8Array(await r.arrayBuffer()); let s2 = ''; for (let i = 0; i < buf.length; i += 8192) s2 += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return btoa(s2);
  });
}
const getJSON = (url, opt) => http(url, opt).then(t => JSON.parse(t));
function km(a, b, c, d) { const R = 6371, x = (d - b) * Math.PI / 180 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * Math.PI / 180; return R * Math.sqrt(x * x + y * y); }
function nearAp(lat, lon) { let best = null, bd = 1e9; for (const k in APS) { const d = km(lat, lon, APS[k][0], APS[k][1]); if (d < bd) { bd = d; best = k; } } return { ap: best, d: bd }; }
// SCA-Sammeldienst (Cloudflare Worker aus dem Projekt SCA Fleet Monitor): kennt jeden Jet seit 1.1.2026,
// auch mit ausgeschaltetem Transponder. Schlüssel bleibt nur auf diesem Gerät (nicht über Todoist geteilt).
const FM_DEF = { url: 'https://sca-fleet-monitor.kunza1986.workers.dev', key: '' };
const fmCfg = () => Object.assign({}, FM_DEF, LS.get('fm', {}));
let flSrc = '', fmErr = '', fmPoll = 0;
const apAdd = k => { if (k && !APS[k] && typeof AIRPORTS !== 'undefined' && AIRPORTS[k]) APS[k] = AIRPORTS[k].slice(0, 2); return !!(k && APS[k]); };
function fmHost(u) { try { return new URL(u).host; } catch (e) { return ''; } }
async function fmGet(path, c) {
  c = c || fmCfg();
  if (AND && AND.allowHost) AND.allowHost(fmHost(c.url));
  return getJSON(c.url.replace(/\/+$/, '') + path, { headers: { Authorization: 'Bearer ' + c.key } });
}
async function fmStatus(c) {
  c = c || fmCfg();
  if (AND && AND.allowHost) AND.allowHost(fmHost(c.url));
  return getJSON(c.url.replace(/\/+$/, '') + '/api/status', { headers: { Authorization: 'Bearer ' + c.key } });
}
function fmApply(j) {
  const now_ = Date.now(), next = {};
  for (const t of (j.tails || [])) {
    if (!FLEET.includes(t.reg) || t.lat == null) continue;
    const f = t.flight;
    [t.ap, f && f.org, f && f.dst].forEach(apAdd);
    next[t.reg] = { hex: t.hex || FLEET_HEX[t.reg] || '', lat: t.lat, lon: t.lon, alt: +t.alt || 0, gs: +t.gs || 0, vr: +t.vr || 0, trk: +t.trk || 0, cs: t.cs || '', ts: +t.ts || 0,
      ground: !!t.ground && !f, ap: t.ap || '', since: +t.since || +t.ts || 0,
      org: f ? f.org || '' : '', dst: f ? f.dst || '' : '', dstSrc: f ? f.dstSrc || '' : '', dep: f ? +f.off || 0 : 0, eta: f ? +f.eta || 0 : 0,
      flown: f ? (+f.dist || 0) * 1.852 : 0, fm: true };
  }
  FL = next; fmPoll = +j.lastPoll || now_;
}
async function loadFleet(force) {
  if (flBusy || (!force && Date.now() - flTs < 50000)) return;
  flBusy = true; flTs = Date.now();
  if (fmCfg().key) {
    try {
      fmApply(await fmStatus());
      flSrc = 'fm'; fmErr = ''; flErr = '';
      loadFleetHist();
      if (Date.now() - fmPoll > 15 * 60000) flErr = 'Sammeldienst seit ' + hm(new Date(fmPoll)) + ' ohne neue Daten';
      LS.set('fleet', FL); flBusy = false;
      if (S.hub) renderHub();
      return;
    } catch (e) { fmErr = e.status === 401 ? 'Schlüssel passt nicht' : 'nicht erreichbar'; }
  }
  flSrc = 'adsb';
  try {
    const j = await getJSON('https://api.adsb.lol/v2/type/C56X');
    const now_ = Date.now();
    const want = new Set(FLEET.map(r => r.replace('-', '')));
    for (const a of (j.ac || [])) {
      const reg = String(a.r || '').toUpperCase().replace('-', '');
      if (!want.has(reg) || a.lat == null) continue;
      const R = FLEET.find(x => x.replace('-', '') === reg);
      const alt = a.alt_baro === 'ground' ? 0 : (+a.alt_baro || +a.alt_geom || 0);
      const ts = now_ - 1000 * (+a.seen_pos || +a.seen || 0);
      const old = FL[R];
      const na = nearAp(a.lat, a.lon);
      const ground = a.alt_baro === 'ground' || (alt < 1500 && (+a.gs || 0) < 60);
      const startedNow = !ground && (!old || old.ground || Date.now() - old.ts > 30 * 60000);
      FL[R] = { hex: String(a.hex || ''), lat: a.lat, lon: a.lon, alt, gs: +a.gs || 0, vr: +a.baro_rate || +a.geom_rate || 0, trk: +a.track || +a.true_heading || 0, cs: String(a.flight || '').trim(), ts, ground, ap: na.d < 15 ? na.ap : '',
        org: startedNow ? (old && old.ground && old.ap ? old.ap : '') : (old && old.org) || '', orgTs: startedNow ? (old && old.ground ? old.ts : 0) : (old && old.orgTs) || 0, dst: startedNow ? '' : (old && old.dst) || '', dstSrc: startedNow ? '' : (old && old.dstSrc) || '',
        dep: startedNow ? (old && old.ground ? old.ts : 0) : (old && old.dep) || 0, flown: startedNow ? 0 : (old && old.flown) || 0, traceTry: startedNow ? 0 : (old && old.traceTry) || 0, routeTry: startedNow ? 0 : (old && old.routeTry) || 0,
        since: ground ? (old && old.ground && old.ap === (na.d < 15 ? na.ap : '') ? old.since : ts) : (old && !old.ground ? old.since : ts) };
      if (old && !ground && !startedNow && old.lat != null) FL[R].flown += km(old.lat, old.lon, a.lat, a.lon);
    }
    LS.set('fleet', FL); flErr = '';
    await enrichFlights();
    await lastKnown();
    LS.set('fleet', FL);
  } catch (e) { flErr = 'Flugdaten nicht erreichbar'; }
  flBusy = false;
  if (S.hub) renderHub();
}
// Letzter bekannter Standort aus dem Verlauf (heute, sonst bis 7 Tage zurück)
async function lastKnown() {
  for (const r of FLEET) {
    const f = FL[r];
    if (f && Date.now() - f.ts < 3 * 3600000) continue;
    const HT = LS.get('fleet-ht', {});
    if (HT[r] && Date.now() - HT[r] < 45 * 60000) continue;
    HT[r] = Date.now(); LS.set('fleet-ht', HT);
    const hx = FLEET_HEX[r]; if (!hx) continue;
    const mark = FL[r] = f || { lat: null, lon: null, ts: 0, ground: true };
    const urls = [`https://globe.adsb.lol/data/traces/${hx.slice(-2)}/trace_full_${hx}.json`];
    for (let d = 1; d <= 7; d++) { const x = new Date(Date.now() - d * 86400000); urls.push(`https://globe.adsb.lol/globe_history/${x.getUTCFullYear()}/${pad(x.getUTCMonth() + 1)}/${pad(x.getUTCDate())}/traces/${hx.slice(-2)}/trace_full_${hx}.json`); }
    for (const u of urls) {
      let t; try { t = await getJSON(u); } catch (e) { continue; }
      const tr = (t && t.trace) || []; if (!tr.length) continue;
      const e = tr[tr.length - 1];
      const ts = Math.round(((t.timestamp || 0) + (+e[0] || 0)) * 1000);
      if (mark.ts && ts <= mark.ts) break;
      const alt = e[3] === 'ground' ? 0 : (+e[3] || 0);
      const na = nearAp(e[1], e[2]);
      const ground = e[3] === 'ground' || (alt < 3000 && na.d < 25) || (alt < 6000 && na.d < 40);
      Object.assign(mark, { hex: hx, lat: ground && na.d < 40 ? APS[na.ap][0] : e[1], lon: ground && na.d < 40 ? APS[na.ap][1] : e[2], alt, gs: 0, ts, ground, ap: na.d < 40 ? na.ap : '', since: ts, hist: true });
      break;
    }
    if (mark.lat == null) delete FL[r];
  }
  LS.set('fleet', FL);
}
// Abflugort aus dem Tagesverlauf (Trace), Ziel aus der Routendatenbank oder dem Sinkflug
async function enrichFlights() {
  for (const r of FLEET) {
    const f = FL[r];
    if (!f || f.ground || Date.now() - f.ts > 4 * 60000) continue;
    if ((!f.org || !f.dep) && f.hex && Date.now() - (f.traceTry || 0) > 10 * 60000) {
      f.traceTry = Date.now();
      try {
        const hx = f.hex.toLowerCase();
        const t = await getJSON(`https://globe.adsb.lol/data/traces/${hx.slice(-2)}/trace_full_${hx}.json`);
        const tr = t.trace || [];
        let gi = -1;
        for (let i = tr.length - 1; i >= 0; i--) { const e = tr[i]; if (e[3] === 'ground' || ((+e[3] || 0) < 800 && (+e[4] || 0) < 70)) { gi = i; break; } }
        const pt = tr[gi >= 0 ? gi : 0];
        if (pt) {
          const na = nearAp(pt[1], pt[2]);
          if (na.d < 25) f.org = na.ap;
          f.dep = Math.round(((t.timestamp || 0) + (+pt[0] || 0)) * 1000) || f.dep;
          let d = 0; for (let i = Math.max(gi, 0) + 1; i < tr.length; i++) d += km(tr[i - 1][1], tr[i - 1][2], tr[i][1], tr[i][2]);
          if (d) f.flown = d;
        }
      } catch (e) { }
    }
    if (!f.dst && f.cs && Date.now() - (f.routeTry || 0) > 15 * 60000) {
      f.routeTry = Date.now();
      try {
        const res = await getJSON('https://api.adsb.lol/api/0/routeset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planes: [{ callsign: f.cs, lat: f.lat, lng: f.lon }] }) });
        const rt = Array.isArray(res) ? res[0] : null;
        if (rt && rt.plausible && rt.airport_codes && rt.airport_codes !== 'unknown') {
          const codes = String(rt.airport_codes).split('-'); const last = codes[codes.length - 1];
          if (APS[last] || (rt._airports && rt._airports.length)) {
            const ap = (rt._airports || []).find(x => x.icao === last);
            if (!APS[last] && ap) APS[last] = [ap.lat, ap.lon];
            if (APS[last]) { f.dst = last; f.dstSrc = 'route'; if (!f.org && APS[codes[0]]) f.org = codes[0]; }
          }
        }
      } catch (e) { }
    }
    // Sinkflug: nächstgelegener Flughafen voraus
    if ((!f.dst || f.dstSrc === 'sink') && f.alt < 16000 && f.vr < -400) {
      let best = null, bd = 1e9;
      for (const k in APS) {
        const d = km(f.lat, f.lon, APS[k][0], APS[k][1]); if (d > 160) continue;
        const brg = (Math.atan2((APS[k][1] - f.lon) * Math.cos(f.lat * Math.PI / 180), APS[k][0] - f.lat) * 180 / Math.PI + 360) % 360;
        const diff = Math.abs(((brg - f.trk) + 540) % 360 - 180);
        if (diff < 50 && d < bd) { bd = d; best = k; }
      }
      if (best) { f.dst = best; f.dstSrc = 'sink'; }
    }
  }
}
// Zustand je Jet: live in der Luft, am Boden (zuletzt gesehen), unbekannt
// Ziel schätzen wie im Fleet Monitor: Flughäfen voraus im Kurs (±28°), in Reichweite, gewichtet nach SCA-Flügen
const SCA_HOT = ['EDRY', 'EDDH', 'EGKB', 'LEPA', 'LFMN', 'LOWW'];
let FHIST = null, fhTs = 0;
async function loadFleetHist() {
  const c = fmCfg();
  if (!c.key || Date.now() - fhTs < (FHIST ? 6 * 3600000 : 10 * 60000)) return;
  fhTs = Date.now();
  try {
    const r = await fmGet('/api/flights?from=' + (Date.now() - 365 * 86400000));
    FHIST = (r.flights || []).filter(f => f.dst).map(f => ({ org: f.org || '', dst: f.dst }));
  } catch (e) { }
}
const PD = {};
function guessDest(f) {
  if (typeof AIRPORTS === 'undefined' || f.lat == null || !f.gs) return null;
  const key = [Math.round(f.lat * 20), Math.round(f.lon * 20), Math.round((f.trk || 0) / 5), f.org, FHIST ? FHIST.length : 0].join('|');
  if (PD[f.hex || ''] && PD[f.hex || ''].key === key) return PD[f.hex || ''].g;
  const range = Math.max(250, 1750 - (f.flown || 0) / 1.852);
  const cnt = {}, route = {};
  for (const h of FHIST || []) { cnt[h.dst] = (cnt[h.dst] || 0) + 1; if (f.org && h.org === f.org) route[h.dst] = (route[h.dst] || 0) + 1; }
  const out = [];
  for (const k in AIRPORTS) {
    const A = AIRPORTS[k], used = cnt[k] || 0;
    if (!used && A[4] < 3 && !SCA_HOT.includes(k)) continue;
    const dnm = km(f.lat, f.lon, A[0], A[1]) / 1.852;
    if (dnm < 25 || dnm > range) continue;
    const b = bearing(f.lat, f.lon, A[0], A[1]), diff = Math.abs(((b - (f.trk || 0)) + 540) % 360 - 180);
    if (diff > 28) continue;
    out.push({ icao: k, score: (used + 4 * (route[k] || 0) + (SCA_HOT.includes(k) ? 2 : 0) + .3) * Math.cos(diff * Math.PI / 180) ** 3 / (1 + dnm / 1500) });
  }
  out.sort((a, b) => b.score - a.score);
  const sum = out.slice(0, 3).reduce((s2, o) => s2 + o.score, 0) || 1;
  const g = out.length ? { icao: out[0].icao, p: out[0].score / sum } : null;
  PD[f.hex || ''] = { key, g };
  return g;
}
function bearing(la1, lo1, la2, lo2) {
  const r = Math.PI / 180, y = Math.sin((lo2 - lo1) * r) * Math.cos(la2 * r), x = Math.cos(la1 * r) * Math.sin(la2 * r) - Math.sin(la1 * r) * Math.cos(la2 * r) * Math.cos((lo2 - lo1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function fleetState(reg) {
  const f = FL[reg];
  if (!f || f.lat == null) return { k: 'none', txt: 'Noch keine Position' };
  const age = Date.now() - f.ts;
  const live = age < 4 * 60000;
  if (live && !f.ground) {
    const o = { k: 'air', f, txt: `FL${String(Math.round(f.alt / 100)).padStart(3, '0')} · ${Math.round(f.gs)} kt`, sub: f.cs && f.cs !== reg.replace('-', '') ? f.cs : '', org: f.org, dst: f.dst };
    if (!f.dst) { const g = guessDest(f); if (g && apAdd(g.icao)) { o.dst = g.icao; o.guess = true; } }
    if (f.org) apAdd(f.org);
    if (o.dst && APS[o.dst]) {
      const rest = km(f.lat, f.lon, APS[o.dst][0], APS[o.dst][1]);
      const total = f.org && APS[f.org] ? Math.max(rest, km(APS[f.org][0], APS[f.org][1], APS[o.dst][0], APS[o.dst][1])) : 0;
      const flown = total ? Math.max(0, total - rest) : f.flown;
      o.pct = total ? Math.min(.99, Math.max(.01, flown / (flown + rest))) : (f.flown ? Math.min(.99, f.flown / (f.flown + rest)) : null);
      o.eta = f.gs > 60 ? new Date(Date.now() + (rest / (f.gs * 1.852)) * 3600000 + (f.alt > 10000 ? 6 * 60000 : 0)) : null;
      if (f.eta && f.eta > Date.now() && !o.guess) o.eta = new Date(f.eta);
      o.rest = rest;
    }
    else if (f.eta && f.eta > Date.now()) o.eta = new Date(f.eta);
    return o;
  }
  // nicht mehr gesehen: wenn tief bei einem Flughafen, dort gelandet
  const na = nearAp(f.lat, f.lon);
  if (f.ground || (f.alt < 6000 && na.d < 40)) return { k: 'gnd', f, ap: f.ap || (na.d < 40 ? na.ap : ''), txt: (f.ap || (na.d < 40 ? na.ap : '')) || 'am Boden', since: f.ground ? f.since : f.ts };
  return { k: 'lost', f, txt: 'Signal weg ' + hm(new Date(f.ts)), ap: na.d < 150 ? na.ap : '' };
}
// Karte: Web-Mercator wie in KARTE (0,1°)
const MY = lat => -10 * (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
function fleetMap(w, h, compact) {
  const pts = FLEET.map(r => FL[r]).filter(Boolean).map(f => [f.lon * 10, MY(f.lat)]);
  pts.push([APS.EDRY[1] * 10, MY(APS.EDRY[0])]);
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  // Mindestausschnitt etwa 900 km, Rand 18 %
  const minW = 110;
  let cw = Math.max(x1 - x0, minW), ch = Math.max(y1 - y0, minW * h / w);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (cw / ch < w / h) cw = ch * w / h; else ch = cw * h / w;
  cw *= 1.36; ch *= 1.36;
  const vb = [cx - cw / 2, cy - ch / 2 - ch * .07, cw, ch]; // etwas Luft oben für die Überschrift
  const sc = cw / w; // Karteneinheiten pro Pixel
  const plane = (x, y, rot, live) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${(sc * 1.15).toFixed(3)})"><path d="M0-13 C1.4-13 2-11 2-9 V-3 L12 3 V6 L2 3 V9 L5 11.5 V13.5 L0 12 L-5 13.5 V11.5 L-2 9 V3 L-12 6 V3 L-2-3 V-9 C-2-11-1.4-13 0-13Z" fill="${live ? '#FFFFFF' : '#9FB4D3'}" stroke="#0B1B33" stroke-width="1.2"/></g>`;
  let marks = '', labels = '';
  // Flughäfen mit Jets am Boden zusammenfassen
  const ground = {};
  for (const r of FLEET) {
    const st = fleetState(r); if (!st.f) continue;
    const x = st.f.lon * 10, y = MY(st.f.lat);
    if (st.k === 'air') {
      marks += plane(x, y, Math.round(st.f.trk), true);
      labels += compact ? `<text x="${(x + 12 * sc).toFixed(1)}" y="${(y + 4 * sc).toFixed(1)}" font-size="${(12 * sc).toFixed(2)}" class="fl-lab">${r.slice(2)}</text>` : `<text x="${(x + 14 * sc).toFixed(1)}" y="${(y - 6 * sc).toFixed(1)}" font-size="${(13 * sc).toFixed(2)}" class="fl-lab">${r.slice(2)}</text><text x="${(x + 14 * sc).toFixed(1)}" y="${(y + 9 * sc).toFixed(1)}" font-size="${(11 * sc).toFixed(2)}" class="fl-sub">FL${String(Math.round(st.f.alt / 100)).padStart(3, '0')}</text>`;
    } else {
      const k = st.ap || r;
      const ap = st.ap && APS[st.ap];
      (ground[k] = ground[k] || { x: ap ? ap[1] * 10 : x, y: ap ? MY(ap[0]) : y, regs: [], ap: st.ap }).regs.push(r.slice(2));
    }
  }
  for (const k in ground) {
    const g = ground[k];
    marks += `<circle cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${(7 * sc).toFixed(2)}" class="fl-gnd"/><text x="${g.x.toFixed(1)}" y="${(g.y + 3.6 * sc).toFixed(1)}" font-size="${(9 * sc).toFixed(2)}" text-anchor="middle" class="fl-n">${g.regs.length}</text>`;
    if (!compact) labels += `<text x="${(g.x + 11 * sc).toFixed(1)}" y="${(g.y - 2 * sc).toFixed(1)}" font-size="${(12.5 * sc).toFixed(2)}" class="fl-lab">${esc(g.ap || '')}</text><text x="${(g.x + 11 * sc).toFixed(1)}" y="${(g.y + 11 * sc).toFixed(1)}" font-size="${(10.5 * sc).toFixed(2)}" class="fl-sub">${esc(g.regs.join(' · '))}</text>`;
  }
  const ed = [APS.EDRY[1] * 10, MY(APS.EDRY[0])];
  const home = `<rect x="${(ed[0] - 4 * sc).toFixed(1)}" y="${(ed[1] - 4 * sc).toFixed(1)}" width="${(8 * sc).toFixed(2)}" height="${(8 * sc).toFixed(2)}" transform="rotate(45 ${ed[0].toFixed(1)} ${ed[1].toFixed(1)})" class="fl-home"/>`;
  return `<svg class="fl-map" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid slice"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" class="fl-sea"/>
    <path d="${KARTE.land}" class="fl-land"/><path d="${KARTE.grenzen}" class="fl-bord" vector-effect="non-scaling-stroke"/>${home}${marks}${labels}</svg>`;
}
function fleetTile() {
  loadFleet();
  const st = Object.fromEntries(FLEET.map(r => [r, fleetState(r)]));
  const air = FLEET.filter(r => st[r].k === 'air');
  const cards = air.map(r => {
    const x = st[r];
    const pc = x.pct != null ? Math.round(x.pct * 100) : null;
    const route = `<span class="jc-ap">${esc(x.org || '····')}</span><span class="jc-line"><i style="width:${pc != null ? pc : 0}%"></i><em style="left:${pc != null ? pc : 50}%">${PLANE_MINI}</em></span><span class="jc-ap ${x.guess ? 'gs' : ''}">${esc(x.dst || '····')}${x.guess ? '?' : ''}</span>`;
    const info = [x.txt, x.eta ? (x.guess ? 'etwa ' : 'an ') + hm(x.eta) : (x.f.dep ? 'seit ' + dur(Date.now() - x.f.dep) : '')].filter(Boolean).join(' · ');
    const cities = x.org || x.dst ? `<div class="jc-cities"><span>${esc(x.org ? skyCity(x.org) : 'Start unbekannt')}</span><span class="${x.guess || x.f.dstSrc === 'sink' ? 'gs' : ''}">${x.dst ? (x.guess || x.f.dstSrc === 'sink' ? 'vermutlich ' : '') + esc(skyCity(x.dst)) : 'Ziel unbekannt'}</span></div>` : '';
    return `<div class="jc air"><div class="jc-top"><b class="jc-reg">${r}</b>${pc != null ? `<span class="jc-pc">${x.guess ? '~' : ''}${pc} %</span>` : ''}</div><div class="jc-route">${route}</div>${cities}<div class="jc-info">${esc(info)}</div></div>`;
  }).join('');
  const byAp = {};
  FLEET.filter(r => st[r].k === 'gnd').forEach(r => (byAp[st[r].ap || '–'] = byAp[st[r].ap || '–'] || []).push(r.slice(2)));
  const lost = FLEET.filter(r => st[r].k === 'lost'), none = FLEET.filter(r => st[r].k === 'none');
  const gndRows = Object.keys(byAp).sort((a, b) => (a === 'EDRY' ? -1 : b === 'EDRY' ? 1 : a.localeCompare(b))).map(ap => `<div class="fg-r"><b>${esc(ap)}</b><span>${byAp[ap].join(' · ')}</span></div>`).join('');
  const gnd = (gndRows ? `<div class="fg-h">Am Boden</div>${gndRows}` : '')
    + (lost.length ? `<div class="fg-h">Signal weg</div><div class="fg-l lost">${lost.map(r => esc(r.slice(2)) + (st[r].ap ? ' <small>bei ' + esc(st[r].ap) + '</small>' : '')).join(' · ')}</div>` : '')
    + (none.length ? `<div class="fg-h">Noch keine Position</div><div class="fg-l none">${none.map(r => r.slice(2)).join(' · ')}</div>` : '');
  const nGnd = Object.values(byAp).reduce((a, b) => a + b.length, 0);
  const cnt = air.length ? `${air.length} in der Luft` : nGnd === FLEET.length ? 'alle am Boden' : nGnd ? `${nGnd} am Boden` : 'warte auf Daten';
  return `<div class="tile fleet"><div class="fl-mapbox">${fleetMap(380, 110, true)}<div class="fl-head"><div class="t-h">SCA-Flotte</div><div class="fl-cnt">${cnt}</div></div></div>
    <div class="fl-cards">${cards}${gnd ? `<div class="fg">${gnd}</div>` : ''}</div>
    ${flErr || fmErr ? `<div class="fl-foot">${esc([fmErr ? 'Sammeldienst ' + fmErr + ' · Ersatz adsb.lol' : '', flErr].filter(Boolean).join(' · '))}</div>` : ''}</div>`;
}
const PLANE_MINI = `<svg width="16" height="16" viewBox="-14 -14 28 28"><path transform="rotate(90)" d="M0-13 C1.4-13 2-11 2-9 V-3 L12 3 V6 L2 3 V9 L5 11.5 V13.5 L0 12 L-5 13.5 V11.5 L-2 9 V3 L-12 6 V3 L-2-3 V-9 C-2-11-1.4-13 0-13Z" fill="#fff"/></svg>`;
const dur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? Math.floor(m / 60) + ':' + pad(m % 60) + ' h' : m + ' min'; };

// ---------- Über uns: Flugzeuge über dem Haus (adsb.lol, Umkreis 15 NM ≈ 28 km um den Wetter-Ort) ----------
const SKY_R = 15, SKY_KM = SKY_R * 1.852;
let SKY = LS.get('sky', { ac: [], ts: 0 }); SKY.err = ''; SKY.busy = false; SKY.try = 0; SKY.sel = ''; SKY.selTs = 0; SKY.rt = {}; SKY.trail = {};
// ICAO-Rufzeichen-Präfix → Betreiber (häufig über dem Saarland)
const AIRL = { DLH: 'Lufthansa', CLH: 'Lufthansa CityLine', LHX: 'Lufthansa City', GEC: 'Lufthansa Cargo', BOX: 'AeroLogic', DLA: 'Air Dolomiti', EWG: 'Eurowings', EWE: 'Eurowings Europe', OCN: 'Discover', CFG: 'Condor', TUI: 'TUIfly', TFL: 'TUI', BCS: 'DHL', DHK: 'DHL', DHX: 'DHL', SXS: 'SunExpress', MBU: 'Marabu', RYR: 'Ryanair', RUK: 'Ryanair', MAY: 'Malta Air', LDM: 'Lauda', EZY: 'easyJet', EJU: 'easyJet', EZS: 'easyJet', WZZ: 'Wizz Air', WMT: 'Wizz Air', BAW: 'British Airways', SHT: 'British Airways', VIR: 'Virgin Atlantic', AFR: 'Air France', HOP: 'Air France Hop', TVF: 'Transavia', TRA: 'Transavia', KLM: 'KLM', SWR: 'Swiss', EDW: 'Edelweiss', AUA: 'Austrian', BEL: 'Brussels Airlines', LGL: 'Luxair', CLX: 'Cargolux', IBE: 'Iberia', IBS: 'Iberia Express', VLG: 'Vueling', AEA: 'Air Europa', TAP: 'TAP Air Portugal', ITY: 'ITA Airways', AEE: 'Aegean', THY: 'Turkish Airlines', PGT: 'Pegasus', SAS: 'SAS', NOZ: 'Norwegian', NSZ: 'Norwegian', FIN: 'Finnair', ICE: 'Icelandair', LOT: 'LOT', CSA: 'Czech Airlines', TVS: 'Smartwings', BTI: 'airBaltic', ROT: 'Tarom', ASL: 'Air Serbia', CTN: 'Croatia Airlines', ELY: 'El Al', MSR: 'Egyptair', RAM: 'Royal Air Maroc', UAE: 'Emirates', QTR: 'Qatar Airways', ETD: 'Etihad', SVA: 'Saudia', GFA: 'Gulf Air', OMA: 'Oman Air', UAL: 'United', DAL: 'Delta', AAL: 'American', ACA: 'Air Canada', FDX: 'FedEx', UPS: 'UPS', ABR: 'ASL Airlines', SIA: 'Singapore Airlines', CPA: 'Cathay Pacific', CCA: 'Air China', CES: 'China Eastern', CSN: 'China Southern', KAL: 'Korean Air', AIC: 'Air India', ETH: 'Ethiopian', NJE: 'NetJets', JFA: 'Jet Fly', VJT: 'VistaJet', GAC: 'GlobeAir', RCH: 'US Air Force', SAM: 'US Air Force', CNV: 'US Navy', PAT: 'US Army', GAF: 'Luftwaffe', DCN: 'Flugbereitschaft', NATO: 'NATO', FAF: 'Französische Luftwaffe', BAF: 'Belgische Luftwaffe', NAF: 'Niederl. Luftwaffe', RRR: 'Royal Air Force', IAM: 'Ital. Luftwaffe', CHX: 'ADAC Luftrettung', DRF: 'DRF Luftrettung', SKQ: 'Silver Cloud Air' };
// ICAO-Typcode → Name
const TYPN = { A19N: 'Airbus A319neo', A319: 'Airbus A319', A320: 'Airbus A320', A20N: 'Airbus A320neo', A321: 'Airbus A321', A21N: 'Airbus A321neo', A318: 'Airbus A318', A332: 'Airbus A330-200', A333: 'Airbus A330-300', A338: 'Airbus A330-800', A339: 'Airbus A330-900', A343: 'Airbus A340-300', A346: 'Airbus A340-600', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000', A388: 'Airbus A380', BCS1: 'Airbus A220-100', BCS3: 'Airbus A220-300', A400: 'Airbus A400M', A306: 'Airbus A300', A310: 'Airbus A310', MRTT: 'Airbus A330 MRTT',
  B734: 'Boeing 737-400', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900', B37M: 'Boeing 737 MAX 7', B38M: 'Boeing 737 MAX 8', B39M: 'Boeing 737 MAX 9', B752: 'Boeing 757', B763: 'Boeing 767', B764: 'Boeing 767-400', B772: 'Boeing 777-200', B77L: 'Boeing 777-200LR', B77W: 'Boeing 777-300ER', B778: 'Boeing 777-8', B779: 'Boeing 777-9', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10', B744: 'Boeing 747-400', B748: 'Boeing 747-8', B74F: 'Boeing 747 Frachter',
  E170: 'Embraer 170', E75L: 'Embraer 175', E190: 'Embraer 190', E195: 'Embraer 195', E290: 'Embraer E190-E2', E295: 'Embraer E195-E2', CRJ7: 'Bombardier CRJ700', CRJ9: 'Bombardier CRJ900', CRJX: 'Bombardier CRJ1000', DH8D: 'Dash 8-400', AT72: 'ATR 72', AT75: 'ATR 72-500', AT76: 'ATR 72-600', AT45: 'ATR 42', SF34: 'Saab 340',
  C56X: 'Citation XLS', C560: 'Citation V', C25A: 'Citation CJ2', C25B: 'Citation CJ3', C25C: 'Citation CJ4', C525: 'Citation CJ', C68A: 'Citation Latitude', C700: 'Citation Longitude', C750: 'Citation X', E55P: 'Phenom 300', E50P: 'Phenom 100', E545: 'Praetor 500', E550: 'Praetor 600', LJ45: 'Learjet 45', LJ75: 'Learjet 75', PC24: 'Pilatus PC-24', PC12: 'Pilatus PC-12', CL30: 'Challenger 300', CL35: 'Challenger 350', CL60: 'Challenger 600', GL5T: 'Global 5000', GLEX: 'Global Express', GL7T: 'Global 7500', GLF4: 'Gulfstream G450', GLF5: 'Gulfstream G550', GLF6: 'Gulfstream G650', G280: 'Gulfstream G280', F2TH: 'Falcon 2000', FA7X: 'Falcon 7X', FA8X: 'Falcon 8X', F900: 'Falcon 900', H25B: 'Hawker 800', BE20: 'King Air 200', B350: 'King Air 350', TBM9: 'TBM 900', P46T: 'Piper Meridian', C172: 'Cessna 172', C182: 'Cessna 182', SR22: 'Cirrus SR22', DA42: 'Diamond DA42', DA40: 'Diamond DA40', P28A: 'Piper Cherokee',
  C17: 'C-17 Globemaster', C130: 'C-130 Hercules', C30J: 'C-130J Hercules', K35R: 'KC-135 Tanker', KC46: 'KC-46 Pegasus', E3TF: 'AWACS', E3CF: 'AWACS', C5M: 'C-5 Galaxy', C2: 'C-2', P8: 'P-8 Poseidon', EUFI: 'Eurofighter', F16: 'F-16', F35: 'F-35', C295: 'Airbus C295', CN35: 'CASA 235', H64: 'AH-64 Apache', H60: 'Black Hawk', UH60: 'Black Hawk', EC35: 'Airbus H135', EC45: 'Airbus H145', H145: 'Airbus H145', EC30: 'Airbus H130', EC55: 'Airbus H155', A139: 'AW139', A169: 'AW169', R44: 'Robinson R44', NH90: 'NH90', CH47: 'Chinook' };
// Flughafen → deutscher Ortsname (sonst Ortsname aus der Flughafenliste)
const CITY = { EDDF: 'Frankfurt', EDDM: 'München', EDDB: 'Berlin', EDDS: 'Stuttgart', EDDN: 'Nürnberg', EDDR: 'Saarbrücken', EDFH: 'Hahn', EDDP: 'Leipzig', ETAR: 'Ramstein', ETAD: 'Spangdahlem', EDRZ: 'Zweibrücken', EDRY: 'Speyer', ELLX: 'Luxemburg', EBBR: 'Brüssel', EHAM: 'Amsterdam',
  LEPA: 'Mallorca', LEIB: 'Ibiza', LEMH: 'Menorca', GCTS: 'Teneriffa', GCXO: 'Teneriffa', GCLP: 'Gran Canaria', GCRR: 'Lanzarote', GCFV: 'Fuerteventura', GCLA: 'La Palma', LPMA: 'Madeira', LPFR: 'Faro', LPPT: 'Lissabon', LPPR: 'Porto', LEMD: 'Madrid', LEBL: 'Barcelona', LEMG: 'Málaga', LEAL: 'Alicante', LEZL: 'Sevilla', LEVC: 'Valencia', LEGE: 'Girona', LERS: 'Reus',
  LIML: 'Mailand', LIMC: 'Mailand', LIME: 'Bergamo', LIRF: 'Rom', LIRA: 'Rom', LIPZ: 'Venedig', LIRN: 'Neapel', LIRQ: 'Florenz', LICC: 'Catania', LICJ: 'Palermo', LIEO: 'Olbia', LIEE: 'Cagliari', LIBD: 'Bari', LIRP: 'Pisa',
  LGAV: 'Athen', LGIR: 'Kreta', LGSA: 'Kreta', LGRP: 'Rhodos', LGKR: 'Korfu', LGKO: 'Kos', LGTS: 'Thessaloniki', LGZA: 'Zakynthos', LGSR: 'Santorin', LGMK: 'Mykonos', LCLK: 'Zypern', LCPH: 'Paphos', LMML: 'Malta', LDSP: 'Split', LDDU: 'Dubrovnik', LDZA: 'Zagreb', LJLJ: 'Ljubljana',
  LTAI: 'Antalya', LTBJ: 'Izmir', LTFE: 'Bodrum', LTBS: 'Dalaman', LTFM: 'Istanbul', LTFJ: 'Istanbul', HEGN: 'Hurghada', HESH: 'Scharm el-Scheich', HEMA: 'Marsa Alam', HECA: 'Kairo', HELX: 'Luxor', GMMX: 'Marrakesch', GMAD: 'Agadir', DTTA: 'Tunis', DTNH: 'Tunesien', DTTJ: 'Djerba', LLBG: 'Tel Aviv', OJAI: 'Amman',
  LFPG: 'Paris', LFPO: 'Paris', LFPB: 'Paris', LFMN: 'Nizza', LFML: 'Marseille', LFLL: 'Lyon', LFSB: 'Basel', LFST: 'Straßburg', LFBD: 'Bordeaux', LFBO: 'Toulouse', LFKJ: 'Korsika', LSZH: 'Zürich', LSGG: 'Genf', LOWW: 'Wien', LOWS: 'Salzburg', LOWI: 'Innsbruck', LKPR: 'Prag', EPWA: 'Warschau', EPKK: 'Krakau', LHBP: 'Budapest', LROP: 'Bukarest', LBSF: 'Sofia', LBBG: 'Burgas', LBWN: 'Varna', LWSK: 'Skopje', LYBE: 'Belgrad',
  EGLL: 'London', EGKK: 'London', EGSS: 'London', EGGW: 'London', EGLC: 'London', EGKB: 'London', EGCC: 'Manchester', EGPH: 'Edinburgh', EIDW: 'Dublin', EKCH: 'Kopenhagen', ESSA: 'Stockholm', ENGM: 'Oslo', EFHK: 'Helsinki', BIKF: 'Reykjavík', UUEE: 'Moskau',
  OMDB: 'Dubai', OMDW: 'Dubai', OMAA: 'Abu Dhabi', OTHH: 'Doha', OEJN: 'Dschidda', OERK: 'Riad', OBBI: 'Bahrain', OOMS: 'Maskat', VIDP: 'Delhi', VABB: 'Mumbai', VTBS: 'Bangkok', WSSS: 'Singapur', VHHH: 'Hongkong', ZBAA: 'Peking', ZSPD: 'Shanghai', RJTT: 'Tokio', RJAA: 'Tokio', RKSI: 'Seoul', FAOR: 'Johannesburg', HKJK: 'Nairobi', HAAB: 'Addis Abeba',
  KJFK: 'New York', KEWR: 'New York', KORD: 'Chicago', KIAD: 'Washington', KATL: 'Atlanta', KBOS: 'Boston', KMIA: 'Miami', KLAX: 'Los Angeles', KSFO: 'San Francisco', KDFW: 'Dallas', KIAH: 'Houston', KDEN: 'Denver', KDOV: 'Dover', KCHS: 'Charleston', KMCO: 'Orlando', CYYZ: 'Toronto', CYUL: 'Montreal', MMUN: 'Cancún', MDPC: 'Punta Cana', TNCM: 'St. Maarten' };
const SKY_EN = { Munich: 'München', Rome: 'Rom', Lisbon: 'Lissabon', Vienna: 'Wien', Zurich: 'Zürich', Prague: 'Prag', Warsaw: 'Warschau', Copenhagen: 'Kopenhagen', Cairo: 'Kairo', Rhodes: 'Rhodos', Venezia: 'Venedig', Napoli: 'Neapel', Moscow: 'Moskau', Brussels: 'Brüssel', Athens: 'Athen', Nice: 'Nizza', Milan: 'Mailand', Seville: 'Sevilla', Florence: 'Florenz', Belgrade: 'Belgrad', Bucharest: 'Bukarest', Geneva: 'Genf', Cologne: 'Köln', Nuremberg: 'Nürnberg', Tenerife: 'Teneriffa', 'Frankfurt am Main': 'Frankfurt' };
function skyCity(icao, loc) {
  if (!icao) return '';
  if (CITY[icao]) return CITY[icao];
  const a = typeof AIRPORTS !== 'undefined' && AIRPORTS[icao];
  const n = (a && a[2]) || loc || '';
  return SKY_EN[n] || n.replace(/ (Island|International|Airport)$/i, '') || icao;
}
const SCA_HEX = new Set(Object.values(FLEET_HEX));
function skyWho(a) {
  const cs = a.cs || '', pre = cs.slice(0, 3), num = /^[A-Z]{3}\d/.test(cs);
  if (SCA_HEX.has(a.hex) || FLEET.includes(a.reg)) return { op: 'Silver Cloud Air', sca: true };
  if (/^NATO/.test(cs)) return { op: 'NATO', mil: true };
  if (num && AIRL[pre]) return { op: AIRL[pre], mil: !!a.mil || ['RCH', 'SAM', 'CNV', 'PAT', 'GAF', 'FAF', 'BAF', 'NAF', 'RRR', 'IAM'].includes(pre) };
  return { op: a.mil ? 'Militär' : (cs && !num ? cs : (a.reg || cs || 'Unbekannt')), mil: !!a.mil };
}
const skyType = a => TYPN[a.type] || a.type || '';
const skyTypeS = a => (TYPN[a.type] || a.type || '').replace(/^(Airbus|Boeing|Bombardier|Embraer|Gulfstream|Pilatus) /, '');
const skyHeli = a => a.cat === 'A7' || /^(H|EC|A1[0-9]|R44|NH90|CH47|UH)/.test(a.type) && !/^H25/.test(a.type);
const DIR8 = ['nördlich', 'nordöstlich', 'östlich', 'südöstlich', 'südlich', 'südwestlich', 'westlich', 'nordwestlich'];
const DIR8N = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
const dirIdx = brg => Math.round(((brg % 360) + 360) % 360 / 45) % 8;
const skyLook = x => x.km <= 6 && x.altM <= 12500 && x.elev >= 20;
const skyDist = x => x.km < 1 ? 'direkt über euch' : `${x.km < 10 ? x.km.toFixed(1).replace('.', ',') : Math.round(x.km)} km ${DIR8[dirIdx(x.brg)]}` + (skyLook(x) ? (x.elev > 65 ? ', fast senkrecht' : x.elev > 40 ? ', hoch am Himmel' : ', halbhoch') : '');
const fmtInt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function skyHome() { const w = wxLoc(); return [+w.lat, +w.lon]; }
// Position jetzt (Koppelnavigation ab letzter Meldung, höchstens 45 s)
function skyPos(a, t) {
  const dt = Math.min(45, Math.max(0, ((t || Date.now()) - a.ts) / 1000));
  const d = a.gs * 1.852 / 3600 * dt, r = a.trk * Math.PI / 180;
  return [a.lat + d * Math.cos(r) / 111.2, a.lon + d * Math.sin(r) / (111.2 * Math.cos(a.lat * Math.PI / 180))];
}
function skyRel(a, t) {
  const [hl, ho] = skyHome(), [la, lo] = skyPos(a, t);
  const n = (la - hl) * 111.2, e = (lo - ho) * 111.2 * Math.cos(hl * Math.PI / 180);
  const km_ = Math.hypot(n, e), brg = (Math.atan2(e, n) * 180 / Math.PI + 360) % 360;
  const altM = a.alt * .3048, elev = Math.atan2(altM, km_ * 1000) * 180 / Math.PI;
  return { n, e, km: km_, brg, altM, elev };
}
async function loadSky(force) {
  if (SKY.busy || (!force && Date.now() - SKY.try < (SKY.err ? 30000 : 15000)) || document.hidden || nightDark) return;
  SKY.busy = true; SKY.try = Date.now();
  const [la, lo] = skyHome();
  try {
    const j = await getJSON(`https://api.adsb.lol/v2/point/${la.toFixed(4)}/${lo.toFixed(4)}/${SKY_R}`);
    const t = Date.now();
    SKY.ac = (j.ac || []).filter(a => a.lat != null && a.alt_baro !== 'ground' && (+a.alt_baro || +a.alt_geom || 0) > 250 && (+a.seen_pos || 0) < 60).map(a => ({
      hex: String(a.hex || '').toLowerCase(), cs: String(a.flight || '').trim().toUpperCase(), reg: String(a.r || '').toUpperCase(), type: String(a.t || '').toUpperCase(), cat: String(a.category || ''), mil: !!((+a.dbFlags || 0) & 1),
      lat: +a.lat, lon: +a.lon, alt: +a.alt_baro || +a.alt_geom || 0, gs: +a.gs || 0, trk: +(a.track ?? a.true_heading ?? 0) || 0, vr: +(a.baro_rate ?? a.geom_rate ?? 0) || 0, sq: String(a.squawk || ''), ts: t - 1000 * (+a.seen_pos || 0) }));
    for (const a of SKY.ac) SKY.trail[a.hex] = (SKY.trail[a.hex] || []).concat([[a.lat, a.lon]]).slice(-10);
    for (const h in SKY.trail) if (!SKY.ac.some(a => a.hex === h)) delete SKY.trail[h];
    SKY.ts = t; SKY.err = '';
    LS.set('sky', { ac: SKY.ac, ts: SKY.ts });
  } catch (e) { SKY.err = 'Flugdaten gerade nicht erreichbar'; }
  SKY.busy = false;
  const f = skyFocus(); if (f) await skyRoute(f);
  paintSky();
}
// Ziel und Herkunft aus der Routendatenbank von adsb.lol (je Rufzeichen 30 min gemerkt)
async function skyRoute(a) {
  if (!a.cs || !/^[A-Z]{3}\d/.test(a.cs)) return;
  const c = SKY.rt[a.cs]; if (c && Date.now() - c.ts < 30 * 60000) return;
  SKY.rt[a.cs] = { ts: Date.now() };
  try {
    const res = await getJSON('https://api.adsb.lol/api/0/routeset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planes: [{ callsign: a.cs, lat: a.lat, lng: a.lon }] }) });
    const r = Array.isArray(res) ? res[0] : null;
    if (r && r.plausible && r.airport_codes && r.airport_codes !== 'unknown') {
      const codes = String(r.airport_codes).split('-'), aps = r._airports || [];
      const loc = k => (aps.find(x => x.icao === k) || {}).location || '';
      SKY.rt[a.cs] = { ts: Date.now(), org: codes[0], dst: codes[codes.length - 1], orgN: skyCity(codes[0], loc(codes[0])), dstN: skyCity(codes[codes.length - 1], loc(codes[codes.length - 1])) };
    }
  } catch (e) { }
}
function skyList(t) {
  if (!SKY.ts || Date.now() - SKY.ts > 3 * 60000) return [];
  return SKY.ac.map(a => Object.assign({ a }, skyRel(a, t))).filter(x => x.km <= SKY_KM * 1.05).sort((x, y) => x.km - y.km);
}
function skyFocus() {
  const L = skyList();
  if (SKY.sel && Date.now() - SKY.selTs < 3 * 60000) { const s = L.find(x => x.a.hex === SKY.sel); if (s) return s.a; }
  SKY.sel = '';
  return L.length ? L[0].a : null;
}
const PLANE_D = 'M0-13 C1.4-13 2-11 2-9 V-3 L12 3 V6 L2 3 V9 L5 11.5 V13.5 L0 12 L-5 13.5 V11.5 L-2 9 V3 L-12 6 V3 L-2-3 V-9 C-2-11-1.4-13 0-13Z';
const HELI_D = 'M-1.6-6 C-1.6-8.5 1.6-8.5 1.6-6 V3 L1 12 H3 V13.5 H-3 V12 H-1 L-1.6 3 Z M-11-1.2 H11 V1.2 H-11 Z';
function skyIcon(a, sel) {
  const big = /^A[45]$/.test(a.cat) ? 1.25 : /^A[12]$/.test(a.cat) ? .85 : 1;
  return `<path d="${skyHeli(a) ? HELI_D : PLANE_D}" transform="rotate(${Math.round(a.trk)}) scale(${(sel ? 1.25 : .9) * big})" class="${sel ? 'sk-pf' : 'sk-po'}"/>`;
}
function skyPlanes(t, focus) {
  const R = 92 / SKY_KM;
  let s = '';
  for (const x of skyList(t)) {
    const sel = focus && x.a.hex === focus.hex;
    const tr = sel && SKY.trail[x.a.hex];
    if (tr && tr.length > 1) {
      const [hl, ho] = skyHome();
      s += `<polyline class="sk-trail" points="${tr.concat([skyPos(x.a, t)]).map(([la, lo]) => `${(((lo - ho) * 111.2 * Math.cos(hl * Math.PI / 180)) * R).toFixed(1)},${(-(la - hl) * 111.2 * R).toFixed(1)}`).join(' ')}"/>`;
    }
    s += `<g class="sk-p" data-sky="${esc(x.a.hex)}" transform="translate(${(x.e * R).toFixed(1)} ${(-x.n * R).toFixed(1)})">${sel ? '<circle r="16" class="sk-glow"/>' : ''}${skyIcon(x.a, sel)}<circle r="15" fill="transparent"/></g>`;
  }
  return s;
}
function skyRadar(focus) {
  const R = 92 / SKY_KM, rings = [5, 10, 20].map(k => `<circle r="${(k * R).toFixed(1)}" class="sk-ring"/><text x="${(k * R * .707 + 2).toFixed(1)}" y="${(-k * R * .707 - 2).toFixed(1)}" class="sk-rl">${k} km</text>`).join('');
  const ph = -((Date.now() % 8000) / 1000).toFixed(2);
  return `<svg class="sk-radar" viewBox="-100 -100 200 200" aria-hidden="true">
    <defs><radialGradient id="skBg" r=".5"><stop offset="0" stop-color="#173A6B"/><stop offset="1" stop-color="#0D1E38"/></radialGradient>
    <linearGradient id="skSw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6FE0B4" stop-opacity="0"/><stop offset="1" stop-color="#6FE0B4" stop-opacity=".22"/></linearGradient></defs>
    <circle r="96" fill="url(#skBg)" class="sk-edge"/>${rings}
    <path d="M0 -96 V96 M-96 0 H96" class="sk-cross"/>
    <g class="sk-sweep" style="animation-delay:${ph}s"><path d="M0 0 L0 -96 A96 96 0 0 1 55 -78.6 Z" fill="url(#skSw)"/></g>
    <text y="-84" class="sk-n">N</text>
    <g class="sk-home"><circle r="6.5" /><path d="M-3.6 .8 L0 -2.8 L3.6 .8 M-2.5 0 V3 H2.5 V0" /></g>
    <g class="sk-planes">${skyPlanes(Date.now(), focus)}</g></svg>`;
}
function skyTile() {
  loadSky();
  const L = skyList(), f = skyFocus(), home = esc(wxLoc().name || 'Zuhause');
  const stale = SKY.ts && Date.now() - SKY.ts > 3 * 60000;
  const off = !!SKY.err && (!SKY.ts || stale);
  const cnt = off ? 'offline' : !SKY.ts ? 'lädt …' : L.length ? `${L.length} im Umkreis von ${Math.round(SKY_KM)} km` : `Umkreis ${Math.round(SKY_KM)} km`;
  let info = '';
  if (f) {
    const x = skyRel(f), w = skyWho(f), rt = SKY.rt[f.cs] || {}, ty = skyType(f);
    const vs = f.vr > 400 ? '<span class="sk-vs up">steigt</span>' : f.vr < -400 ? '<span class="sk-vs dn">sinkt</span>' : '';
    const em = /^7[567]00$/.test(f.sq) ? `<span class="sk-badge red">Notfallcode ${esc(f.sq)}</span>` : '';
    const badge = w.sca ? '<span class="sk-badge sca">Eine von uns!</span>' : w.mil ? '<span class="sk-badge mil">Militär</span>' : '';
    const route = rt.dst ? `<div class="sk-route">${rt.orgN ? `<span>${esc(rt.orgN)}</span><i>${PLANE_MINI}</i>` : '<em>nach</em>'}<b>${esc(rt.dstN)}</b></div>` : '';
    const wk = wxNow() ? wxKind(wxNow().code) : 'clear', cloudy = /cloud|fog|rain|snow|storm/.test(wk);
    const look = skyLook(x);
    const lookTxt = look ? (cloudy ? 'Über euch, aber wohl über den Wolken' : 'Jetzt rausschauen!') : '';
    info = `<div class="sk-info">
      <div class="sk-who"><b>${esc(w.op)}</b>${badge}${em}</div>
      <div class="sk-ty">${esc([ty, f.cs && f.cs !== w.op ? f.cs : (f.reg && f.reg !== w.op ? f.reg : '')].filter(Boolean).join(' · '))}</div>
      ${route}
      <div class="sk-m"><span><b>${fmtInt(Math.round(x.altM / 100) * 100)}</b> m</span><span><b>${fmtInt(Math.round(f.gs * 1.852 / 10) * 10)}</b> km/h</span>${vs}</div>
      <div class="sk-d" data-skdist>${skyDist(x)}</div>
      ${lookTxt ? `<div class="sk-look ${cloudy ? 'dim' : ''}">${cloudy ? '' : I.eye(17)}<span>${esc(lookTxt)}</span></div>` : ''}
    </div>`;
  } else {
    info = `<div class="sk-info sk-empty">${off ? `<b>Keine Flugdaten</b><span>adsb.lol ist gerade nicht erreichbar. Ich versuche es alle 30 Sekunden erneut.</span>` : SKY.ts ? `<b>Gerade ruhig</b><span>Kein Flugzeug im Umkreis von ${Math.round(SKY_KM)} km über ${home}.</span>` : '<b>Suche Flugzeuge …</b><span>Einen Moment.</span>'}</div>`;
  }
  const others = L.filter(x => !f || x.a.hex !== f.hex).slice(0, 2).map(x => {
    const w = skyWho(x.a);
    return `<button class="sk-o" data-sky="${esc(x.a.hex)}"><b>${esc(w.op)}</b><span>${esc(skyTypeS(x.a))}</span><span>${fmtInt(Math.round(x.altM / 100) * 100)} m</span><span>${x.km < 10 ? x.km.toFixed(1).replace('.', ',') : Math.round(x.km)} km</span></button>`;
  }).join('');
  return `<div class="tile sky"><div class="sk-head"><div class="t-h">Über uns</div><div class="sk-cnt">${esc(cnt)}</div></div>
    <div class="sk-body">${skyRadar(f)}${info}</div>
    ${others ? `<div class="sk-others">${others}</div>` : ''}
    ${SKY.err && !off ? `<div class="sk-foot">Verbindung gestört · Stand ${hm(new Date(SKY.ts))}</div>` : ''}</div>`;
}
function paintSky() { const el = $('#hub .sky'); if (el && S.hub) el.outerHTML = skyTile(); }
// sanfte Bewegung zwischen den Abfragen
setInterval(() => {
  if (!S.hub || nightDark || document.hidden) return;
  const g = $('#hub .sk-planes'); if (!g) return;
  g.innerHTML = skyPlanes(Date.now(), skyFocus());
  const f = skyFocus(), d = $('#hub [data-skdist]');
  if (f && d) d.textContent = skyDist(skyRel(f));
  loadSky();
}, 2000);

// ---------- Kochen: Rezeptseiten im Browserfenster der App (Bildschirm bleibt an) ----------
const COOK_SITES = [
  { n: 'Cookidoo', d: 'Für Thermomix', u: 'https://cookidoo.de/foundation/de-DE', ic: 'topf' },
  { n: 'Chefkoch', d: 'Riesige Auswahl', u: 'https://www.chefkoch.de/', ic: 'muetze' },
  { n: 'Rezeptwelt', d: 'Thermomix-Fans', u: 'https://www.rezeptwelt.de/', ic: 'herz' },
  { n: 'Lecker', d: 'Schnelle Küche', u: 'https://www.lecker.de/', ic: 'besteck' },
  { n: 'Kitchen Stories', d: 'Mit Videos', u: 'https://www.kitchenstories.com/de', ic: 'video' },
  { n: 'EAT SMARTER', d: 'Leicht und gesund', u: 'https://eatsmarter.de/', ic: 'blatt' },
];
const CK_IC = {
  topf: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6Z"/><path d="M2.5 10h19M9 6.5c0-1 1-1.4 1-2.5M13 6.5c0-1 1-1.4 1-2.5"/>',
  muetze: '<path d="M7 14a4 4 0 0 1-.6-7.9A5 5 0 0 1 12 3a5 5 0 0 1 5.6 3.1A4 4 0 0 1 17 14"/><path d="M7 14v5.5h10V14M7 17h10"/>',
  herz: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
  besteck: '<path d="M7 3v7M5 3v4.5a2 2 0 0 0 4 0V3M7 10v11M16.5 21V3c-2 1.4-3 4-3 7.5h3"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.5 9.2 4.5 2.8-4.5 2.8Z"/>',
  blatt: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19 13 11"/>',
};
const ckIc = (k, sz) => `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CK_IC[k]}</svg>`;
// Was kochen wir heute? Nach Uhrzeit, Wetter, Wochentag und Jahreszeit
function cookIdea() {
  const d = new Date(now()), h = d.getHours(), m = d.getMonth(), wd = d.getDay();
  const w = wxNow(), t = w && w.temp != null ? Math.round(w.temp) : null;
  const advent = m === 11 && d.getDate() <= 24, cold = t != null && t <= 8, warm = t != null && t >= 24;
  const pre = t != null ? `${t}° draußen. ` : '';
  if (h < 10) return wd === 0 || wd === 6 ? { q: 'Wochenende! Wie wär’s mit einem Brunch?', i: ['Pfannkuchen', 'Rührei', 'Brötchen backen'] } : { q: 'Guten Morgen. Was gibt’s zum Frühstück?', i: ['Porridge', 'Rührei', 'Smoothie'] };
  if (h >= 14 && h < 17) return { q: advent ? 'Advent. Zeit zum Plätzchenbacken?' : 'Lust auf Kaffee und Kuchen?', i: advent ? ['Plätzchen', 'Stollen', 'Lebkuchen'] : ['Rührkuchen', 'Waffeln', 'Muffins'] };
  const meal = h < 14 ? 'Mittagessen' : 'Abendessen';
  const q = pre + (cold ? `Etwas Warmes zum ${meal}?` : warm ? `Etwas Leichtes zum ${meal}?` : `Was gibt’s zum ${meal}?`);
  const i = cold ? ['Eintopf', 'Auflauf', advent ? 'Gulasch' : 'Kürbissuppe'] : warm ? ['Salat', 'Grillen', 'Bowl'] : ['Pasta', 'Ofengemüse', 'Curry'];
  if (wd === 5 || wd === 6) i[2] = 'Pizza';
  if (wd === 0 && h >= 11 && h < 14) i[2] = 'Sonntagsbraten';
  return { q, i };
}
const COOK_SEARCH = {
  chefkoch: ['Chefkoch', q => `https://www.chefkoch.de/rs/s0/${encodeURIComponent(q)}/Rezepte.html`],
  cookidoo: ['Cookidoo', q => `https://cookidoo.de/search/de-DE?query=${encodeURIComponent(q)}`],
};
S.cook = { open: false, url: '', title: '', back: false, load: false, tm: false };
let COOKH = LS.get('cook-hist', []);
const cookTitle = t => String(t || '').split(/\s+[|–—]\s+|\s+-\s+(?=[^-]*$)/)[0].trim();
const cookHost = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
const KBAR_H = () => { const el = $('#kbar'); return el ? Math.ceil(el.getBoundingClientRect().height) : 68; };
const canCookInApp = () => !!(AND && AND.kochOpen);
function kochOpen(url) {
  if (!canCookInApp()) { window.open(url, '_blank', 'noopener'); return; }
  S.cook.open = true; S.cook.tm = false;
  if (url) { S.cook.url = url; S.cook.title = ''; S.cook.load = true; }
  paintKbar();
  AND.kochOpen(url || '', KBAR_H());
  render();
}
window.kochClose = function () {
  if (!S.cook.open) return false;
  S.cook.open = false; S.cook.tm = false;
  try { AND.kochClose(); } catch (e) { }
  paintKbar(); render();
  return true;
};
window.onKoch = o => {
  Object.assign(S.cook, { url: o.url || S.cook.url, title: o.title || '', back: !!o.back, load: !!o.load });
  if (!o.load) cookRemember(S.cook.url, S.cook.title);
  paintKbar();
};
// zuletzt geöffnete Rezepte (keine Start- und Suchseiten)
function cookRemember(u, t) {
  let p; try { p = new URL(u); } catch (e) { return; }
  if (!/^https?:$/.test(p.protocol) || p.pathname.length < 3 || /\/(search|suche|rs)\b|[?&](q|query|search)=|\/(login|signin|anmelden|profile|konto)/i.test(p.pathname + p.search)) return;
  const title = cookTitle(t);
  if (!title || title.length < 3 || /^https?:/.test(title)) return;
  const key = p.origin + p.pathname;
  COOKH = [{ u: key, t: title.slice(0, 90), ts: Date.now() }].concat(COOKH.filter(h => h.u !== key)).slice(0, 8);
  LS.set('cook-hist', COOKH);
}
function paintKbar() {
  let el = $('#kbar');
  document.body.classList.toggle('cooking', S.cook.open);
  if (!S.cook.open) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'kbar'; document.body.appendChild(el); }
  const run = TIMERS.map(t => `<button class="kb-tm ${t.end <= Date.now() ? 'ring' : ''}" data-tmx="${t.id}" aria-label="Timer ${esc(t.name)} stoppen"><b data-tml="${t.id}">${fmtLeft(t.end - Date.now())}</b><span>${esc(t.name)}</span><i>×</i></button>`).join('');
  el.innerHTML = `<div class="kb-row">
      <button class="kb-b kb-x" data-kb="close" aria-label="Rezept schließen">${I.x(22)}<span>Fertig</span></button>
      <button class="kb-b" data-kb="back" ${S.cook.back ? '' : 'disabled'} aria-label="Zurück">${I.back(22)}</button>
      <button class="kb-b ${S.cook.load ? 'spin' : ''}" data-kb="reload" aria-label="Neu laden">${I.reload(20)}</button>
      <div class="kb-t"><b>${esc(cookTitle(S.cook.title) || (S.cook.load ? 'Lädt …' : cookHost(S.cook.url)))}</b><span>${esc(cookHost(S.cook.url))} · Bildschirm bleibt an</span></div>
      <div class="kb-run">${run}</div>
      <button class="kb-b kb-timer ${S.cook.tm ? 'on' : ''}" data-kb="tm" aria-expanded="${S.cook.tm}">${I.timer(20)}<span>Timer</span></button>
    </div>${S.cook.tm ? `<div class="kb-g">${Array.from({ length: 15 }, (_, k) => `<button data-tmq="${k + 1}" aria-label="${k + 1} ${k ? 'Minuten' : 'Minute'}">${k + 1}</button>`).join('')}</div>` : ''}`;
}
function kbAction(a) {
  vib(8);
  if (a === 'close') return window.kochClose();
  if (a === 'back') return AND.kochBack();
  if (a === 'reload') return AND.kochReload();
  if (a === 'tm') { S.cook.tm = !S.cook.tm; paintKbar(); AND.kochTop(KBAR_H()); }
}
function cookSearch(q) {
  q = String(q || '').trim(); if (!q) return;
  const eng = COOK_SEARCH[LS.get('cook-eng', 'chefkoch')] || COOK_SEARCH.chefkoch;
  kochOpen(eng[1](q));
}
function fitCook() {
  const t = $('#hub .cook'); if (!t) return;
  const bottom = t.getBoundingClientRect().bottom - parseFloat(getComputedStyle(t).paddingBottom || 0);
  const r = $('#hub .ck-r'); if (r && r.getBoundingClientRect().bottom > bottom + 1) r.remove();
  const sites = $$('#hub .ck-site');
  for (let k = sites.length - 1; k >= 0; k--) if (sites[k].getBoundingClientRect().bottom > bottom + 1) sites[k].classList.add('cut');
}
function cookTile() {
  const eng = LS.get('cook-eng', 'chefkoch'), idea = cookIdea(), last = COOKH[0];
  return `<div class="tile cook">
    <div class="ck-head"><div class="t-h">Kochen</div><div class="ck-eng" role="group" aria-label="Suchen bei"><span>Suche bei</span>${Object.keys(COOK_SEARCH).map(k => `<button class="${eng === k ? 'on' : ''}" data-ckeng="${k}" aria-pressed="${eng === k}">${COOK_SEARCH[k][0]}</button>`).join('')}</div></div>
    <div class="ck-hero"><span class="ck-pot">${ckIc('topf', 26)}</span><h3>${esc(idea.q)}</h3></div>
    <div class="ck-ideas">${idea.i.map(x => `<button data-ckq="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="ck-s"><input id="ckQ" placeholder="Oder selbst suchen …" enterkeyhint="search" autocomplete="off" aria-label="Rezept suchen">${canListen() ? `<button class="ck-mic" data-mic="ckQ" aria-label="Rezept sagen">${I.mic(20)}</button>` : ''}<button class="ck-go" data-ckgo="1" aria-label="Suchen">${I.send(18)}</button></div>
    <div class="ck-sites">${COOK_SITES.map(x => `<button class="ck-site" data-ckurl="${esc(x.u)}"><span class="ck-ic">${ckIc(x.ic, 20)}</span><span class="ck-tx"><b>${esc(x.n)}</b><small>${esc(x.d)}</small></span></button>`).join('')}</div>
    ${last ? `<button class="ck-r" data-ckurl="${esc(last.u)}"><span>Zuletzt</span><b>${esc(last.t)}</b></button>` : ''}
  </div>`;
}

// ---------- Timer ----------
let TIMERS = LS.get('timers', []);
let audioCtx = null, alarmLoop = null;
function ensureAudio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { } }
function beep(f, t0, d, v) {
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .015); g.gain.exponentialRampToValueAtTime(.0005, t0 + d);
  o.start(t0); o.stop(t0 + d + .02);
}
function chime(kind) {
  ensureAudio(); if (!audioCtx) return;
  const t = audioCtx.currentTime;
  if (kind === 'bell') { beep(1046, t, .6, .5); beep(784, t + .45, .9, .5); return; }
  [0, .18, .36].forEach((d, i) => beep(i === 2 ? 1318 : 1046, t + d, .16, .55));
}
const fmtLeft = ms => { const s2 = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s2 / 3600), m = Math.floor(s2 % 3600 / 60), ss = s2 % 60; return h ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`; };
function addTimer(sec, name) {
  ensureAudio();
  const t = { id: 't' + Date.now(), name: name || (sec >= 60 ? Math.round(sec / 60) + ' Minuten' : sec + ' Sekunden'), end: Date.now() + sec * 1000, total: sec * 1000 };
  TIMERS.push(t); LS.set('timers', TIMERS); vib(15);
  snack(`Timer ${t.name} · fertig um ${hm(new Date(t.end))}`);
  if (S.hub) renderHub();
  if (S.cook.open) { S.cook.tm = false; paintKbar(); AND.kochTop(KBAR_H()); }
}
function stopTimer(id) { TIMERS = TIMERS.filter(t => t.id !== id); LS.set('timers', TIMERS); if (S.hub) renderHub(); if (S.cook.open) paintKbar(); }
function ringTimer(t) {
  t.rung = true; LS.set('timers', TIMERS);
  S.nightOff = Date.now() + 120000;
  let el = $('#alarm'); if (!el) { el = document.createElement('div'); el.id = 'alarm'; document.body.appendChild(el); }
  el.innerHTML = `<div class="al-in"><div class="al-ic">${I.timer(64)}</div><div class="al-t">${esc(t.name)}</div><div class="al-s">ist fertig</div>
    <div class="al-b"><button class="pill" data-al-snooze="${esc(t.id)}">+1 Minute</button><button class="pill pri" data-al-off="${esc(t.id)}">Aus</button></div></div>`;
  el.classList.add('on');
  if (S.cook.open) { try { AND.kochHide(true); } catch (e) { } paintKbar(); }
  clearInterval(alarmLoop); chime(); vib(400);
  const stopAt = Date.now() + 180000;
  alarmLoop = setInterval(() => { if (Date.now() > stopAt) return alarmOff(); chime(); vib(300); }, 1600);
}
function alarmOff(id) { clearInterval(alarmLoop); alarmLoop = null; const el = $('#alarm'); if (el) el.classList.remove('on'); if (id) stopTimer(id); if (S.cook.open) { try { AND.kochHide(false); } catch (e) { } paintKbar(); } }
setInterval(() => {
  if (!TIMERS.length) return;
  const n = Date.now();
  for (const t of TIMERS) {
    const left = t.end - n;
    $$(`[data-tml="${t.id}"]`).forEach(x => x.textContent = fmtLeft(left));
    $$(`[data-tmb="${t.id}"]`).forEach(x => x.style.width = Math.max(0, Math.min(100, 100 * (1 - left / t.total))).toFixed(1) + '%');
    if (left <= 0 && !t.rung) ringTimer(t);
  }
}, 500);
// „Timer 10 Minuten Pizza“, „Pizza Timer 12 Minuten“, „Wecker in einer halben Stunde“
const ZW = { ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, fünfundzwanzig: 25, dreißig: 30, vierzig: 40, fünfundvierzig: 45, fünfzig: 50, sechzig: 60, neunzig: 90 };
function parseTimer(text) {
  const s2 = ' ' + String(text).toLowerCase().replace(/[.,!?]/g, ' ') + ' ';
  if (!/\b(timer|wecker|kurzzeit|stell .* auf)\b/.test(s2)) return null;
  let sec = 0;
  if (/halben?\s+stunde/.test(s2)) sec += 1800;
  if (/viertelstunde|viertel\s+stunde/.test(s2)) sec += 900;
  if (/anderthalb|eineinhalb/.test(s2)) sec += 5400;
  const re = /(\d+(?:[.,]\d+)?|[a-zäöüß]+)\s*(stunden?|std|minuten?|min|sekunden?|sek|s)\b/g;
  let m, used = [];
  while ((m = re.exec(s2))) {
    const n = /^\d/.test(m[1]) ? parseFloat(m[1].replace(',', '.')) : ZW[m[1]];
    if (!n) continue;
    sec += n * (/^st/.test(m[2]) ? 3600 : /^m/.test(m[2]) ? 60 : 1);
    used.push(m[0]);
  }
  if (!sec) return null;
  let name = s2;
  for (const u of used) name = name.replace(u, ' ');
  name = name.replace(/\b(timer|wecker|kurzzeitwecker|stell|stelle|einen|einer|einem|eine|ein|für|auf|in|von|bitte|starten?|mach|halbe|halben|stunde|viertelstunde|anderthalb|eineinhalb)\b/g, ' ').replace(/\s+/g, ' ').trim();
  return { sec: Math.round(sec), name: name ? name.charAt(0).toUpperCase() + name.slice(1) : '' };
}
function timerTile() {
  const rows = TIMERS.map(t => { const left = t.end - Date.now(); return `<div class="tm-r ${left <= 0 ? 'ring' : ''}"><div class="tm-n">${esc(t.name)}</div><div class="tm-l" data-tml="${t.id}">${fmtLeft(left)}</div><button class="tm-x" data-tmx="${t.id}" aria-label="Timer stoppen">×</button><div class="tm-bar"><i data-tmb="${t.id}" style="width:${Math.max(0, Math.min(100, 100 * (1 - left / t.total))).toFixed(1)}%"></i></div></div>`; }).join('');
  const g = Array.from({ length: 15 }, (_, k) => `<button data-tmq="${k + 1}" aria-label="${k + 1} ${k ? 'Minuten' : 'Minute'}">${k + 1}</button>`).join('');
  return `<div class="tile timer ${rows ? 'run' : ''}"><div class="tm-head"><div class="t-h">Timer <span>${rows ? TIMERS.length + (TIMERS.length > 1 ? ' laufen' : ' läuft') : 'Minuten'}</span></div>${rows ? '' : `<button class="tm-own" data-tmc="1">${I.plus(16)} Eigener</button>`}</div>
    ${rows ? `<div class="tm-list">${rows}</div>` : ''}
    <div class="tm-g">${g}${rows ? `<button class="tm-plus" data-tmc="1" aria-label="Eigener Timer">${I.plus(18)}</button>` : ''}</div></div>`;
}
const TM_PRESETS = [['Eier', 7], ['Nudeln', 9], ['Pizza', 12], ['Reis', 20], ['Tee', 4], ['Backofen', 30], ['Fläschchen', 3], ['Mittagsschlaf', 60]];
function openTimer() {
  let min = 10, name = '';
  sheet(`<h2>Neuer Timer</h2>
    <div class="field"><input id="tmName" placeholder="Name, z. B. Nudeln" autocomplete="off"></div>
    <div class="chips">${TM_PRESETS.map(([n, m]) => `<button class="chip" data-tmp="${m}" data-tmpn="${esc(n)}">${esc(n)} ${m}′</button>`).join('')}</div>
    <div class="field" style="margin-top:14px"><label>Dauer</label><div class="qtyrow"><button class="qb" id="tmM5">−5</button><button class="qb" id="tmM1">−</button><input id="tmMin" inputmode="numeric" autocomplete="off"><button class="qb" id="tmP1">+</button><button class="qb" id="tmP5">+5</button></div><p class="note" style="margin-top:6px">Minuten</p></div>
    <div class="btnrow"><button class="pill" id="tmCancel">Abbrechen</button><button class="pill pri" id="tmGo">Starten</button></div>`);
  const mi = $('#tmMin'), show = () => mi.value = min;
  const rd = () => { const v = parseInt(mi.value, 10); if (v > 0) min = Math.min(600, v); };
  [['#tmM5', -5], ['#tmM1', -1], ['#tmP1', 1], ['#tmP5', 5]].forEach(([id, d]) => $(id).onclick = () => { rd(); min = Math.max(1, Math.min(600, min + d)); show(); });
  $$('[data-tmp]').forEach(b => b.onclick = () => { min = +b.dataset.tmp; $('#tmName').value = b.dataset.tmpn; show(); });
  $('#tmCancel').onclick = closeSheet;
  $('#tmGo').onclick = () => { rd(); closeSheet(); addTimer(min * 60, $('#tmName').value.trim()); };
  show();
}

// ---------- Familienkalender (geheime iCal-Adressen, z. B. Google Kalender) ----------
let CALS = LS.get('cals', []);
let CALC = LS.get('calcache', { ts: 0, ev: [], err: '' });
const CAL_COLORS = ['#1D4F91', '#2B8A9A', '#B7832F', '#9C4F78', '#4F63A8', '#2E8B6A'];
let calBusy = false;
async function loadCal(force) {
  if ((!CALS.length && !CALW) || calBusy || (!force && Date.now() - CALC.ts < (CALW ? 5 : 15) * 60000)) return;
  calBusy = true;
  const from = new Date(now()); from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + 15 * 86400000);
  let ev = [], err = '', viaW = '';
  if (CALW) {
    try { const j = await calwCall({ a: 'list' }); viaW = j.id || calId(); const col = famCol(); ev = (j.ev || []).map(x => calwEv(x, col, j.cal)).filter(e => e.e > from.getTime() && e.s < to.getTime()); }
    catch (e) { err = e.key ? 'Kalender-Brücke: Schlüssel passt nicht' : ''; }
  }
  for (let i = 0; i < CALS.length; i++) {
    const c = CALS[i];
    if (viaW && decodeURIComponent(c.url).includes(viaW)) continue; // schon über die Brücke geladen
    try { const txt = await http(c.url.replace(/^webcal:/, 'https:')); ev = ev.concat(parseICS(txt, from, to).map(e => Object.assign(e, { cal: c.name, col: c.color || CAL_COLORS[i % CAL_COLORS.length] }))); }
    catch (e) { err = err || (AND ? `„${c.name}“ nicht erreichbar` : 'Kalender werden nur in der Android-App geladen'); }
  }
  ev.sort((a, b) => a.s - b.s);
  CALC = { ts: Date.now(), ev, err }; LS.set('calcache', CALC);
  calBusy = false;
  if (S.hub) renderHub();
}
function icsDate(v, params) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v.trim());
  if (!m) return null;
  if (!m[4]) return { t: new Date(+m[1], m[2] - 1, +m[3]).getTime(), allDay: true };
  if (m[7]) return { t: Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]), allDay: false };
  // TZID oder schwebende Zeit: als Ortszeit lesen (Familie lebt in Europe/Berlin)
  return { t: new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(), allDay: false };
}
function parseICS(text, from, to) {
  const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const evs = [], overrides = {};
  let cur = null;
  for (const ln of lines) {
    if (ln === 'BEGIN:VEVENT') { cur = { ex: [] }; continue; }
    if (ln === 'END:VEVENT') { if (cur) evs.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = ln.indexOf(':'); if (i < 0) continue;
    const key = ln.slice(0, i), val = ln.slice(i + 1), name = key.split(';')[0];
    if (name === 'SUMMARY') cur.sum = val.replace(/\\,/g, ',').replace(/\;/g, ';').replace(/\\n/gi, ' ').replace(/\\\\/g, '\\');
    else if (name === 'DTSTART') cur.ds = icsDate(val, key);
    else if (name === 'DTEND') cur.de = icsDate(val, key);
    else if (name === 'RRULE') cur.rr = Object.fromEntries(val.split(';').map(x => x.split('=')));
    else if (name === 'EXDATE') val.split(',').forEach(x => { const d = icsDate(x, key); if (d) cur.ex.push(d.t); });
    else if (name === 'RECURRENCE-ID') cur.rid = icsDate(val, key);
    else if (name === 'UID') cur.uid = val;
    else if (name === 'STATUS') cur.st = val;
  }
  for (const e of evs) if (e.rid && e.uid) (overrides[e.uid] = overrides[e.uid] || []).push(e.rid.t);
  const out = [], F = from.getTime(), T = to.getTime();
  const push = (e, s2) => {
    const len = e.de ? e.de.t - e.ds.t : (e.ds.allDay ? 86400000 : 3600000);
    if (s2 + len <= F || s2 >= T) return;
    out.push({ s: s2, e: s2 + len, allDay: e.ds.allDay, t: e.sum || '(ohne Titel)' });
  };
  const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  for (const e of evs) {
    if (!e.ds || e.st === 'CANCELLED') continue;
    if (!e.rr || e.rid) { push(e, e.ds.t); continue; }
    const r = e.rr, iv = +(r.INTERVAL || 1), cnt = r.COUNT ? +r.COUNT : 1e9;
    const until = r.UNTIL ? icsDate(r.UNTIL).t : 1e15;
    const skip = new Set(e.ex.concat(overrides[e.uid] || []));
    const base = new Date(e.ds.t);
    let n = 0, guard = 0;
    const emit = d => { const t = d.getTime(); if (t > until || n >= cnt) return false; n++; if (!skip.has(t)) push(e, t); return t < T; };
    if (r.FREQ === 'WEEKLY') {
      const days = r.BYDAY ? r.BYDAY.split(',').map(x => DOW[x.slice(-2)]) : [base.getDay()];
      const wk = new Date(base); wk.setDate(wk.getDate() - wk.getDay());
      for (let w = 0; guard++ < 3000; w += iv) {
        let go = true;
        for (const dd of days.sort()) {
          const d = new Date(wk); d.setDate(wk.getDate() + w * 7 + dd); d.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), 0);
          if (d < base) continue;
          if (!emit(d)) { go = false; break; }
        }
        if (!go) break;
      }
    } else {
      for (let k = 0; guard++ < 5000; k += iv) {
        const d = new Date(base);
        if (r.FREQ === 'DAILY') d.setDate(base.getDate() + k);
        else if (r.FREQ === 'MONTHLY') { d.setDate(1); d.setMonth(base.getMonth() + k); if (r.BYDAY && /^-?\d/.test(r.BYDAY)) { const nth = parseInt(r.BYDAY, 10), wd = DOW[r.BYDAY.slice(-2)]; if (nth > 0) { while (d.getDay() !== wd) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + (nth - 1) * 7); } else { d.setMonth(d.getMonth() + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); } } else d.setDate(Math.min(base.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
        else if (r.FREQ === 'YEARLY') d.setFullYear(base.getFullYear() + k);
        else { push(e, e.ds.t); break; }
        if (!emit(d)) break;
      }
    }
  }
  return out;
}
function calTile() {
  loadCal();
  if (!CALS.length && !CALW) return `<div class="tile cal"><div class="t-h">Kalender</div><div class="cal-empty"><p>Google-Kalender verbinden: geheime iCal-Adresse in den Einstellungen eintragen.</p><button class="pill" data-open-settings="cal">Kalender verbinden</button></div></div>`;
  const t0 = new Date(now()); t0.setHours(0, 0, 0, 0);
  const evs = CALC.ev.filter(e => e.e > Date.now()).slice(0, 5);
  let h = '', lastDay = '', nowDone = false;
  const nT = Date.now(), todayS = ymd(t0);
  const nowLine = () => `<div class="cal-now" aria-label="Jetzt ${hm(now())}"><span>${hm(now())}</span><i></i></div>`;
  for (const e of evs) {
    const d = new Date(e.s), day = ymd(d < t0 ? t0 : d), rd = relDay(day);
    const dl = rd === 'heute' ? 'Heute' : rd === 'morgen' ? 'Morgen' : dayShort(day).replace(', ', ' ');
    const live = !e.allDay && e.s <= nT && e.e > nT;
    // Jetzt-Linie vor dem ersten noch kommenden Termin von heute (laufende und ganztägige stehen darüber)
    if (!nowDone && day === todayS && !e.allDay && e.s > nT) { h += nowLine(); nowDone = true; }
    if (!nowDone && day !== todayS && lastDay === todayS) { h += nowLine(); nowDone = true; }
    const mins = Math.round((e.s - nT) / 60000);
    const soon = !e.allDay && day === todayS && mins > 0 && mins <= 180 ? `<em>${mins < 60 ? 'in ' + mins + ' Min.' : 'in ' + Math.floor(mins / 60) + ' Std.' + (mins % 60 >= 10 ? ' ' + (mins % 60) + ' Min.' : '')}</em>` : '';
    h += `<div class="cal-r ${live ? 'live' : ''} ${day === lastDay ? 'same' : ''} ${e.pend ? 'pend' : ''}" style="--cc:${e.col}"><span class="cal-dl">${day === lastDay ? '' : esc(dl)}</span><span class="cal-t">${live ? 'läuft' : e.allDay ? 'ganztags' : hm(d)}</span><b><span class="ct">${esc(e.t)}</span>${soon}</b></div>`;
    lastDay = day;
  }
  if (!nowDone && lastDay === todayS) h += nowLine();
  return `<div class="tile cal"><div class="cal-head"><div class="t-h">Kalender</div><button class="cal-add" data-termin="1" aria-label="Termin eintragen">${I.plus(16)} Termin</button></div><div class="cal-list">${h || '<p class="cal-none">Keine Termine in den nächsten zwei Wochen.</p>'}</div>${CALC.err ? `<div class="cal-err">${esc(CALC.err)}</div>` : `<div class="cal-foot">${(CALS.length ? CALS : [{ name: 'Familie', color: famCol() }]).map(c => `<i style="background:${c.color}"></i>${esc(c.name)}`).join(' ')}${CALC.ts ? ' · ' + hm(new Date(CALC.ts)) : ''}</div>`}</div>`;
}

// ---------- Gemeinsame Einstellungen (Kalender) über einen Kommentar am Projekt „Haushalt“ ----------
const SH_MARK = 'Madhouse-Einstellungen (bitte nicht löschen)';
let shTs = 0;
async function syncShared(force) {
  if (!S.cfg || !S.cfg.haushalt || (!force && Date.now() - shTs < 60000)) return;
  shTs = Date.now();
  const r = await api('GET', '/comments?project_id=' + S.cfg.haushalt + '&limit=100');
  const list = (r && (r.results || r)) || [];
  const c = list.filter(x => String(x.content || '').startsWith(SH_MARK)).pop();
  let remote = null;
  if (c) { try { remote = JSON.parse(String(c.content).split('\n').slice(1).join('\n').replace(/^```(json)?\s*|```\s*$/g, '')); } catch (e) { } }
  const localTs = LS.get('cals-ts', 0);
  if (remote && (remote.ts || 0) > localTs) {
    CALS = remote.cals || []; LS.set('cals', CALS); LS.set('cals-ts', remote.ts || 0);
    if ('calw' in remote) { CALW = remote.calw || null; LS.set('calw', CALW); }
    CALC.ts = 0; loadCal(true);
    return;
  }
  if ((!remote && (CALS.length || CALW)) || (remote && localTs > (remote.ts || 0))) {
    const ts = localTs || Date.now(); LS.set('cals-ts', ts);
    const content = SH_MARK + '\n```json\n' + JSON.stringify({ v: 1, ts, cals: CALS, calw: CALW }) + '\n```';
    if (c) await api('POST', '/comments/' + c.id, { content });
    else await api('POST', '/comments', { project_id: S.cfg.haushalt, content });
  }
}
function calsChanged() { LS.set('cals', CALS); LS.set('cals-ts', Date.now()); CALC.ts = 0; loadCal(true); syncShared(true).catch(() => toast('Kalender nur auf diesem Gerät gespeichert')); }

function openCals() {
  sheet(`<h2>Familienkalender</h2>
    <div id="calList">${CALS.map((c, i) => `<div class="card row-card"><span class="cal-dot" style="background:${c.color || CAL_COLORS[i % CAL_COLORS.length]}"></span><div class="grow"><h3>${esc(c.name)}</h3><div class="line">${esc(c.url.slice(0, 48))}…</div></div><button class="chip" data-calrm="${i}">Entfernen</button></div>`).join('') || '<p class="note">Noch kein Kalender verbunden.</p>'}</div>
    ${CALS.length ? `<p class="note">${CALC.ts ? 'Zuletzt geladen ' + hm(new Date(CALC.ts)) + ' Uhr · ' + CALC.ev.length + ' Termine in 14 Tagen' : 'Noch nicht geladen'}${CALC.err ? ' · ' + esc(CALC.err) : ''}</p><div class="chips"><button class="chip" id="calNow">Jetzt laden</button></div>` : ''}
    <button class="set-r card" id="calW"><div class="grow"><b>Termine aus der App eintragen</b><small>${CALW ? 'Kalender-Brücke verbunden' : 'Noch nicht eingerichtet'}</small></div><span class="chev">›</span></button>
    <div class="field"><label>Name</label><input id="calName" placeholder="z. B. Daniel, Familie" autocomplete="off"></div>
    <div class="field"><label>Geheime Adresse im iCal-Format</label><input id="calUrl" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" autocapitalize="off" autocomplete="off" spellcheck="false"></div>
    <p class="note">Google Kalender im Browser → Einstellungen → links den Kalender wählen → „Kalender integrieren“ → „Geheime Adresse im iCal-Format“ kopieren. Die Kalender gelten automatisch auf allen Madhouse-Geräten (gespeichert als Kommentar am Todoist-Projekt „Haushalt“).</p>
    <div class="btnrow"><button class="pill" id="calClose">Fertig</button><button class="pill pri" id="calAdd">Hinzufügen</button></div>`);
  $('#calClose').onclick = closeSheet;
  $('#calW').onclick = () => openCalw();
  if ($('#calNow')) $('#calNow').onclick = async () => { $('#calNow').textContent = 'Lädt …'; await syncShared(true).catch(() => { }); CALC.ts = 0; calBusy = false; await loadCal(true); openCals(); };
  $$('[data-calrm]').forEach(b => b.onclick = () => { CALS.splice(+b.dataset.calrm, 1); calsChanged(); openCals(); });
  $('#calAdd').onclick = () => {
    const url = $('#calUrl').value.trim(), name = $('#calName').value.trim() || 'Kalender ' + (CALS.length + 1);
    if (!/^(https|webcal):\/\/.+/.test(url)) return toast('Bitte die komplette Adresse einfügen');
    CALS.push({ name, url, color: CAL_COLORS[CALS.length % CAL_COLORS.length] }); calsChanged(); openCals();
  };
}

// ---------- Termine eintragen: Kalender-Brücke (Google Apps Script im Konto des Kalenderbesitzers) ----------
// Die App kann sich in der Android-Hülle nicht bei Google anmelden. Das Skript läuft als Web-App im eigenen Google-Konto,
// trägt Termine in den Familienkalender ein und liefert sie ohne iCal-Verzögerung. Zugang über einen Schlüssel aus der App.
let CALW = LS.get('calw', null);
const calId = () => { for (const c of CALS) { const m = /\/ical\/([^/]+)\/private/.exec(c.url || ''); if (m) return decodeURIComponent(m[1]); } return ''; };
function calwScript(key, id) {
  return `// Madhouse Planner – Kalender-Brücke für den Familienkalender
// Bereitstellen als Web-App: Ausführen als „Ich“, Zugriff „Jeder“. Den Schlüssel nicht weitergeben.
const KEY = '${key}';
const CAL_ID = '${id}';

function doGet(e) { return out(handle((e && e.parameter) || {})); }
function doPost(e) { let b = {}; try { b = JSON.parse(e.postData.contents); } catch (x) { } return out(handle(b)); }

function handle(b) {
  if (b.k !== KEY) return { ok: false, err: 'key' };
  const cal = (CAL_ID && CalendarApp.getCalendarById(CAL_ID)) || CalendarApp.getCalendarsByName('Familie')[0] || CalendarApp.getDefaultCalendar();
  const tz = cal.getTimeZone();
  if (b.a === 'add') {
    const t = String(b.t || '').slice(0, 200) || 'Termin';
    let ev;
    if (b.ad) {
      const d = b.d.split('-').map(Number);
      ev = cal.createAllDayEvent(t, new Date(d[0], d[1] - 1, d[2], 12));
    } else ev = cal.createEvent(t, new Date(b.s), new Date(b.e));
    if (b.n) ev.setDescription(String(b.n).slice(0, 2000));
    return { ok: true, ev: map(ev, tz) };
  }
  if (b.a === 'del') { const ev = cal.getEventById(String(b.id || '')); if (ev) ev.deleteEvent(); return { ok: true }; }
  const from = new Date(Date.now() - 86400000), to = new Date(Date.now() + 16 * 86400000);
  return { ok: true, cal: cal.getName(), id: cal.getId(), ev: cal.getEvents(from, to).map(x => map(x, tz)) };
}
function map(x, tz) {
  const ad = x.isAllDayEvent();
  return { id: x.getId(), t: x.getTitle(), ad: ad,
    s: ad ? Utilities.formatDate(x.getAllDayStartDate(), tz, 'yyyy-MM-dd') : x.getStartTime().getTime(),
    e: ad ? Utilities.formatDate(x.getAllDayEndDate(), tz, 'yyyy-MM-dd') : x.getEndTime().getTime() };
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;
}
async function calwCall(body, w) {
  w = w || CALW;
  if (!w) throw new Error('nicht verbunden');
  const txt = await http(w.url, { method: 'POST', body: JSON.stringify(Object.assign({ k: w.key }, body)) });
  let j; try { j = JSON.parse(txt); } catch (e) { throw Object.assign(new Error('Antwort unlesbar'), { bad: true }); }
  if (!j.ok) throw Object.assign(new Error(j.err === 'key' ? 'Schlüssel passt nicht' : 'Fehler im Skript'), { key: j.err === 'key' });
  return j;
}
const dParse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
function calwEv(x, col, name) {
  return x.ad ? { id: x.id, t: x.t, s: dParse(x.s), e: dParse(x.e), allDay: true, col, cal: name } : { id: x.id, t: x.t, s: +x.s, e: +x.e, allDay: false, col, cal: name };
}
const famCol = () => { const i = CALS.findIndex(c => calId() && decodeURIComponent(c.url).includes(calId())); return i >= 0 ? (CALS[i].color || CAL_COLORS[i % CAL_COLORS.length]) : CAL_COLORS[0]; };
// Wann? aus „morgen 15 Uhr“, „am 20.12. um 18:30“, „Montag 9 Uhr“, „um 14 Uhr“
function parseWhen(s) {
  if (!s) return null;
  s = String(s).toLowerCase();
  const base = new Date(now()); base.setHours(0, 0, 0, 0);
  const plus = n => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
  let d = null, rest = s;
  const dm = /(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?(?!\d|\s*uhr)/.exec(s);
  if (dm && +dm[2] >= 1 && +dm[2] <= 12) {
    let y = dm[3] ? +dm[3] : base.getFullYear(); if (y < 100) y += 2000;
    d = new Date(y, +dm[2] - 1, +dm[1]);
    if (!dm[3] && d < base) d = new Date(y + 1, +dm[2] - 1, +dm[1]);
    if (d.getDate() !== +dm[1]) d = null;
    rest = s.replace(dm[0], ' ');
  } else if (/übermorgen/.test(s)) d = plus(2);
  else if (/morgen/.test(s)) d = plus(1);
  else if (/heute/.test(s)) d = base;
  else if (/nächste\w*\s+woche/.test(s)) d = plus(((8 - base.getDay()) % 7) || 7);
  else {
    const w = /(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)/.exec(s);
    if (w) d = plus(((['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'].indexOf(w[1]) - base.getDay() + 7) % 7) || 7);
  }
  const tm = /(\d{1,2})(?:[:.](\d{2}))?\s*uhr|um\s+(\d{1,2})(?:[:.](\d{2}))?|\b(\d{1,2}):(\d{2})\b/.exec(rest);
  let time = null;
  if (tm) {
    const h = +(tm[1] || tm[3] || tm[5]), mi = +(tm[2] || tm[4] || tm[6] || 0);
    if (h < 24 && mi < 60) time = pad(h) + ':' + pad(mi);
  }
  if (!d && time) d = base;
  return d ? { date: ymd(d), time } : null;
}
const evWhen = ev => ev.allDay ? `${dayShort(ymd(new Date(ev.s))).replace(', ', ' ')} · ganztägig` : `${dayShort(ymd(new Date(ev.s))).replace(', ', ' ')} · ${hm(new Date(ev.s))} Uhr`;
// Termin anlegen: sofort sichtbar, dann über die Brücke
async function addEvent(o) {
  const tmp = 'tmp' + Date.now();
  const ev = o.allDay ? { id: tmp, t: o.t, s: dParse(o.date), e: dParse(o.date) + 86400000, allDay: true } : { id: tmp, t: o.t, s: o.s, e: o.e, allDay: false };
  Object.assign(ev, { col: famCol(), cal: 'Familie', pend: true });
  CALC.ev = CALC.ev.concat([ev]).sort((a, b) => a.s - b.s);
  if (S.hub) renderHub();
  try {
    const j = await calwCall(o.allDay ? { a: 'add', t: o.t, ad: true, d: o.date } : { a: 'add', t: o.t, s: o.s, e: o.e });
    const real = calwEv(j.ev, ev.col, 'Familie');
    CALC.ev = CALC.ev.map(x => x.id === tmp ? real : x); LS.set('calcache', CALC);
    if (S.hub) renderHub();
    snack(`Termin eingetragen: ${o.t} · ${evWhen(real)}`, 'Rückgängig', async () => {
      CALC.ev = CALC.ev.filter(x => x.id !== real.id); if (S.hub) renderHub();
      try { await calwCall({ a: 'del', id: real.id }); toast('Termin entfernt'); } catch (e) { toast('Entfernen hat nicht geklappt'); CALC.ts = 0; loadCal(true); }
    });
  } catch (e) {
    CALC.ev = CALC.ev.filter(x => x.id !== tmp); if (S.hub) renderHub();
    snack(e.key ? 'Kalender-Brücke: Schlüssel passt nicht' : 'Termin nicht eingetragen – keine Verbindung', 'Nochmal', () => openTermin(o));
  }
}
// Termin aus Schnelleingabe („Kinderarzt morgen 15 Uhr“)
function termFromParsed(p) {
  const title = p.text.charAt(0).toUpperCase() + p.text.slice(1);
  const w = parseWhen(p.due);
  if (!w) return openTermin({ t: title });
  if (!w.time) return addEvent({ t: title, allDay: true, date: w.date });
  const s = new Date(w.date + 'T' + w.time + ':00').getTime();
  addEvent({ t: title, allDay: false, s, e: s + 3600000 });
}
function openTermin(pre) {
  pre = pre || {};
  if (!CALW) return openCalw(true);
  const t0 = new Date(now()); t0.setHours(0, 0, 0, 0);
  const nextH = new Date(now()); nextH.setMinutes(0, 0, 0); nextH.setHours(nextH.getHours() + 1);
  let date = pre.date || (pre.s ? ymd(new Date(pre.s)) : ymd(nextH.getHours() < 7 ? t0 : nextH));
  let time = pre.s ? hm(new Date(pre.s)) : (pre.time || hm(nextH));
  let allDay = !!pre.allDay, dur = pre.s && pre.e ? Math.round((pre.e - pre.s) / 60000) : 60;
  const DURS = [[30, '30 min'], [60, '1 Std.'], [90, '1½ Std.'], [120, '2 Std.'], [180, '3 Std.']];
  const dayBtns = () => [[0, 'Heute'], [1, 'Morgen'], [2, 'Übermorgen']].map(([n, l]) => { const v = ymd(new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + n)); return `<button class="chip ${date === v ? 'on' : ''}" data-tday="${v}">${l}</button>`; }).join('');
  sheet(`<h2>Termin im Familienkalender</h2>
    <div class="inp"><input id="tmT" placeholder="Was? z. B. Kinderarzt Malea" enterkeyhint="done" autocomplete="off" value="${esc(pre.t || '')}">${canListen() ? `<button class="ibtn" data-mic="tmT" aria-label="Sprechen">${I.mic(22)}</button>` : ''}</div>
    <div class="tm-f"><label>Tag</label><div class="chips" id="tmDays">${dayBtns()}</div><input type="date" id="tmD" value="${date}" class="tm-in"></div>
    <div class="tm-f"><label>Uhrzeit</label><div class="tm-row"><input type="time" id="tmS" value="${time}" class="tm-in" ${allDay ? 'disabled' : ''}><button class="chip ${allDay ? 'on' : ''}" id="tmAd">Ganztägig</button></div></div>
    <div class="tm-f" id="tmDurF" ${allDay ? 'hidden' : ''}><label>Dauer</label><div class="chips" id="tmDur">${DURS.map(([m, l]) => `<button class="chip ${dur === m ? 'on' : ''}" data-tdur="${m}">${l}</button>`).join('')}</div></div>
    <p class="note" id="tmSum"></p>
    <div class="btnrow"><button class="pill" id="tmX">Abbrechen</button><button class="pill pri" id="tmGo">Eintragen</button></div>`);
  const sum = () => {
    const d = new Date(date + 'T00:00:00');
    $('#tmSum').textContent = isNaN(d) ? '' : `${dayLong(date)}${allDay ? ', ganztägig' : `, ${time}–${hm(new Date(new Date(date + 'T' + time + ':00').getTime() + dur * 60000))} Uhr`} · Kalender „Familie“`;
  };
  // Text mit Datum („morgen 15 Uhr“) füllt die Felder
  $('#tmT').addEventListener('input', () => {
    const w = parseWhen(RE_DATE.exec($('#tmT').value) ? RE_DATE.exec($('#tmT').value)[0] : '');
    if (w) { date = w.date; $('#tmD').value = date; $('#tmDays').innerHTML = dayBtns(); if (w.time) { time = w.time; $('#tmS').value = time; } sum(); }
  });
  $('#tmDays').addEventListener('click', e => { const b = e.target.closest('[data-tday]'); if (!b) return; date = b.dataset.tday; $('#tmD').value = date; $('#tmDays').innerHTML = dayBtns(); sum(); });
  $('#tmD').onchange = () => { date = $('#tmD').value || date; $('#tmDays').innerHTML = dayBtns(); sum(); };
  $('#tmS').onchange = () => { time = $('#tmS').value || time; sum(); };
  $('#tmAd').onclick = () => { allDay = !allDay; $('#tmAd').classList.toggle('on', allDay); $('#tmS').disabled = allDay; $('#tmDurF').hidden = allDay; sum(); };
  $('#tmDur').addEventListener('click', e => { const b = e.target.closest('[data-tdur]'); if (!b) return; dur = +b.dataset.tdur; $$('#tmDur .chip').forEach(c => c.classList.toggle('on', c === b)); sum(); });
  $('#tmX').onclick = closeSheet;
  const go = () => {
    let t = $('#tmT').value.trim();
    const m = RE_DATE.exec(t); if (m) t = (t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
    t = t.replace(/^termin\s*[:,-]?\s*/i, '').replace(/[\s.,;:–-]+$/, '');
    if (!t) { toast('Bitte eintragen, was ansteht'); return $('#tmT').focus(); }
    t = t.charAt(0).toUpperCase() + t.slice(1);
    closeSheet();
    if (allDay) return addEvent({ t, allDay: true, date });
    const s = new Date(date + 'T' + time + ':00').getTime();
    addEvent({ t, allDay: false, s, e: s + dur * 60000 });
  };
  $('#tmGo').onclick = go;
  $('#tmT').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  sum();
  setTimeout(() => { if (!pre.t) $('#tmT').focus(); }, 80);
}
function newKey() { const a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c])); }
function openCalw(fromTermin, msg) {
  let pend = LS.get('calw-pend', '');
  if (!pend) { pend = newKey(); LS.set('calw-pend', pend); }
  const id = calId();
  const code = calwScript(pend, id);
  sheet(`<h2>Termine aus der App eintragen</h2>
    ${CALW ? `<p class="note ok-note">Verbunden. Termine landen im Kalender „Familie“ und erscheinen sofort im Hub – auf allen Madhouse-Geräten.</p>` : `<p class="note">${fromTermin ? 'Dafür einmal die Kalender-Brücke einrichten. ' : ''}Die Brücke ist ein kleines Skript in deinem Google-Konto. Es trägt Termine in den Familienkalender ein und zeigt neue Termine sofort im Hub. Am einfachsten am Computer in der Web-Version einrichten, danach gilt es auf allen Geräten.</p>`}
    ${id ? '' : '<p class="note warn-note">Tipp: Erst unter „Familienkalender“ die iCal-Adresse von „Familie“ eintragen, dann weiß das Skript, welcher Kalender gemeint ist. Sonst nimmt es den Kalender namens „Familie“.</p>'}
    <ol class="steps">
      <li><b>Skript kopieren</b><span>Es enthält einen geheimen Schlüssel, der nur zu deinen Geräten passt.</span><button class="pill pri cw-copy" id="cwCopy">Skript kopieren</button><textarea id="cwCode" class="code" readonly rows="4">${esc(code)}</textarea></li>
      <li><b>In Google einfügen</b><span>script.google.com öffnen (mit dem Konto, dem „Familie“ gehört) → „Neues Projekt“ → alles markieren, durch das Skript ersetzen → Speichern.</span></li>
      <li><b>Als Web-App bereitstellen</b><span>„Bereitstellen“ → „Neue Bereitstellung“ → Zahnrad → „Web-App“. Ausführen als: „Ich“. Zugriff: „Jeder“. → „Bereitstellen“ → Zugriff autorisieren. Zeigt Google „Diese App wurde nicht überprüft“: „Erweitert“ → „Zu … wechseln“. Es ist dein eigenes Skript.</span></li>
      <li><b>Web-App-URL hier einfügen</b><div class="inp" style="margin-top:6px"><input id="cwUrl" placeholder="https://script.google.com/macros/s/…/exec" autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="url" value="${esc(CALW ? CALW.url : '')}"><button class="go" id="cwPaste" style="width:auto;padding:0 16px;border-radius:12px">Einfügen</button></div></li>
    </ol>
    ${msg ? `<p class="note" style="color:${msg.ok ? 'var(--ok, #2E7D4F)' : '#B3542F'}">${esc(msg.t)}</p>` : ''}
    <div class="btnrow">${CALW ? '<button class="pill" id="cwOff">Trennen</button>' : '<button class="pill" id="cwX">Später</button>'}<button class="pill pri" id="cwGo">${CALW ? 'Erneut prüfen' : 'Verbinden'}</button></div>`);
  $('#cwCopy').onclick = async () => { try { await navigator.clipboard.writeText(code); toast('Skript kopiert'); } catch (e) { const ta = $('#cwCode'); ta.focus(); ta.select(); try { document.execCommand('copy'); toast('Skript kopiert'); } catch (x) { toast('Bitte das Feld lange drücken und kopieren'); } } };
  $('#cwPaste').onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t) $('#cwUrl').value = t.trim(); } catch (e) { $('#cwUrl').focus(); toast('Lange ins Feld tippen und „Einfügen“ wählen'); } };
  if ($('#cwX')) $('#cwX').onclick = closeSheet;
  if ($('#cwOff')) $('#cwOff').onclick = () => { CALW = null; LS.set('calw', null); calsChanged(); openCalw(false, { ok: true, t: 'Getrennt. Der Hub liest wieder nur die iCal-Adresse.' }); };
  $('#cwGo').onclick = async () => {
    const url = $('#cwUrl').value.trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\/.+/.test(url)) return openCalw(fromTermin, { t: 'Bitte die Web-App-URL von script.google.com einfügen (endet auf /exec).' });
    const tries = [CALW && CALW.url === url ? CALW.key : null, pend].filter(Boolean);
    $('#cwGo').textContent = 'Prüfe …';
    let err = null;
    for (const key of tries) {
      try {
        const j = await calwCall({ a: 'list' }, { url, key });
        CALW = { url, key }; LS.set('calw', CALW); LS.set('calw-pend', '');
        calsChanged();
        const col = famCol();
        CALC = { ts: Date.now(), ev: (j.ev || []).map(x => calwEv(x, col, j.cal)).sort((a, b) => a.s - b.s), err: '' }; LS.set('calcache', CALC);
        if (S.hub) renderHub();
        return fromTermin ? (toast(`Verbunden mit „${j.cal}“`), openTermin()) : openCalw(false, { ok: true, t: `Verbunden mit Kalender „${j.cal}“ · ${j.ev ? j.ev.length : 0} Termine in den nächsten zwei Wochen.` });
      } catch (e) { err = e; }
    }
    openCalw(fromTermin, { t: err && err.key ? 'Das Skript hat einen anderen Schlüssel. Bitte das Skript hier neu kopieren, ersetzen und als neue Version bereitstellen.' : err && err.bad ? 'Die Adresse antwortet nicht wie erwartet. Ist die Bereitstellung als Web-App mit Zugriff „Jeder“ eingestellt?' : 'Keine Verbindung zur Brücke. Adresse und Netz prüfen.' });
    $('#cwUrl').value = url;
  };
}

// ---------- Heute erledigt (für Hub und Fortschritt) ----------
let COMPLETED = { day: '', items: [], ts: 0 };
async function loadCompleted() {
  if (!S.token || !S.cfg || (COMPLETED.day === today() && Date.now() - COMPLETED.ts < 90000)) return;
  try {
    const d = new Date(now()); d.setHours(0, 0, 0, 0);
    const since = d.toISOString().replace(/\.\d{3}Z$/, 'Z'), until = new Date(d.getTime() + 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const r = await api('GET', `/tasks/completed/by_completion_date?since=${since}&until=${until}&limit=200`);
    const items = (r && (r.items || r.results)) || [];
    COMPLETED = { day: today(), ts: Date.now(), items: items.map(t => ({ id: String(t.id || t.task_id), content: t.content, project_id: String(t.project_id), section_id: t.section_id ? String(t.section_id) : null })) };
    if (S.hub) renderHub();
  } catch (e) { COMPLETED.ts = Date.now(); }
}
const RE_DAILY = /jeden\s+tag|täglich|every\s*day|daily|alle\s+1\s+tag/i;
const isDaily = t => t.due && t.due.is_recurring && RE_DAILY.test(t.due.string || '');
// Tägliche Aufgaben springen beim Abhaken auf morgen: bis Mitternacht zählen sie als heute erledigt.
const dailyDone = t => isDaily(t) && dueOf(t) && dueOf(t).date === addDays(today(), 1);
function doneToday() {
  const out = [], seen = new Set();
  const add = x => { if (!x || seen.has(x.id) || seen.has('c:' + x.content)) return; seen.add(x.id); seen.add('c:' + x.content); out.push(x); };
  if (S.done.day === today()) S.done.items.filter(x => x.project_id === S.cfg.haushalt && !(x.labels || []).includes('muell')).forEach(add);
  if (COMPLETED.day === today()) COMPLETED.items.filter(x => x.project_id === S.cfg.haushalt && x.section_id !== sec('Müll') && x.section_id !== sec('Wäsche')).forEach(add);
  S.tasks.filter(t => isAufgabe(t) && dailyDone(t)).forEach(add);
  return out;
}
const undated = () => S.tasks.filter(t => isAufgabe(t) && !t.due && !isTermin(t));

function ring(pct, sz, col) {
  const r = sz / 2 - 6, c = 2 * Math.PI * r;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="9"/>
    <circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${sz / 2} ${sz / 2})"/></svg>`;
}
const bigBin = b => `<svg class="bbin" width="46" height="62" viewBox="0 0 46 62"><rect x="3" y="6" width="40" height="7" rx="3" fill="var(--${b[0]})"/><path d="M6 15h34l-3 41a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z" fill="var(--${b[0]})"/><path d="M15 22v30M23 22v30M31 22v30" stroke="rgba(255,255,255,.28)" stroke-width="2.4" stroke-linecap="round"/><rect x="17" y="2" width="12" height="5" rx="2" fill="var(--${b[0]})"/></svg>`;
function greet() { const h = now().getHours(); return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Schönen Tag' : h < 22 ? 'Guten Abend' : 'Gute Nacht'; }

// ---------- Farbthemen (Hub): Fröhlich, Klassisch, Weihnachten, Neujahr, Automatisch ----------
const FARBEN = [['auto', 'Automatisch'], ['froh', 'Fröhlich'], ['klassisch', 'Klassisch'], ['xmas', 'Weihnachten'], ['ny', 'Neujahr']];
const farbWahl = () => LS.get('farbe', 'auto');
function farbe() {
  const f = farbWahl(); if (f !== 'auto') return f;
  const d = new Date(now()), m = d.getMonth(), t = d.getDate();
  if (m === 11 && t <= 26) return 'xmas';
  if ((m === 11 && t >= 27) || (m === 0 && t <= 6)) return 'ny';
  return 'froh';
}
// Zeile unter dem Datum: Countdown statt Sonnenzeit an besonderen Tagen
function festZeile() {
  const f = farbe(), d = new Date(now()), m = d.getMonth(), t = d.getDate();
  if (f === 'xmas' && m === 11) {
    if (t < 24) { const n = 24 - t; return `Noch ${n} ${n === 1 ? 'Tag' : 'Tage'} bis Heiligabend`; }
    if (t === 24) return 'Heute ist Heiligabend';
    if (t <= 26) return 'Frohe Weihnachten';
  }
  if (f === 'ny') {
    if (m === 11 && t === 31) { const end = new Date(d.getFullYear() + 1, 0, 1).getTime(), left = Math.max(0, end - d.getTime()), h = Math.floor(left / 3600000), mi = Math.floor(left % 3600000 / 60000); return `Noch ${h ? h + ' Std. ' : ''}${mi} Min. bis ${d.getFullYear() + 1}`; }
    if (m === 0 && t === 1) return `Frohes neues Jahr ${d.getFullYear()}`;
  }
  return '';
}
// Deko-Ebene hinter (Schnee, Feuerwerk) und über den Kacheln (Lichterkette)
let fwTimer = null;
function themeDeco() {
  const f = S.hub ? farbe() : '';
  document.body.dataset.farbe = f;
  let el = $('#thdeco');
  if (!S.hub || (f !== 'xmas' && f !== 'ny')) { if (el) el.remove(); fwStop(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'thdeco'; el.setAttribute('aria-hidden', 'true'); document.body.insertBefore(el, document.body.firstChild); }
  if (el.dataset.f === f) return;
  el.dataset.f = f;
  if (f === 'xmas') {
    fwStop();
    const t = Date.now() / 1000, rnd = i => { const x = Math.sin(i * 91.17 + 3.7) * 43758.5453; return x - Math.floor(x); };
    let snow = '';
    for (let i = 0; i < 46; i++) { const d = 9 + rnd(i) * 8; snow += `<i class="fx-snow" style="left:${(rnd(i + 1) * 100).toFixed(1)}%;--s:${(2.5 + rnd(i + 2) * 4).toFixed(1)}px;animation-duration:${d.toFixed(1)}s;animation-delay:-${((t + rnd(i + 3) * d) % d).toFixed(2)}s;opacity:${(.35 + rnd(i + 4) * .5).toFixed(2)}"></i>`; }
    const N = 26, cols = ['#E53935', '#FFC53D', '#43A047', '#42A5F5', '#FF7043'];
    let bulbs = '';
    for (let i = 0; i < N; i++) { const x = (i + .5) / N * 100, y = 10 + Math.sin(i * Math.PI / 2.5) * 5; bulbs += `<i class="bulb" style="left:${x.toFixed(2)}%;top:${y.toFixed(1)}px;--c:${cols[i % cols.length]};animation-delay:-${(rnd(i + 9) * 3).toFixed(2)}s"></i>`; }
    el.innerHTML = `<div class="sky-fx snowfall">${snow}</div><div class="garland"><svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="${Array.from({ length: N + 1 }, (_, i) => `${i ? 'L' : 'M'}${(i / N * 100).toFixed(2)} ${(6 + Math.sin((i - .5) * Math.PI / 2.5) * 5).toFixed(2)}`).join(' ')}" /></svg>${bulbs}</div>`;
  } else {
    el.innerHTML = '<canvas class="fw"></canvas>';
    fwStart(el.querySelector('canvas'));
  }
}
// Feuerwerk: nur alle paar Sekunden eine Rakete, dazwischen kein Zeichnen (schont den Akku)
function fwStop() { clearTimeout(fwTimer); fwTimer = null; }
function fwStart(cv, big) {
  fwStop();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d');
  const size = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
  size();
  const cols = ['#FFD54F', '#FF8A65', '#BA68C8', '#4FC3F7', '#FFFFFF', '#F06292', '#AED581'];
  const burst = () => {
    if (!cv.isConnected) return;
    if (document.hidden || nightDark) { fwTimer = setTimeout(burst, 8000); return; }
    size();
    const x = innerWidth * (.1 + Math.random() * .8), y = innerHeight * (.12 + Math.random() * .45), c = cols[Math.floor(Math.random() * cols.length)], c2 = cols[Math.floor(Math.random() * cols.length)];
    const ps = []; const n = big ? 110 : 70;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .1, v = (big ? 3.4 : 2.6) + Math.random() * (big ? 3.2 : 2.2); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 3 ? c : c2 }); }
    const t0 = performance.now(), T = 1700;
    (function step(ts) {
      const k = (ts - t0) / T;
      g.clearRect(0, 0, innerWidth, innerHeight);
      if (k >= 1 || !cv.isConnected) { fwTimer = setTimeout(burst, (big ? 1200 : 3500) + Math.random() * (big ? 1800 : 4500)); return; }
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const q of ps) { const ox = q.x, oy = q.y; q.vx *= .975; q.vy = q.vy * .975 + .045; q.x += q.vx; q.y += q.vy; g.globalAlpha = Math.max(0, 1 - k * k); g.strokeStyle = q.c; g.lineWidth = big ? 3.6 : 2.6; g.beginPath(); g.moveTo(ox - q.vx * 3, oy - q.vy * 3); g.lineTo(q.x, q.y); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
      requestAnimationFrame(step);
    })(t0);
  };
  fwTimer = setTimeout(burst, 600);
}

// ---------- Lebendiger Himmel (Uhr-Kachel und Ruhemodus) ----------
// Phase aus Sonnenauf- und -untergang, Wetter aus Open-Meteo; Bewegung läuft zeitbasiert weiter, auch wenn neu gezeichnet wird
function skyPhase() {
  const n = now().getTime();
  let rise = null, set = null;
  try { const d = WX.d, i = Math.max(0, d.daily.time.indexOf(today())); rise = new Date(d.daily.sunrise[i]).getTime(); set = new Date(d.daily.sunset[i]).getTime(); } catch (e) { }
  if (!rise || !set || isNaN(rise) || isNaN(set)) { const h = now().getHours(); return h < 7 || h >= 18 ? 'night' : h < 8 ? 'dawn' : h >= 16 ? 'dusk' : 'day'; }
  const M = 50 * 60000;
  if (n < rise - M || n > set + M) return 'night';
  if (n < rise + M) return 'dawn';
  if (n > set - M) return 'dusk';
  return 'day';
}
function sunInfo() {
  try {
    const d = WX.d, i = Math.max(0, d.daily.time.indexOf(today())), n = now().getTime();
    const rise = new Date(d.daily.sunrise[i]), set = new Date(d.daily.sunset[i]);
    if (n < rise.getTime()) return `Sonnenaufgang ${hm(rise)}`;
    if (n < set.getTime()) return `Sonnenuntergang ${hm(set)}`;
    const r2 = d.daily.sunrise[i + 1]; return r2 ? `Sonnenaufgang morgen ${hm(new Date(r2))}` : '';
  } catch (e) { return ''; }
}
function skyClass(w) {
  const ph = skyPhase(), k = w ? wxKind(w.code) : 'cloud';
  const wet = k === 'rain' || k === 'storm' ? 'rain' : k === 'snow' ? 'snow' : k === 'fog' ? 'fog' : k === 'cloud' ? 'cloud' : k === 'partly' ? 'partly' : 'clear';
  return { ph, wet, cls: `sky-${ph} wet-${wet}` };
}
// Teilchen: Regen, Schnee, Sterne, Wolken – feste Positionen, Phase aus der Uhrzeit (kein Springen beim Neuzeichnen)
function skyFx(w, dense) {
  const { ph, wet } = skyClass(w), t = Date.now() / 1000;
  const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const del = (i, dur) => `-${((t + rnd(i + 7) * dur) % dur).toFixed(2)}s`;
  let h = '';
  if (ph === 'night' && (wet === 'clear' || wet === 'partly')) for (let i = 0; i < (dense ? 70 : 28); i++) { const d = 3 + rnd(i + 3) * 3; h += `<i class="fx-star" style="left:${(rnd(i) * 100).toFixed(1)}%;top:${(rnd(i + 1) * 70).toFixed(1)}%;--s:${(1 + rnd(i + 2) * 1.6).toFixed(1)}px;animation-duration:${d.toFixed(1)}s;animation-delay:${del(i, d)}"></i>`; }
  if (ph === 'day' && wet === 'clear') h += '<i class="fx-sun"></i>';
  if ((ph === 'dawn' || ph === 'dusk') && (wet === 'clear' || wet === 'partly')) h += '<i class="fx-glow"></i>';
  if (wet === 'partly' || wet === 'cloud') for (let i = 0; i < (wet === 'cloud' ? 4 : 2); i++) { const d = 70 + rnd(i + 30) * 50; h += `<i class="fx-cloud" style="top:${(8 + rnd(i + 31) * 45).toFixed(0)}%;--w:${(40 + rnd(i + 32) * 30).toFixed(0)}%;animation-duration:${d.toFixed(0)}s;animation-delay:${del(i + 30, d)}"></i>`; }
  if (wet === 'rain') for (let i = 0; i < (dense ? 90 : 36); i++) { const d = .55 + rnd(i + 50) * .45; h += `<i class="fx-rain" style="left:${(rnd(i + 51) * 104 - 2).toFixed(1)}%;animation-duration:${d.toFixed(2)}s;animation-delay:${del(i + 50, d)};opacity:${(.25 + rnd(i + 52) * .45).toFixed(2)}"></i>`; }
  if (wet === 'snow') for (let i = 0; i < (dense ? 80 : 30); i++) { const d = 7 + rnd(i + 70) * 6; h += `<i class="fx-snow" style="left:${(rnd(i + 71) * 100).toFixed(1)}%;--s:${(2.5 + rnd(i + 72) * 3.5).toFixed(1)}px;animation-duration:${d.toFixed(1)}s;animation-delay:${del(i + 70, d)}"></i>`; }
  if (wet === 'fog') h += '<i class="fx-fog a"></i><i class="fx-fog b"></i>';
  return `<div class="sky-fx" aria-hidden="true">${h}</div>`;
}

// ---------- Erfolgsmoment: jemand hat heute alles erledigt ----------
function hubList() { const t0 = today(); return heuteDran().filter(x => !isTermin(x) || dueOf(x).date === t0).concat(undated()); }
function celebrate(p, at) {
  const P = PEOPLE.find(x => x[0] === p), name = P ? P[1] : '', col = P ? P[2] : '#1D4F91';
  const all = !hubList().length;
  const msg = all ? 'Alles erledigt für heute!' : `${name} hat alles geschafft!`;
  const x0 = at ? at.left + Math.min(at.width, 260) / 2 : innerWidth / 2, y0 = at ? at.top + at.height / 2 : innerHeight / 2;
  const b = document.createElement('div'); b.className = 'cele-msg'; b.style.cssText = `left:${x0}px;top:${y0}px;--pc:${col}`; b.textContent = msg;
  document.body.appendChild(b); setTimeout(() => b.remove(), 2600);
  vib(60);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'cele-fx'; cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
  document.body.appendChild(cv);
  const g = cv.getContext('2d'); g.scale(devicePixelRatio, devicePixelRatio);
  const cols = [col, col, '#1D4F91', '#F2C46F', '#FFFFFF', '#6FB7E8'];
  const N = all ? 150 : 80, ps = [];
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * (all ? 1.5 : 1.1), v = (all ? 9 : 7) + Math.random() * 7; ps.push({ x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: cols[i % cols.length], round: Math.random() < .3 }); }
  const t0 = performance.now(), T = all ? 2200 : 1700;
  (function step(ts) {
    const k = (ts - t0) / T; g.clearRect(0, 0, innerWidth, innerHeight);
    if (k >= 1) { cv.remove(); return; }
    for (const q2 of ps) {
      q2.vy += .32; q2.vx *= .985; q2.vy *= .985; q2.x += q2.vx; q2.y += q2.vy; q2.r += q2.vr;
      g.save(); g.globalAlpha = Math.min(1, 1.6 - k * 1.6); g.translate(q2.x, q2.y); g.rotate(q2.r); g.fillStyle = q2.c;
      if (q2.round) { g.beginPath(); g.arc(0, 0, q2.h * .7, 0, 6.28); g.fill(); } else g.fillRect(-q2.w / 2, -q2.h / 2, q2.w, q2.h);
      g.restore();
    }
    requestAnimationFrame(step);
  })(t0);
}

// ---------- Ruhemodus: nach einer Weile ohne Berührung eine große, ruhige Ansicht ----------
const AMB_DEF = 5; // Minuten, 0 = aus
const ambMin = () => { const v = LS.get('amb', AMB_DEF); return typeof v === 'number' ? v : AMB_DEF; };
let lastTouch = Date.now(), ambOn = false;
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastTouch = Date.now(); if (ambOn) ambHide(); }, { capture: true, passive: true }));
function ambBlocked() { return !S.hub || nightDark || S.cook.open || $('#ov').classList.contains('on') || ($('#alarm') && $('#alarm').classList.contains('on')) || ($('#night') && $('#night').classList.contains('on')); }
function ambCheck() {
  const m = ambMin();
  if (ambOn && ambBlocked()) return ambHide();
  if (!ambOn && m > 0 && !ambBlocked() && Date.now() - lastTouch > m * 60000) ambShow();
  else if (ambOn) ambPaint();
}
function ambShow() { ambOn = true; let el = $('#amb'); if (!el) { el = document.createElement('div'); el.id = 'amb'; document.body.appendChild(el); } ambPaint(); requestAnimationFrame(() => el.classList.add('on')); }
function ambHide() { ambOn = false; if (farbe() === 'ny' && $('#thdeco canvas')) fwStart($('#thdeco canvas')); else if (farbe() !== 'ny') fwStop(); const el = $('#amb'); if (el) { el.classList.remove('on'); setTimeout(() => { if (!ambOn && el.parentNode) el.remove(); }, 450); } }
function ambPaint() {
  const el = $('#amb'); if (!el) return;
  const w = wxNow(), sc = skyClass(w), d = now(), t0 = today();
  const chips = [];
  for (const t of TIMERS) chips.push(`<div class="am-c tm"><span>${esc(t.name)}</span><b data-tml="${t.id}">${fmtLeft(t.end - Date.now())}</b></div>`);
  const ev = CALC.ev.find(e => e.e > Date.now());
  if (ev) { const day = ymd(new Date(ev.s)), rd = relDay(day); chips.push(`<div class="am-c"><span>${ev.s <= Date.now() ? 'Jetzt' : rd === 'heute' ? (ev.allDay ? 'Heute' : 'Heute ' + hm(new Date(ev.s))) : rd === 'morgen' ? 'Morgen' + (ev.allDay ? '' : ' ' + hm(new Date(ev.s))) : dayShort(day).replace(', ', ' ')}</span><b>${esc(ev.t)}</b></div>`); }
  const p = nextPickup();
  if (p && p.day <= addDays(t0, 1)) chips.push(`<div class="am-c am-bin"><span>${p.day === t0 ? 'Heute Müllabfuhr' : 'Heute Abend raus'}</span><b>${esc(joinDe(p.bins.map(b => b[1])))}</b></div>`);
  const open = hubList().length;
  if (open) chips.push(`<div class="am-c"><span>Heute noch</span><b>${open} ${open === 1 ? 'Aufgabe' : 'Aufgaben'}</b></div>`);
  const shift = Math.round(Math.sin(d.getMinutes() / 60 * 6.28) * 18), shiftY = Math.round(Math.cos(d.getMinutes() / 60 * 6.28) * 12); // gegen Einbrennen
  el.className = (el.classList.contains('on') ? 'on ' : '') + sc.cls;
  const fb = farbe();
  el.dataset.farbe = fb;
  const deco = fb === 'xmas' ? `<div class="sky-fx am-snow">${Array.from({ length: 70 }, (_, i) => { const r = x => { const v = Math.sin((i + x) * 57.3 + 1.3) * 43758.5; return v - Math.floor(v); }; const dd = 8 + r(1) * 8; return `<i class="fx-snow" style="left:${(r(2) * 100).toFixed(1)}%;--s:${(3 + r(3) * 5).toFixed(1)}px;animation-duration:${dd.toFixed(1)}s;animation-delay:-${((Date.now() / 1000 + r(4) * dd) % dd).toFixed(2)}s"></i>`; }).join('')}</div>` : fb === 'ny' ? '<canvas class="fw am-fw"></canvas>' : '';
  el.innerHTML = `${skyFx(w, true)}${deco}<div class="am-in" style="transform:translate(${shift}px,${shiftY}px)">
    <div class="am-clock">${hm(d)}</div><div class="am-date">${esc(dayLong(t0))}</div>
    ${festZeile() ? `<div class="am-fest">${esc(festZeile())}</div>` : ''}
    ${w ? `<div class="am-wx">${wxIcon(w.code, w.day, 54)}<b>${deg(w.temp)}</b><span>${esc(WXT[w.code] || '')} · ${deg(w.max)} / ${deg(w.min)}</span></div>` : ''}
    ${chips.length ? `<div class="am-chips">${chips.join('')}</div>` : ''}</div>
    <div class="am-hint">Zum Öffnen tippen</div>`;
  const cv = el.querySelector('.am-fw'); if (cv) fwStart(cv, true); else if (farbe() !== 'ny') fwStop();
}
setInterval(ambCheck, 10000);

function renderHub() {
  const d = now(), t0 = today();
  loadWeather(); loadCompleted();
  const dran = heuteDran().filter(x => !isTermin(x) || dueOf(x).date === t0);
  const offen = undated();
  const done = doneToday();
  const total = dran.length + offen.length + done.length;
  const pct = total ? done.length / total : 1;
  const sub = x => dueOf(x) ? (dueOf(x).date < t0 ? 'seit ' + relDay(dueOf(x).date) : (dueOf(x).time ? dueOf(x).time + ' Uhr' : (isDaily(x) ? 'täglich' : ''))) : 'ohne Datum';
  const dRow = x => `<div class="it done"><span class="okc">${I.check(16)}</span><div class="tx"><b>${esc(x.content)}</b></div></div>`;
  // Heute nach Personen
  const groups = PEOPLE.map(([k, n, c]) => ({ k, n, c })).concat([{ k: '', n: 'Familie', c: 'var(--muted)' }]);
  let tl = klaerenCards();
  for (const g of groups) {
    const of = dran.concat(offen).filter(x => personOf(x) === g.k);
    const dn = done.filter(x => personOf(x) === g.k);
    if (!of.length) continue;
    tl += `<div class="pg" style="--pc:${g.c}"><div class="pg-h"><i></i>${esc(g.n)}<span>${dn.length}/${of.length + dn.length}</span></div>
      <div class="list">${of.map(x => itemHTML(x, { sub: sub(x) })).join('')}</div></div>`;
  }
  if (!dran.length && !offen.length && !S.tasks.some(isKlaeren)) tl += `<div class="t-free"><b>${done.length ? 'Alles erledigt.' : 'Nichts geplant.'}</b>${done.length ? 'Feierabend fürs Madhouse.' : 'Neue Aufgabe über „Neu“ oder das Mikrofon.'}</div>`;
  const soonT = S.tasks.filter(x => isH(x) && !isMuell(x) && !isWaesche(x) && !dailyDone(x) && dueOf(x) && dueOf(x).date > t0 && dueOf(x).date <= addDays(t0, 3))
    .sort((a, b) => dueOf(a).ts - dueOf(b).ts).slice(0, 4);
  if (soonT.length) tl += `<div class="t-sec">Demnächst</div><div class="nx">${soonT.map(x => `<div class="nx-r" data-open="${esc(x.id)}"><span class="nx-d ${isTermin(x) ? 'term' : ''}">${esc(relDay(dueOf(x).date) === 'morgen' ? 'Morgen' : dayShort(dueOf(x).date).split(',')[0])}${dueOf(x).time ? ' ' + dueOf(x).time : ''}</span><b>${esc(x.content)}</b>${personHTML(x)}</div>`).join('')}</div>`;
  // Müll
  const p = nextPickup();
  let muell = '';
  if (p) {
    const names = joinDe(p.bins.map(b => b[1]));
    const soon = p.day <= addDays(t0, 1);
    const days = Math.round((new Date(p.day + 'T12:00') - new Date(t0 + 'T12:00')) / 86400000);
    muell = `<${soon ? 'button' : 'div'} class="tile muell ${soon ? 'alert m-tap' : ''}" ${soon ? `data-muell="${esc(p.day)}" aria-label="${esc(names)} rausgestellt – abhaken"` : ''}><div class="m-main"><div class="t-h">Müllabfuhr</div><div class="m-row"><div class="bins-big">${p.bins.map(bigBin).join('')}</div>
      <div class="m-txt"><div class="m-when">${soon ? (p.day === t0 ? 'Heute' : 'Heute Abend raus') : days === 2 ? 'Übermorgen' : 'In ' + days + ' Tagen'}</div><div class="m-what">${esc(names)}${soon ? '' : ' · ' + esc(dayShort(p.day))}</div></div></div></div>
      ${soon ? `<span class="m-check" aria-hidden="true">${I.check(26)}</span>` : ''}</${soon ? 'button' : 'div'}>`;
  } else muell = `<div class="tile muell"><div class="m-main"><div class="t-h">Müllabfuhr</div><div class="m-what">Keine Termine eingetragen</div></div></div>`;

  const keep = {}; ['.t-list', '.fl-cards', '.cal-list'].forEach(k => { const el = $('#hub ' + k); if (el) keep[k] = el.scrollTop; });
  const w = wxNow();
  const ae = document.activeElement, keepQ = ae && ae.id === 'ckQ' ? { v: ae.value, a: ae.selectionStart } : null;
  $('#hub').innerHTML = `
  <div class="tile today"><div class="t-row"><div><div class="t-h">Heute</div><div class="t-sub">${total ? `${done.length} von ${total} erledigt` : esc(dayLong(t0))}</div></div>
      <div class="t-ring">${ring(pct, 64, 'var(--ok)')}<span>${total ? Math.round(pct * 100) + '%' : '✓'}</span></div></div>
    <div class="t-list">${tl}</div>
    <div class="t-add">${canListen() ? `<button class="pill" id="hubMic" aria-label="Sprechen">${I.mic(24)}</button>` : ''}<button class="pill" id="hubTerm" data-termin="1" aria-label="Termin eintragen">${I.kalender(20)}<span>Termin</span></button><button class="pill pri" id="hubAdd">${I.plus(22)} Neu</button><button class="pill" id="hubGear" aria-label="Einstellungen">${I.gear(22)}</button></div></div>
  <div class="tile cw ${skyClass(w).cls}">${skyFx(w, false)}
    <div class="cw-top"><div><div class="clock">${hm(d)}</div><div class="date">${esc(dayLong(t0))}</div>${festZeile() ? `<div class="sun fest">${esc(festZeile())}</div>` : w && sunInfo() ? `<div class="sun">${esc(sunInfo())}</div>` : ''}</div>
      ${w ? `<div class="cw-now">${wxIcon(w.code, w.day, 58)}<div><div class="wx-temp">${deg(w.temp)}</div><div class="wx-txt">${deg(w.max)} / ${deg(w.min)}</div></div></div>` : ''}</div>
    ${w ? `<div class="wx-hours">${w.hours.slice(0, 3).map(h => `<div><span>${h.t}</span>${wxIcon(h.code, h.day, 28)}<b>${deg(h.temp)}</b></div>`).join('')}${w.tomorrow ? `<div class="wx-tm"><span>Morgen</span>${wxIcon(w.tomorrow.code, 1, 28)}<b>${deg(w.tomorrow.max)}</b></div>` : ''}</div>` : '<div class="wx-wait">Wetter wird geladen …</div>'}
</div>
  ${timerTile()}
  ${muell}
  ${calTile()}
  ${cookTile()}
  ${skyTile()}`;
  themeDeco();
  fitCook();
  if (keepQ) { const q = $('#ckQ'); if (q) { q.value = keepQ.v; q.focus(); try { q.setSelectionRange(keepQ.a, keepQ.a); } catch (e) { } } }
  for (const k in keep) { const el = $('#hub ' + k); if (el) el.scrollTop = keep[k]; }
  renderNight();
}
// Nachtruhe: von „aus“ bis „an“ (Standard 20:00–06:00) Bildschirm aus oder gedimmte Uhr
const SCR_DEF = { mode: 'off', off: '20:00', on: '06:00' };
const scr = () => Object.assign({}, SCR_DEF, LS.get('scr', {}));
const mins = t => { const [h, m] = String(t).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
function isNight() {
  const c = scr(), d = now(), t = d.getHours() * 60 + d.getMinutes(), a = mins(c.off), b = mins(c.on);
  return a > b ? (t >= a || t < b) : (t >= a && t < b);
}
let nightDark = null;
function setNightDark(dark) {
  if (dark === nightDark) return;
  nightDark = dark;
  if (AND && AND.nightMode) AND.nightMode(dark);
  else if (dark) { wakeSet(false); awake = false; }
  if (!dark) render();
}
function applyScreenPlan() {
  if (!AND) return;
  const c = scr();
  try { if (AND.hubWindow) AND.hubWindow(!!S.hub && c.mode === 'off'); } catch (e) { }
  try { if (AND.scheduleWake) { const [h, m] = c.on.split(':').map(Number); AND.scheduleWake(S.hub && c.mode === 'off' ? h : -1, m || 0); } } catch (e) { }
}
function renderNight() {
  const el = $('#night');
  const on = S.hub && isNight() && Date.now() > S.nightOff && !$('#ov').classList.contains('on') && !S.cook.open;
  el.classList.toggle('on', on);
  const off = on && scr().mode === 'off';
  el.classList.toggle('black', off);
  setNightDark(off);
  if (!on) return;
  if (off) { el.innerHTML = `<div class="nt dimhint">Nachtruhe bis ${esc(scr().on)} Uhr · zum Aufwecken tippen</div>`; return; }
  const p = nextPickup();
  const tomorrow = p && p.day === addDays(today(), 1);
  const w = wxNow();
  el.innerHTML = `<div class="clock">${hm(now())}</div>${w ? `<div class="nt">${deg(w.temp)} · ${esc(WXT[w.code] || '')}${w.tomorrow ? ` · morgen ${deg(w.tomorrow.max)}` : ''}</div>` : ''}${tomorrow ? `<div class="bins">${p.bins.map(binHTML).join('')}</div><div class="nt">Morgen: ${esc(joinDe(p.bins.map(b => b[1])))}</div>` : ''}`;
}

// ---------- Kopf und Navigation ----------
const TITLES = { heute: 'Heute', einkauf: 'Einkauf', haushalt: 'Haushalt', kalender: 'Kalender' };
function renderHeader() {
  const n = S.tasks.filter(isE).length;
  const subs = {
    heute: dayLong(today()),
    einkauf: `${n} ${n === 1 ? 'Artikel' : 'Artikel'} · ${S.store}${S.shop ? ' · Bildschirm bleibt an' : ''}`,
    haushalt: `${S.tasks.filter(isAufgabe).length} offen`,
    kalender: 'Die nächsten zwei Wochen',
  };
  $('#htitle').textContent = TITLES[S.screen];
  const dot = S.syncState === 'ok' ? '' : S.syncState === 'wait' ? 'wait' : 'off';
  $('#hsub').innerHTML = `<span class="sync ${dot}" title="${S.syncState === 'ok' ? 'synchron' : S.syncState === 'wait' ? 'wartet auf Netz' : 'nicht verbunden'}"></span>${esc(subs[S.screen])}`;
  $('#bSettings').innerHTML = S.me ? `<span class="av">${esc(S.me.initial)}</span>` : I.gear(22);
  $$('nav .navi').forEach(b => b.classList.toggle('on', b.dataset.go === S.screen));
  const kl = S.tasks.filter(isKlaeren).length;
  const bh = $('nav [data-go=heute] .badge');
  if (bh) bh.textContent = kl, bh.style.display = kl ? '' : 'none';
}
function render() {
  if (!S.token || !S.cfg) return;
  document.body.classList.toggle('hub', !!S.hub);
  if (!S.hub) themeDeco();
  document.body.classList.toggle('shop', S.shop && S.screen === 'einkauf');
  keepAwake((!!S.hub && !nightDark) || (S.shop && S.screen === 'einkauf') || S.cook.open);
  if (S.hub) { renderHub(); return; }
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + S.screen));
  renderHeader();
  ({ heute: renderHeute, einkauf: renderEinkauf, haushalt: renderHaushalt, kalender: renderKalender })[S.screen]();
}
function go(screen) {
  $('#snack').classList.remove('on');
  if (S.shop && screen !== 'einkauf') endShop();
  S.screen = screen; LS.set('screen', screen);
  $('#main').scrollTop = 0;
  render();
}

// ---------- Bildschirm wach halten ----------
let wakeLock = null, awake = false;
async function keepAwake(on) {
  if (on === awake) return;
  awake = on;
  if (AND && AND.keepScreenOn) { AND.keepScreenOn(on); return; }
  await wakeSet(on);
}
async function wakeSet(on) {
  try {
    if (on && navigator.wakeLock && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { const l = wakeLock; wakeLock = null; await l.release(); }
  } catch (e) { wakeLock = null; }
}
// iPhone und Browser geben die Sperre beim Wechsel in den Hintergrund frei: beim Zurückkommen neu anfordern
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && awake && !AND) wakeSet(true);
});
// Manche Safari-Versionen verlangen eine Berührung: bei jedem Tippen nachholen, falls sie fehlt
document.addEventListener('pointerdown', () => { if (awake && !AND && !wakeLock) wakeSet(true); }, { passive: true });

// ---------- Einkaufen ----------
function addEinkauf(text, silent) {
  const items = SORT.zerlegen(String(text).replace(/\s+(kaufen|besorgen|mitbringen|holen)\b/gi, ''));
  if (!items.length) return [];
  const added = [];
  for (const a of items) {
    const m = SORT.menge(a);
    if (!m.name) continue;
    const ex = S.tasks.find(t => isE(t) && nameOf(t) === m.name.toLowerCase());
    if (ex) {
      const e = SORT.menge(ex.content);
      const neu = e.unit === m.unit ? { n: e.n + m.n, unit: e.unit, name: e.name } : { n: m.n, unit: m.unit, name: e.name };
      updateTask(ex, { content: SORT.mengeTitel(neu) });
      added.push(SORT.mengeTitel(neu));
    } else {
      const g = SORT.abteilung(m.name);
      addTask({ content: SORT.mengeTitel(m), project_id: S.cfg.einkauf, section_id: S.cfg.secE[g] || S.cfg.secE['Sonstiges'] });
      added.push(SORT.mengeTitel(m));
    }
    const key = SORT.mengeTitel({ n: 1, unit: '', name: m.name });
    S.freq[key] = (S.freq[key] || 0) + 1;
  }
  LS.set('freq', S.freq);
  render();
  if (!silent) snack(`${joinDe(added)} auf der Liste`);
  return added;
}
function startShop() { S.shop = true; S.shopOrder = []; S.showDone = false; render(); }
function endShop() {
  if (S.shopOrder.length && !LS.get('order-manual-' + S.store, false)) {
    const old = shopOrderFor(S.store);
    LS.set('order-' + S.store, S.shopOrder.concat(old.filter(n => !S.shopOrder.includes(n))));
  }
  S.shop = false; S.shopOrder = []; render();
}

// ---------- Schnelleingabe ----------
const RE_REC = /\b(jeden|jede|jedes|alle\s+\d+\s+\w+|täglich|wöchentlich|monatlich|werktags)\b.*$/i;
const RE_DATE = /(?<![\wäöüÄÖÜß])(?:bis\s+)?(?:am\s+)?(übermorgen|heute|morgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|nächste\w*\s+woche|\d{1,2}\.\d{1,2}\.?(?:\d{2,4})?)(?:\s+(?:um\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:uhr)?)?\b|\bum\s+\d{1,2}(?:[:.]\d{2})?\s*(?:uhr)?\b/i;
function parseInput(text) {
  const tp = takePerson(text.trim());
  const r = parseInput2(tp.text);
  r.person = tp.person;
  return r;
}
function parseInput2(text) {
  const raw = text.trim();
  let area = null, rest = raw, due = null;
  const pre = /^(einkauf|einkaufsliste|vorrat|aufgabe|termin|putzplan|wäsche)\s*[:,-]?\s+/i.exec(raw);
  if (pre) { area = { einkauf: 'einkauf', einkaufsliste: 'einkauf', vorrat: 'einkauf', aufgabe: 'aufgabe', termin: 'termin', putzplan: 'putzplan', 'wäsche': 'aufgabe' }[pre[1].toLowerCase()]; rest = raw.slice(pre[0].length); }
  const rec = RE_REC.exec(rest);
  if (rec) { due = rec[0].trim(); rest = rest.slice(0, rec.index).trim(); if (!area) area = 'putzplan'; }
  else {
    const m = RE_DATE.exec(rest);
    if (m) { due = m[0].replace(/^bis\s+/i, '').trim(); rest = (rest.slice(0, m.index) + rest.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(); }
  }
  rest = rest.replace(/[\s.,;:–-]+$/, '').trim();
  const buy = /\s+(kaufen|besorgen|mitbringen|holen)$/i.exec(rest);
  if (buy && (!area || area === 'einkauf')) { rest = rest.slice(0, buy.index); area = 'einkauf'; }
  if (!area && TASKVERB.test(rest)) area = due && /\bum\s+\d|\d\s*uhr/i.test(due) ? 'termin' : 'aufgabe';
  if (!area) {
    const items = SORT.zerlegen(rest);
    const known = items.filter(i => SORT.abteilung(i) !== 'Sonstiges').length;
    area = due ? (/\bum\s+\d|\d\s*uhr/i.test(due) ? 'termin' : 'aufgabe') : (items.length && (known === items.length || (items.length === 1 && rest.split(/\s+/).length <= 3)) ? 'einkauf' : 'aufgabe');
  }
  return { area, text: rest, due };
}
const TASKVERB = /\b(machen|putzen|anrufen|prüfen|abholen|bringen|zahlen|bezahlen|überweisen|reparieren|erledigen|schreiben|buchen|aufräumen|waschen|wechseln|mähen|saugen|staubsaugen|räumen|kündigen|bestellen|vereinbaren|klären|ausmisten|fragen|abgeben|einräumen|ausräumen|tauschen|streichen|gießen|backen|kochen|planen|organisieren|anmelden|abmelden|beantragen|zurückschicken|zurückgeben|wegbringen|sortieren|spülen|entkalken|reinigen|raus|rausbringen|rausstellen|reinholen|leeren|ausleeren|füttern|wischen|lüften|bügeln|falten|aufhängen|abhängen|abwaschen|einkaufen|ablesen|auffüllen|nachfüllen)\b/i;
const UNITS = [['', 'Stück'], ['g', 'g'], ['kg', 'kg'], ['ml', 'ml'], ['l', 'l'], ['Pck.', 'Packung'], ['Fl.', 'Flasche'], ['Dose', 'Dose'], ['Glas', 'Glas'], ['Becher', 'Becher'], ['Bund', 'Bund']];
const AREAS = [['einkauf', 'Einkauf'], ['aufgabe', 'Aufgabe'], ['putzplan', 'Putzplan'], ['termin', 'Termin']];
function saveParsed(p) {
  if (!p.text) return;
  const title = p.text.charAt(0).toUpperCase() + p.text.slice(1);
  if (p.area === 'einkauf') { addEinkauf(p.text); return; }
  if (p.area === 'termin' && CALW) { termFromParsed(p); return; }
  const body = { content: title, project_id: S.cfg.haushalt, section_id: p.area === 'putzplan' ? sec('Putzplan') : sec('Aufgaben'), labels: (p.area === 'termin' ? ['termin'] : []).concat(p.person ? [p.person] : []) };
  if (p.due) { body.due_string = p.due; body.due_lang = 'de'; }
  addTask(body);
  snack(`${p.area === 'termin' ? 'Termin' : p.area === 'putzplan' ? 'Im Putzplan' : 'Aufgabe'}: ${title}${p.due ? ' · ' + p.due : ''}`);
  render();
}
function openAdd(pre) {
  let p = parseInput(pre || '');
  let forced = null, fp = null;
  sheet(`<h2>Neu</h2>
    <div class="inp"><input id="qIn" placeholder="z. B. Milch, Eier · Bad putzen jeden Samstag" enterkeyhint="done" autocomplete="off" value="${esc(pre || '')}">${canListen() ? `<button class="ibtn" data-mic="qIn" aria-label="Sprechen">${I.mic(22)}</button>` : ''}<button class="go" id="qGo" aria-label="Speichern">${I.send(22)}</button></div>
    <div class="q-det" id="qDet"></div>
    <div class="seg q-area" id="qChips"></div><div class="q-pers" id="qPers"></div><div class="sugg" id="qSugg"></div>`);
  const inp = $('#qIn');
  const upd = () => {
    p = parseInput(inp.value);
    if (forced) p.area = forced;
    if (fp !== null) p.person = fp; else if (!p.person && S.person) p.person = S.person;
    const has = !!inp.value.trim(), tmr = has && parseTimer(inp.value);
    const an = { einkauf: 'Einkauf', aufgabe: 'Aufgabe', putzplan: 'Putzplan', termin: 'Termin' }[p.area];
    $('#qDet').innerHTML = !has ? '' : tmr ? `Timer · ${Math.round(tmr.sec / 60)} min${tmr.name ? ' · ' + esc(tmr.name) : ''}` : `<b>${an}</b>${p.due && p.area !== 'einkauf' ? ' · ' + esc(p.due) : ''}${p.person && p.area !== 'einkauf' ? ' · für ' + esc(pInfo(p.person)[1]) : ''}`;
    $('#qChips').innerHTML = has && !tmr ? AREAS.map(([k, n]) => `<button class="chip ${p.area === k ? 'on' : ''}" data-area="${k}">${n}</button>`).join('') : '';
    $('#qPers').innerHTML = has && !tmr && p.area !== 'einkauf' ? [['', 'Familie', '']].concat(PEOPLE).map(([k, n, c]) => `<button class="pchip ${p.person === k ? 'on' : ''}" data-qp="${k}" style="--pc:${c || 'var(--muted)'}">${k ? '<i></i>' : ''}${esc(n)}</button>`).join('') : '';
    const top = Object.entries(S.freq).sort((a, b) => b[1] - a[1]).map(e => e[0]).filter(n => !S.tasks.some(t => isE(t) && nameOf(t) === n.toLowerCase())).slice(0, 6);
    $('#qSugg').innerHTML = !has && top.length ? `<div class="sec" style="margin:14px 0 6px">Oft gekauft</div>` + top.map(n => `<button class="chip" data-qsug="${esc(n)}">+ ${esc(n)}</button>`).join('') : '';
  };
  inp.addEventListener('input', () => { forced = null; upd(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
  $('#qChips').addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (b) { forced = b.dataset.area; upd(); inp.focus(); } });
  $('#qPers').addEventListener('click', e => { const b = e.target.closest('[data-qp]'); if (b) { fp = b.dataset.qp; upd(); inp.focus(); } });
  $('#qSugg').addEventListener('click', e => { const b = e.target.closest('[data-qsug]'); if (b) { addEinkauf(b.dataset.qsug); upd(); } });
  const done = () => { if (!inp.value.trim()) return closeSheet(); const tmr = parseTimer(inp.value); closeSheet(); if (tmr) return addTimer(tmr.sec, tmr.name); saveParsed(p); };
  $('#qGo').onclick = done;
  upd();
  setTimeout(() => inp.focus(), 80);
}

// ---------- Eintrag bearbeiten ----------
function deleteTask(t, quiet) {
  S.tasks = S.tasks.filter(x => x !== t);
  const pendAdd = S.queue.findIndex(o => o.op === 'add' && o.tmp === t.id);
  if (pendAdd >= 0) { S.queue.splice(pendAdd, 1); save(); } else q({ op: 'delete', id: t.id });
  render();
  if (quiet) return;
  snack(`„${t.content}“ gelöscht`, 'Rückgängig', () => { addTask({ content: t.content, project_id: t.project_id, section_id: t.section_id, labels: t.labels, description: t.description }); render(); });
}
function openTask(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const e = isE(t);
  const cur = String(t.responsible_uid || t.assignee_id || '');
  const mg = e ? SORT.menge(t.content) : null;
  sheet(`<h2>${e ? 'Artikel' : isWaesche(t) ? 'Wäsche' : 'Eintrag'}</h2>
    <div class="field"><input id="tName" value="${esc(e ? mg.name : t.content)}" enterkeyhint="done" autocomplete="off"></div>
    ${e ? `<div class="field"><label>Menge</label><div class="qtyrow"><button class="qb" id="qMinus" aria-label="Weniger">−</button><input id="qN" inputmode="decimal" autocomplete="off"><button class="qb" id="qPlus" aria-label="Mehr">+</button></div>
      <div class="seg" id="qUnits" style="margin-top:10px">${UNITS.map(([k, n]) => `<button class="chip" data-unit="${esc(k)}">${esc(n)}</button>`).join('')}</div></div>` : ''}
    ${e ? `<div class="field"><label>Abteilung</label><div class="seg">${SEC_E.map(n => `<button class="chip ${secNameE(t.section_id) === n ? 'on' : ''}" data-mv="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`
      : `<div class="field"><label>Fällig${dueText(t) ? ' · jetzt ' + esc(dueText(t)) : ''}</label><div class="seg">${[['heute', 'Heute'], ['morgen', 'Morgen'], ['übermorgen', 'Übermorgen'], ['nächsten Samstag', 'Samstag'], ['täglich', 'Täglich'], ['no date', 'Ohne Datum']].map(([k, n]) => `<button class="chip" data-due="${k}">${n}</button>`).join('')}</div></div>`}
    ${!e && !isMuell(t) ? `<div class="field"><label>Für wen?</label><div class="seg">${[['', 'Familie', '']].concat(PEOPLE).map(([k, n, c]) => `<button class="pchip ${personOf(t) === k ? 'on' : ''}" data-tp="${k}" style="--pc:${c || 'var(--brand)'}">${k ? '<i></i>' : ''}${esc(n)}</button>`).join('')}</div></div>` : ''}
    <div class="btnrow"><button class="pill" id="tDel">Löschen</button><button class="pill pri" id="tSave">Fertig</button></div>`);
  const name = $('#tName');
  let fin = () => { const v = name.value.trim(); if (v && v !== t.content) updateTask(t, { content: v }); closeSheet(); };
  if (e) {
    const nIn = $('#qN');
    const show = () => { nIn.value = SORT.zahlText(mg.n); $$('[data-unit]').forEach(b => b.classList.toggle('on', b.dataset.unit === mg.unit)); };
    const step = () => (mg.unit === 'g' || mg.unit === 'ml') ? 100 : (mg.unit === 'kg' || mg.unit === 'l') ? 0.5 : 1;
    const read = () => { const v = parseFloat(String(nIn.value).replace(',', '.')); if (v > 0) mg.n = v; };
    nIn.addEventListener('change', read);
    nIn.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); fin(); } });
    $('#qPlus').onclick = () => { read(); mg.n = Math.round((mg.n + step()) * 100) / 100; show(); vib(8); };
    $('#qMinus').onclick = () => { read(); mg.n = Math.max(step(), Math.round((mg.n - step()) * 100) / 100); show(); vib(8); };
    $$('[data-unit]').forEach(b => b.onclick = () => {
      read();
      const u = b.dataset.unit, small = x => x === 'g' || x === 'ml';
      if (small(u) && !small(mg.unit)) mg.n = mg.n < 10 ? 500 : mg.n;
      else if (!small(u) && small(mg.unit)) mg.n = 1;
      mg.unit = u; show();
    });
    show();
    fin = () => {
      read();
      const v = name.value.trim() || mg.name;
      const c = SORT.mengeTitel({ n: mg.n, unit: mg.unit, name: v });
      if (c !== t.content) updateTask(t, { content: c });
      closeSheet();
    };
  }
  name.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); fin(); } });
  $('#tSave').onclick = fin;
  $('#tDel').onclick = () => { closeSheet(); deleteTask(t); };
  $$('[data-mv]').forEach(b => b.onclick = () => {
    const sid = S.cfg.secE[b.dataset.mv]; t.section_id = sid;
    if (String(t.id).startsWith('tmp')) { const a = S.queue.find(o => o.op === 'add' && o.tmp === t.id); if (a) a.body.section_id = sid; save(); }
    else q({ op: 'move', id: t.id, body: { section_id: sid } });
    fin(); render();
  });
  $$('[data-due]').forEach(b => b.onclick = () => {
    const k = b.dataset.due, base = new Date(now());
    let local = null;
    if (k === 'heute') local = { date: ymd(base) };
    else if (k === 'morgen') local = { date: addDays(ymd(base), 1) };
    else if (k === 'übermorgen') local = { date: addDays(ymd(base), 2) };
    else if (k === 'nächsten Samstag') { let d = ymd(base); do { d = addDays(d, 1); } while (new Date(d + 'T12:00').getDay() !== 6); local = { date: d }; }
    else if (k === 'täglich') { updateTask(t, { due_string: 'jeden Tag', due_lang: 'de' }, { due: { date: ymd(base), is_recurring: true, string: 'jeden Tag' } }); return fin(); }
    const body = local ? { due_date: local.date } : { due_string: 'no date', due_lang: 'en' };
    updateTask(t, body, { due: local });
    fin();
  });
  $$('[data-tp]').forEach(b => b.onclick = () => { setPerson(t, b.dataset.tp); fin(); });
}

// ---------- Blätter ----------
function sheet(html) {
  $('#snack').classList.remove('on'); $('#sheet').innerHTML = '<div class="grab"></div>' + html; $('#ov').classList.add('on'); renderNight(); }
function closeSheet() { $('#ov').classList.remove('on'); document.activeElement && document.activeElement.blur && document.activeElement.blur(); }
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') closeSheet(); });

function openSettings() {
  const theme = S.theme;
  sheet(`<h2>Einstellungen</h2>
    <div class="set-g"><div class="set-h">Konto</div><div class="set-card">
      <div class="set-r"><div class="grow"><b>${esc(S.me ? S.me.name : 'Todoist')}</b><small>Mit Todoist verbunden${S.cfg.shared ? ' · Listen geteilt' : ' · Listen noch nicht geteilt'}</small></div></div>
      <div class="set-r"><div class="grow"><b>Synchronisation</b><small>${S.lastSync ? 'Zuletzt ' + hm(new Date(S.lastSync)) + ' Uhr' : 'Noch nicht'}${S.queue.length ? ` · ${S.queue.length} Änderung(en) warten` : ''}</small></div><button class="chip" id="sSync">Jetzt</button></div>
    </div></div>
    <div class="set-g"><div class="set-h">Einkauf</div><div class="set-card">
      <div class="set-r"><div class="grow"><b>Standard-Markt</b></div><div class="seg mini">${S.stores.map(x => `<button class="chip ${x === S.store ? 'on' : ''}" data-sstore="${x}">${x}</button>`).join('')}</div></div>
      <div class="set-r"><div class="grow"><b>Reihenfolge im Laden</b><small>Lange auf einen Artikel oder eine Abteilung drücken und ziehen. Gilt je Markt.</small></div><button class="chip" id="sOrder">Zurücksetzen</button></div>
    </div></div>
    <div class="set-g"><div class="set-h">Darstellung</div><div class="set-card">
      <div class="set-r"><div class="grow"><b>Design</b></div><div class="seg mini">${[['auto', 'Auto'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, n]) => `<button class="chip ${theme === k ? 'on' : ''}" data-theme="${k}">${n}</button>`).join('')}</div></div>
    </div></div>
    <div class="set-g"><div class="set-h">Tablet-Hub</div><div class="set-card">
      <button class="set-r" id="sHub"><div class="grow"><b>Als Hub anzeigen</b><small>Großansicht für ein aufgestelltes Tablet, Bildschirm bleibt an</small></div><span class="sw ${S.hub ? 'on' : ''}"><i></i></span></button>
      <div class="set-r col"><div class="grow"><b>Farbthema</b><small>${farbWahl() === 'auto' ? `Automatisch: jetzt ${esc((FARBEN.find(x => x[0] === farbe()) || [, ''])[1])} · Advent Weihnachten, Silvester Neujahr` : 'Fest gewählt'}</small></div><div class="farb-g">${FARBEN.map(([k, n]) => `<button class="farb ${farbWahl() === k ? 'on' : ''}" data-farbe="${k}"><i class="sw sw-${k}"></i><span>${n}</span></button>`).join('')}</div></div>
      <div class="set-r"><div class="grow"><b>Ruhemodus</b><small>${ambMin() ? `Nach ${ambMin()} Minuten ohne Berührung: große Uhr mit Himmel` : 'Aus'}</small></div><div class="seg mini">${[[0, 'Aus'], [2, '2 Min.'], [5, '5 Min.'], [10, '10 Min.']].map(([k, n]) => `<button class="chip ${ambMin() === k ? 'on' : ''}" data-amb="${k}">${n}</button>`).join('')}</div></div>
      <div class="set-r"><div class="grow"><b>Nachtruhe</b><small>${scr().mode === 'off' ? 'Bildschirm geht aus, morgens wieder an' : 'Nur gedimmte Uhr, Bildschirm bleibt an'}</small></div><div class="seg mini">${[['off', 'Bildschirm aus'], ['dim', 'Nur dimmen']].map(([k, n]) => `<button class="chip ${scr().mode === k ? 'on' : ''}" data-scrmode="${k}">${n}</button>`).join('')}</div></div>
      <div class="set-r"><div class="grow"><b>Von – bis</b></div><input type="time" id="scrOff" class="tm-in" value="${esc(scr().off)}"><span style="color:var(--muted)">–</span><input type="time" id="scrOn" class="tm-in" value="${esc(scr().on)}"></div>
      <button class="set-r" id="sCal"><div class="grow"><b>Familienkalender</b><small>${CALS.length ? esc(CALS.map(c => c.name).join(', ')) : 'Google-Kalender verbinden'}</small></div><span class="chev">›</span></button>
      <div class="set-r"><div class="grow"><b>Wetter-Ort</b></div><div class="inp mini"><input id="sWx" value="${esc(wxLoc().name)}" enterkeyhint="done" autocomplete="off"><button class="go" id="sWxGo" aria-label="Übernehmen">${I.send(18)}</button></div></div>
    </div></div>
    ${!AND ? `<div class="set-g"><div class="set-h">iPhone</div><div class="set-card"><div class="set-r"><div class="grow"><b>Als App installieren</b><small>In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.</small></div></div></div></div>` : ''}
    <div class="set-g"><div class="set-card"><button class="set-r" id="sOut"><div class="grow"><b style="color:#B3542F">Abmelden</b><small>Zum Bestätigen zweimal tippen</small></div></button></div></div>
    <p class="note" style="text-align:center">Madhouse Planner · Version ${esc(BUILD)}</p>
    <div class="btnrow"><button class="pill pri" id="sClose">Fertig</button></div>`);
  $('#sClose').onclick = closeSheet;
  $('#sSync').onclick = async () => { closeSheet(); await discover(false).catch(() => { }); shTs = 0; sync(true); };
  $('#sOut').onclick = () => { if (!confirmOut()) return; localStorage.clear(); location.reload(); };
  $('#sHub').onclick = () => { S.hub = !S.hub; LS.set('hub', S.hub); closeSheet(); applyScreenPlan(); nightDark = null; render(); };
  $('#sOrder').onclick = () => { LS.set('order-' + S.store, null); LS.set('order-manual-' + S.store, null); toast('Reihenfolge zurückgesetzt'); };
  $$('[data-sstore]').forEach(b => b.onclick = () => { S.store = b.dataset.sstore; LS.set('store', S.store); openSettings(); render(); });
  $$('[data-theme]').forEach(b => b.onclick = () => { S.theme = b.dataset.theme; LS.set('theme', S.theme); applyTheme(); openSettings(); });
  const wxSet = async () => {
    const n = $('#sWx').value.trim(); if (!n) return;
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name=' + encodeURIComponent(n));
      const j = await r.json(), g = j.results && j.results[0];
      if (!g) return toast('Ort nicht gefunden');
      LS.set('wxloc', { name: g.name, lat: g.latitude, lon: g.longitude }); WX = null; LS.set('wx', null);
      toast('Wetter für ' + g.name); loadWeather(true);
    } catch (e) { toast('Keine Verbindung'); }
  };
  $('#sWxGo').onclick = wxSet;
  $('#sWx').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); wxSet(); } });
  $('#sCal').onclick = openCals;
  const scrSave = () => { const c = scr(); c.off = $('#scrOff').value || c.off; c.on = $('#scrOn').value || c.on; LS.set('scr', c); nightDark = null; applyScreenPlan(); renderNight(); };
  $('#scrOff').onchange = scrSave; $('#scrOn').onchange = scrSave;
  $$('[data-farbe]').forEach(b => b.onclick = () => { LS.set('farbe', b.dataset.farbe); const d = $('#thdeco'); if (d) d.dataset.f = ''; themeDeco(); if (S.hub) renderHub(); openSettings(); });
  $$('[data-amb]').forEach(b => b.onclick = () => { LS.set('amb', +b.dataset.amb); openSettings(); });
  $$('[data-scrmode]').forEach(b => b.onclick = () => { const c = scr(); c.mode = b.dataset.scrmode; LS.set('scr', c); nightDark = null; applyScreenPlan(); openSettings(); renderNight(); });
}
function openFm(msg) {
  const c = fmCfg();
  sheet(`<h2>SCA-Flotte</h2>
    <p class="note">Mit dem Sammeldienst aus dem SCA Fleet Monitor zeigt die Flotten-Kachel jeden Jet, auch wenn er gerade nicht fliegt: der letzte Landeort aus dem Flugbuch seit 1.1.2026, dazu Ziel und Ankunftszeit laufender Flüge.</p>
    <div class="set-g"><div class="set-card">
      <div class="set-r"><div class="grow"><b>Adresse</b><div class="inp" style="margin-top:8px"><input id="fmUrl" value="${esc(c.url)}" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url"></div></div></div>
      <div class="set-r"><div class="grow"><b>Zugangsschlüssel</b><small>Derselbe wie in der Fleet-Monitor-App (APP_TOKEN). Bleibt nur auf diesem Gerät.</small><div class="inp" style="margin-top:8px"><input id="fmKey" type="password" value="${esc(c.key)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Schlüssel einfügen"><button class="go" id="fmPaste" style="width:auto;padding:0 16px;border-radius:12px">Einfügen</button></div></div></div>
    </div></div>
    ${msg ? `<p class="note" style="color:${msg.ok ? 'var(--ok, #2E7D4F)' : '#B3542F'}">${esc(msg.t)}</p>` : ''}
    <div class="btnrow">${c.key ? '<button class="pill" id="fmOff">Trennen</button>' : ''}<button class="pill pri" id="fmGo">Verbinden</button></div>`);
  $('#fmPaste').onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t) $('#fmKey').value = t.trim(); } catch (e) { $('#fmKey').focus(); toast('Lange ins Feld tippen und „Einfügen“ wählen'); } };
  if ($('#fmOff')) $('#fmOff').onclick = () => { LS.set('fm', { url: c.url, key: '' }); fmErr = ''; FL = {}; LS.set('fleet', FL); LS.set('fleet-ht', {}); loadFleet(true); openFm({ ok: true, t: 'Getrennt. Die Kachel nutzt wieder adsb.lol.' }); };
  $('#fmGo').onclick = async () => {
    const n = { url: $('#fmUrl').value.trim().replace(/\/+$/, '') || FM_DEF.url, key: $('#fmKey').value.trim() };
    if (!/^https:\/\//.test(n.url)) return openFm({ t: 'Die Adresse muss mit https:// beginnen.' });
    if (n.key.length < 8) return openFm({ t: 'Bitte den Zugangsschlüssel eintragen.' });
    $('#fmGo').textContent = 'Prüfe …';
    try {
      const j = await fmStatus(n);
      LS.set('fm', n); fmApply(j); flSrc = 'fm'; fmErr = ''; flErr = ''; LS.set('fleet', FL); flTs = Date.now();
      const k = (j.tails || []).filter(t => t.lat != null).length;
      openFm({ ok: true, t: `Verbunden: ${k} von ${FLEET.length} Jets mit Standort${j.lastPoll ? ', Stand ' + hm(new Date(+j.lastPoll)) + ' Uhr' : ''}.` });
      if (S.hub) renderHub();
    } catch (e) {
      LS.set('fm', { url: n.url, key: c.key });
      openFm({ t: e.status === 401 ? 'Der Sammeldienst kennt diesen Schlüssel nicht.' : 'Sammeldienst nicht erreichbar. Adresse und Netz prüfen.' });
      const k2 = $('#fmKey'); if (k2) k2.value = n.key;
    }
  };
}
let outArmed = 0;
function confirmOut() { if (Date.now() - outArmed < 4000) return true; outArmed = Date.now(); toast('Zum Abmelden noch einmal tippen'); return false; }
function applyTheme() { const r = document.documentElement; r.classList.toggle('light', S.theme === 'light'); r.classList.toggle('dark', S.theme === 'dark'); }

// ---------- Einrichtung ----------
function showSetup(msg) {
  document.body.classList.remove('hub');
  ['#hdr', '#main', '#nav'].forEach(s => $(s).classList.add('hidden'));
  const el = $('#setup');
  el.classList.remove('hidden');
  el.innerHTML = `<div class="logo">${LOGO}<div><b>Madhouse Planner</b><span>Der Haushalt an einem Ort</span></div></div>
    <div class="card"><h3>In drei Schritten startklar</h3>
      <ol class="steps">
        <li><b>Todoist öffnen</b><span>Dort liegen Einkauf und Aufgaben, damit ihr beide denselben Stand seht.</span><a class="pill" href="https://app.todoist.com/app/settings/integrations/developer" target="_blank" rel="noopener">Todoist-Einstellungen öffnen</a></li>
        <li><b>API-Token kopieren</b><span>Unter „Integrationen → Entwickler“ auf „API-Token kopieren“ tippen.</span></li>
        <li><b>Hier einfügen</b>
          <div class="inp" style="margin-top:8px"><input id="tok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Token einfügen" value="${esc(S.token)}"><button class="go" id="tokPaste">Einfügen</button></div></li>
      </ol>
      ${msg ? `<p class="note" style="color:#B3542F">${msg}</p>` : '<p class="note">Der Token bleibt nur auf diesem Gerät.</p>'}
      <div class="btnrow"><button class="pill pri" id="tokGo">Verbinden</button></div></div>`;
  $('#tokPaste').onclick = async () => { try { const t = await navigator.clipboard.readText(); if (t) $('#tok').value = t.trim(); } catch (e) { $('#tok').focus(); toast('Lange ins Feld tippen und „Einfügen“ wählen'); } };
  $('#tokGo').onclick = async () => {
    const tok = $('#tok').value.trim();
    if (tok.length < 20) return showSetup('Der Token ist zu kurz. Bitte komplett kopieren.');
    S.token = tok;
    $('#tokGo').textContent = 'Verbinde …';
    try {
      const r = await discover(false);
      if (r.missing) return askCreate();
      LS.set('token', tok); start();
    } catch (e) { S.token = ''; showSetup(e.status === 401 || e.status === 403 ? 'Todoist kennt diesen Token nicht.' : 'Keine Verbindung zu Todoist. Bitte Netz prüfen.'); }
  };
}
function askCreate() {
  $('#setup').innerHTML = `<div class="logo">${LOGO}<div><b>Fast fertig</b><span>Listen in Todoist fehlen</span></div></div>
    <div class="card"><h3>Projekte „Einkauf“ und „Haushalt“ nicht gefunden</h3>
    <div class="line" style="line-height:1.5">Wenn dein Partner die Listen schon hat, lass sie dir in Todoist teilen und tippe dann auf „Erneut prüfen“. Sonst lege ich sie jetzt mit allen Abschnitten an.</div>
    <div class="btnrow"><button class="pill" id="cAgain">Erneut prüfen</button><button class="pill pri" id="cMake">Anlegen</button></div></div>`;
  $('#cAgain').onclick = async () => { const r = await discover(false).catch(() => ({ missing: true })); if (r.missing) toast('Noch nicht gefunden'); else { LS.set('token', S.token); start(); } };
  $('#cMake').onclick = async () => { await discover(true); LS.set('token', S.token); start(); };
}

const LOGO = `<svg width="52" height="52" viewBox="0 0 52 52"><rect width="52" height="52" rx="14" fill="#1D4F91"/><path d="M12 25 26 13.5l14 10" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-4 26 20)"/><path d="M16 23.5V39h20V23.5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/><path d="m20.5 30.5 4 4 7-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- Eingaben ----------
document.addEventListener('click', e => {
  if (Date.now() < noClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
  const t = e.target;
  const kb = t.closest('[data-kb]'); if (kb) return kbAction(kb.dataset.kb);
  const cku = t.closest('[data-ckurl]'); if (cku) { vib(10); return kochOpen(cku.dataset.ckurl); }
  if (t.closest('[data-ckcont]')) { vib(10); return kochOpen(''); }
  const cke = t.closest('[data-ckeng]'); if (cke) { LS.set('cook-eng', cke.dataset.ckeng); $$('[data-ckeng]').forEach(b => b.classList.toggle('on', b === cke)); const q = $('#ckQ'); if (q && q.value.trim()) return cookSearch(q.value); return; }
  const ckq = t.closest('[data-ckq]'); if (ckq) { vib(10); return cookSearch(ckq.dataset.ckq); }
  if (t.closest('[data-ckgo]')) { const q = $('#ckQ'); if (q && q.value.trim()) return cookSearch(q.value); if (q) q.focus(); return; }
  const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
  const ck = t.closest('[data-ck]');
  if (ck) {
    const task = S.tasks.find(x => x.id === ck.dataset.ck); if (!task) return;
    if (S.shop && isE(task)) { const n = secNameE(task.section_id); if (!S.shopOrder.includes(n)) S.shopOrder.push(n); }
    const row = ck.closest('.it');
    if (row) { row.classList.add('leaving'); vib(12); setTimeout(() => closeTask(task), 400); } else closeTask(task);
    return;
  }
  const ro = t.closest('[data-reopen]'); if (ro) return reopenTask(ro.dataset.reopen);
  const op = t.closest('[data-open]');
  if (op) {
    if (S.shop && S.screen === 'einkauf') { const b = op.closest('.it') && op.closest('.it').querySelector('[data-ck]'); if (b) b.click(); return; }
    return openTask(op.dataset.open);
  }
  const mu = t.closest('[data-muell]');
  if (mu) {
    if (mu.classList.contains('checked')) return;
    const ps = pickups().filter(p => p.day === mu.dataset.muell);
    mu.classList.add('checked'); vib(15);
    setTimeout(() => ps.forEach(p => closeTask(p.t, 'Tonnen rausgestellt')), 450);
    return;
  }
  const kl = t.closest('[data-kl]');
  if (kl) {
    const task = S.tasks.find(x => x.id === kl.dataset.id); if (!task) return;
    const text = task.content.replace(/^Zu klären:\s*/i, '');
    if (kl.dataset.kl === 'einkauf') { addEinkauf(text, true); closeTask(task, 'Auf die Einkaufsliste übernommen'); }
    else if (kl.dataset.kl === 'aufgabe') updateTask(task, { content: text, labels: (task.labels || []).filter(l => l !== 'zu-klaeren') });
    else closeTask(task, 'Verworfen');
    return;
  }
  const st = t.closest('[data-store]'); if (st) { if (S.shop) endShop(); S.store = st.dataset.store; LS.set('store', S.store); return render(); }
  if (t.closest('#bShop')) return S.shop ? endShop() : startShop();
  if (t.closest('#bShowDone')) { S.showDone = !S.showDone; return render(); }
  const sg = t.closest('[data-sug]'); if (sg) return addEinkauf(sg.dataset.sug);
  if (t.closest('#eAddGo')) { const i = $('#eAdd'); if (i.value.trim()) { addEinkauf(i.value); setTimeout(() => $('#eAdd') && $('#eAdd').focus(), 30); } return; }
  if (t.closest('#hAddGo')) return addFrom('#hAdd', 'aufgabe');
  if (t.closest('#pAddGo')) return addFrom('#pAdd', 'putzplan');
  const tab = t.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; return render(); }
  const pc = t.closest('[data-person]'); if (pc) { S.person = pc.dataset.person; LS.set('person', S.person); return render(); }
  const pr = t.closest('[data-prog]');
  if (pr) {
    const p = PROGS[+pr.dataset.prog];
    const end = new Date(now().getTime() + p.m * 60000);
    addTask({ content: p.dry ? 'Wäsche aus dem Trockner holen' : 'Wäsche aufhängen', project_id: S.cfg.haushalt, section_id: sec('Wäsche'), description: `${p.n} · start:${now().toISOString()}`, due_datetime: end.toISOString().replace(/\.\d{3}Z$/, 'Z') });
    snack(`${p.n} läuft · fertig um ${hm(end)} Uhr`);
    return render();
  }
  const mic = t.closest('[data-mic]'); if (mic) return listen(mic.dataset.mic);
  if (t.closest('#hubAdd')) return openAdd('');
  if (t.closest('#hubMic')) return listen('hub');
  if (t.closest('#hubGear')) return openSettings();
  if (t.closest('[data-termin]')) { vib(10); return openTermin(); }
  const sk = t.closest('[data-sky]'); if (sk) { SKY.sel = sk.dataset.sky; SKY.selTs = Date.now(); vib(10); const f = skyFocus(); paintSky(); if (f) skyRoute(f).then(paintSky); return; }
  const tq = t.closest('[data-tmq]'); if (tq) return addTimer(+tq.dataset.tmq * 60, tq.dataset.tmq === '1' ? '1 Minute' : tq.dataset.tmq + ' Minuten');
  if (t.closest('[data-tmc]')) return openTimer();
  const tx = t.closest('[data-tmx]'); if (tx) return stopTimer(tx.dataset.tmx);
  const ao = t.closest('[data-al-off]'); if (ao) return alarmOff(ao.dataset.alOff);
  const as = t.closest('[data-al-snooze]'); if (as) { const tm = TIMERS.find(x => x.id === as.dataset.alSnooze); alarmOff(); if (tm) { tm.end = Date.now() + 60000; tm.total = 60000; tm.rung = false; LS.set('timers', TIMERS); renderHub(); } return; }
  if (t.closest('[data-open-settings]')) return openCals();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.id === 'ckQ') { e.preventDefault(); e.target.blur(); return cookSearch(e.target.value); }
  if (e.key !== 'Enter') return;
  const id = e.target && e.target.id;
  if (id === 'eAdd' && e.target.value.trim()) { e.preventDefault(); addEinkauf(e.target.value); setTimeout(() => $('#eAdd') && $('#eAdd').focus(), 30); }
  if (id === 'hAdd') { e.preventDefault(); addFrom('#hAdd', 'aufgabe'); }
  if (id === 'pAdd') { e.preventDefault(); addFrom('#pAdd', 'putzplan'); }
});
function addFrom(sel, area) {
  const i = $(sel); if (!i || !i.value.trim()) return;
  const p = parseInput(i.value); p.area = area === 'putzplan' ? 'putzplan' : (p.area === 'termin' ? 'termin' : 'aufgabe');
  if (!p.person && S.person) p.person = S.person;
  if (area === 'putzplan' && !p.due) p.due = 'jeden Samstag';
  saveParsed(p);
}

// ---------- Ziehen und Ablegen (Einkaufsliste) ----------
// Griff rechts am Artikel: Reihenfolge und Abteilung ändern (für beide sichtbar, über Todoist).
// Griff an der Abteilung: Reihenfolge der Abteilungen je Markt (auf diesem Gerät).
let drag = null, press = null, noClickUntil = 0;
// Lange drücken (0,4 s) auf Artikel oder Abteilungsüberschrift startet das Verschieben
document.addEventListener('pointerdown', e => {
  if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const el = e.target.closest('#s-einkauf .list[data-sec] .it') || (e.target.closest('#s-einkauf .grp > .sec') && e.target.closest('.grp'));
  if (!el || e.target.closest('.ck')) return;
  const x0 = e.clientX, y0 = e.clientY;
  press = { el, x0, y0, y: y0, pid: e.pointerId, t: setTimeout(() => { if (press && press.el === el) startDrag(el, press.y, press.pid); }, 400) };
  el.classList.add('pressing');
});
function cancelPress() { if (press) { clearTimeout(press.t); press.el.classList.remove('pressing'); press = null; } }
document.addEventListener('pointermove', e => {
  if (!press || drag) return;
  press.y = e.clientY;
  if (Math.abs(e.clientX - press.x0) > 9 || Math.abs(e.clientY - press.y0) > 9) cancelPress();
}, true);
document.addEventListener('pointerup', () => { if (!drag) cancelPress(); }, true);
document.addEventListener('pointercancel', () => { if (!drag) cancelPress(); }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('#s-einkauf')) e.preventDefault(); });
// Während des Ziehens nicht scrollen
document.addEventListener('touchmove', e => { if (drag) { e.preventDefault(); const t = e.touches[0]; if (t) dragMoveTo(t.clientY); } }, { passive: false });
function startDrag(el, y, pid) {
  el.classList.remove('pressing');
  press = null;
  const r = el.getBoundingClientRect();
  const ph = document.createElement('div');
  ph.className = 'ph ' + (el.classList.contains('it') ? 'ph-it' : 'ph-grp');
  ph.style.height = r.height + 'px';
  el.after(ph);
  Object.assign(el.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 50, pointerEvents: 'none' });
  el.classList.add('dragging');
  document.body.appendChild(el);
  drag = { el, ph, item: el.classList.contains('it'), off: y - r.top, y, pid };
  vib(25);
  requestAnimationFrame(dragTick);
}
function dragMoveTo(y) { if (!drag) return; drag.y = y; drag.el.style.top = (y - drag.off) + 'px'; dragPlace(); }
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  e.preventDefault();
  dragMoveTo(e.clientY);
}, { passive: false });
function dragPlace() {
  const y = drag.y, ph = drag.ph;
  if (drag.item) {
    const lists = $$('#s-einkauf .list[data-sec]');
    let target = lists[lists.length - 1];
    for (const l of lists) { if (y < l.getBoundingClientRect().bottom + 14) { target = l; break; } }
    if (!target) return;
    const rows = [...target.querySelectorAll('.it')];
    const before = rows.find(x => { const b = x.getBoundingClientRect(); return y < b.top + b.height / 2; });
    if (before) { if (before.previousSibling !== ph) target.insertBefore(ph, before); }
    else if (target.lastChild !== ph) target.appendChild(ph);
  } else {
    const box = $('#eGroups'); if (!box) return;
    const grps = [...box.querySelectorAll('.grp')];
    const before = grps.find(x => { const b = x.getBoundingClientRect(); return y < b.top + b.height / 2; });
    if (before) { if (before.previousSibling !== ph) box.insertBefore(ph, before); }
    else if (box.lastChild !== ph) box.appendChild(ph);
  }
}
function dragTick() {
  if (!drag) return;
  const m = $('#main'), r = m.getBoundingClientRect();
  const edge = 70;
  let v = 0;
  if (drag.y < r.top + edge) v = -Math.ceil((r.top + edge - drag.y) / 6);
  else if (drag.y > r.bottom - edge) v = Math.ceil((drag.y - r.bottom + edge) / 6);
  if (v) { m.scrollTop += v; dragPlace(); }
  requestAnimationFrame(dragTick);
}
function dragEnd(e) {
  if (!drag || (e && e.pointerId !== drag.pid && e.type !== 'touchend')) return;
  const { el, ph, item } = drag;
  drag = null;
  noClickUntil = Date.now() + 450;
  el.classList.remove('dragging');
  el.removeAttribute('style');
  ph.replaceWith(el);
  if (item) {
    const list = el.closest('.list[data-sec]');
    const id = el.dataset.id, t = S.tasks.find(x => x.id === id);
    if (!list || !t) return render();
    const sid = S.cfg.secE[list.dataset.sec] || S.cfg.secE['Sonstiges'];
    if (t.section_id !== sid) {
      t.section_id = sid;
      if (String(t.id).startsWith('tmp')) { const a = S.queue.find(o => o.op === 'add' && o.tmp === t.id); if (a) a.body.section_id = sid; }
      else q({ op: 'move', id: t.id, body: { section_id: sid } });
    }
    const ids = [...list.querySelectorAll('.it')].map(x => x.dataset.id);
    ids.forEach((x, i) => { const tt = S.tasks.find(k => k.id === x); if (tt) tt.child_order = i + 1; });
    q({ op: 'reorder', ids });
  } else {
    const order = $$('#eGroups .grp').map(x => x.dataset.sec);
    LS.set('order-' + S.store, order.concat(SEC_E.filter(n => !order.includes(n))));
    LS.set('order-manual-' + S.store, true);
  }
  vib(10);
  render();
}
document.addEventListener('pointerup', dragEnd);
document.addEventListener('touchend', e => { if (drag) dragEnd(e); });
document.addEventListener('pointercancel', e => { if (drag && e.pointerType === 'touch') return; dragEnd(e); });

$('#fab').onclick = () => openAdd('');
$('#bSettings').onclick = openSettings;
$('#night').addEventListener('click', () => { S.nightOff = Date.now() + 60000; renderNight(); setTimeout(renderNight, 61000); });

// Spracheingabe über die Android-App
let micTarget = null;
function canListen() { return !!((AND && AND.listen) || window.SpeechRecognition || window.webkitSpeechRecognition); }
function listen(target) {
  micTarget = target;
  if (AND && AND.listen) { try { AND.listen(); } catch (e) { toast('Spracheingabe nicht verfügbar'); } return; }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return toast('Spracheingabe nicht verfügbar');
  try {
    const r = new R(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = e => window.onSpeech(e.results[0][0].transcript);
    r.onerror = e => toast(e.error === 'not-allowed' ? 'Mikrofon nicht erlaubt' : 'Nicht verstanden');
    r.start(); toast('Ich höre zu …');
  } catch (e) { toast('Spracheingabe nicht verfügbar'); }
}
window.onSpeechFail = () => toast('Keine Spracherkennung gefunden. Bitte die Google-App installieren oder aktualisieren.');
window.onSpeech = text => {
  if (!text) return;
  if (micTarget === 'ckQ') { const q = $('#ckQ'); if (q) q.value = text; return cookSearch(text); }
  if (micTarget === 'hub') {
    const rz = /^\s*(rezepte?|koch(?:en)?|kochrezept)\s+(?:für\s+|mit\s+)?(.{2,})$/i.exec(text);
    if (rz && S.hub) return cookSearch(rz[2]);
    const tmr = parseTimer(text);
    if (tmr) return addTimer(tmr.sec, tmr.name);
    // Tablet-Hub: Gesagtes direkt speichern, mit Rückgängig
    const p = parseInput(text);
    if (p.area === 'termin' && CALW) return termFromParsed(p);
    const before = S.tasks.length;
    saveParsed(p);
    const neu = S.tasks.slice(before);
    const label = p.area === 'einkauf' ? 'Einkauf' : p.area === 'termin' ? 'Termin' : p.area === 'putzplan' ? 'Putzplan' : 'Aufgabe';
    snack(`${label}: „${p.text}“`, neu.length ? 'Rückgängig' : '', () => neu.forEach(t => deleteTask(t, true)));
    return;
  }
  const i = micTarget && $('#' + micTarget);
  if (i) { i.value = (i.value ? i.value + ', ' : '') + text; i.dispatchEvent(new Event('input')); i.focus(); }
};
window.onAndroidBack = () => {
  if ($('#ov').classList.contains('on')) { closeSheet(); return true; }
  if (S.shop) { endShop(); return true; }
  if (!S.hub && S.screen !== 'heute') { go('heute'); return true; }
  return false;
};

// ---------- Start ----------
function start() {
  $('#setup').classList.add('hidden');
  ['#hdr', '#main', '#nav'].forEach(s => $(s).classList.remove('hidden'));
  applyScreenPlan();
  render();
  sync(true);
}
function init() {
  applyTheme();
  $$('nav .navi').forEach(b => { const k = b.dataset.go; b.innerHTML = I[k](24) + `<span>${TITLES[k]}</span>` + (k === 'heute' ? '<span class="badge" style="display:none"></span>' : ''); });
  $('#fab').innerHTML = I.plus(28);
  if (!S.token || !S.cfg) return showSetup();
  start();
}
setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) sync(true); }, 30000);
setInterval(() => { if (S.token && S.cfg) { if (S.hub) renderHub(); else if (S.screen === 'heute' || (S.screen === 'haushalt' && S.tab === 'waesche')) render(); } }, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { shTs = 0; sync(true); } });
window.addEventListener('online', () => sync(true));
window.addEventListener('offline', () => { S.syncState = 'wait'; render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !AND) navigator.serviceWorker.register('sw.js').catch(() => { });
init();
window.__mh = { S, sync, parseInput, render, neu: () => openAdd('') };
if (AND && AND.takeStart && S.token && S.cfg && AND.takeStart() === 'neu') setTimeout(() => openAdd(''), 300);
widgetPush();
