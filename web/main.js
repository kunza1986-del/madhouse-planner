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
const save = () => { LS.set('tasks', S.tasks); LS.set('queue', S.queue); LS.set('done', S.done); };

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
  q({ op: 'add', tmp, body });
  return t;
}
function closeTask(t, label) {
  S.tasks = S.tasks.filter(x => x !== t);
  if (S.done.day !== today()) S.done = { day: today(), items: [] };
  S.done.items.unshift({ id: t.id, content: t.content, project_id: t.project_id, section_id: t.section_id, labels: t.labels, due: t.due, description: t.description });
  const pendAdd = S.queue.findIndex(o => o.op === 'add' && o.tmp === t.id);
  if (pendAdd >= 0) { S.queue.splice(pendAdd, 1); save(); }
  else q({ op: 'close', id: t.id });
  vib(12);
  render();
  snack(label || `„${t.content}“ erledigt`, 'Rückgängig', () => reopenTask(t.id));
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
function itemHTML(t, opts = {}) {
  const sub = opts.sub != null ? opts.sub : dueText(t);
  let name = t.content, qty = '';
  if (isE(t)) { const m = SORT.menge(t.content); name = m.name; const k = SORT.mengeKurz(m); if (k) qty = `<span class="qty" data-open="${esc(t.id)}">${esc(k)}</span>`; }
  return `<div class="it" data-id="${esc(t.id)}"><button class="ck" data-ck="${esc(t.id)}" aria-label="Abhaken"></button>
    <div class="tx" data-open="${esc(t.id)}"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${qty}${srcHTML(t)}${isE(t) ? '' : personHTML(t)}${opts.grip ? `<span class="grip" aria-label="Verschieben">${GRIP}</span>` : ''}</div>`;
}
const nameOf = t => SORT.menge(t.content).name.toLowerCase();
const orderKey = t => t.child_order != null ? +t.child_order : 1e6 + (parseInt(String(t.id).slice(3)) || 0) / 1e13;

function muellCard(big) {
  const p = nextPickup();
  if (!p || p.day > addDays(today(), 1)) return '';
  const names = joinDe(p.bins.map(b => b[1]));
  const when = p.day === today() ? 'Heute' : 'Morgen';
  return `<div class="card row-card"><div class="bins">${p.bins.map(binHTML).join('')}</div>
    <div class="grow"><h3>${when}: ${esc(names)}</h3><div class="line">${p.day === today() ? 'Abfuhr heute früh' : 'Heute Abend rausstellen'}</div></div>
    <button class="pill" data-muell="${esc(p.day)}">Ich hab’s</button></div>`;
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
    return `<div class="card tint"><h3>${I.mic(18)} Zu klären · Diktat</h3><div class="line">„${esc(quote)}“</div>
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
  let h = klaerenCards() + muellCard() + waescheCards();
  h += personBar() + `<div class="sec">Heute dran</div>`;
  h += dran.length ? `<div class="list">${dran.map(x => itemHTML(x, { sub: (dueOf(x).time ? dueOf(x).time + ' Uhr' : '') + (dueOf(x).date < today() ? (dueOf(x).time ? ' · ' : '') + 'noch offen' : '') })).join('')}</div>`
    : `<div class="card empty"><b>Nichts fällig.</b>Das Madhouse ist heute ein Ruhehaus.</div>`;
  const morgen = S.tasks.filter(isAufgabe).filter(pFilter).filter(x => { const d = dueOf(x); return d && d.date === addDays(today(), 1) && !dailyDone(x); });
  if (morgen.length) h += `<div class="sec">Morgen</div><div class="list">${morgen.map(x => itemHTML(x, { sub: dueOf(x).time ? dueOf(x).time + ' Uhr' : '' })).join('')}</div>`;
  const offen = undated().filter(pFilter);
  if (offen.length) h += `<div class="sec">Ohne Datum</div><div class="list">${offen.map(x => itemHTML(x, { sub: '' })).join('')}</div>`;
  const fertig = S.tasks.filter(x => isAufgabe(x) && dailyDone(x)).filter(pFilter);
  if (fertig.length) h += `<div class="sec">Heute schon erledigt</div><div class="list">${fertig.map(x => `<div class="it done"><span class="okc">${I.check(16)}</span><div class="tx"><b>${esc(x.content)}</b><small>täglich · morgen wieder</small></div></div>`).join('')}</div>`;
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
    h += `<div class="inp" style="margin-bottom:10px"><input id="eAdd" placeholder="Artikel hinzufügen" enterkeyhint="done" autocomplete="off">${AND && AND.listen ? `<button class="ibtn" data-mic="eAdd">${I.mic(22)}</button>` : ''}<button class="go" id="eAddGo" aria-label="Hinzufügen">${I.plus(22)}</button></div>`;
    const have = new Set(items.map(nameOf));
    const sug = Object.entries(S.freq).filter(([n]) => !have.has(n.toLowerCase())).sort((a, b) => b[1] - a[1]).slice(0, 6);
    if (sug.length) h += `<div class="sugg" style="margin:0 0 6px">${sug.map(([n]) => `<button class="chip" data-sug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`;
  }
  if (!items.length) h += `<div class="card empty"><b>Nichts mehr auf der Liste.</b>Kühlschrank voll?</div>`;
  h += `<div id="eGroups">`;
  for (const g of order) {
    if (!groups[g]) continue;
    groups[g].sort((a, b) => orderKey(a) - orderKey(b));
    h += `<div class="grp" data-sec="${esc(g)}"><div class="sec"><span class="dot" style="background:${SEC_COL[g]}"></span>${esc(g)}<span class="grow"></span><span class="grip" aria-label="Abteilung verschieben">${GRIP}</span></div>
      <div class="list" data-sec="${esc(g)}">${groups[g].map(t => itemHTML(t, { sub: '', who: false, grip: true })).join('')}</div></div>`;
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
  for (let i = 0; i < 14; i++) {
    const day = addDays(t0, i);
    const tasks = S.tasks.filter(t => isH(t) && !isMuell(t) && !isWaesche(t)).filter(t => { const d = dueOf(t); return d && d.date === day; })
      .sort((a, b) => dueOf(a).ts - dueOf(b).ts);
    const p = pickups().find(x => x.day === day);
    if (!tasks.length && !p) continue;
    any = true;
    h += `<div class="day"><h4>${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : esc(WTL[new Date(day + 'T12:00').getDay()])} <span class="muted" style="font-weight:600;font-size:14px">${esc(dayShort(day).split(', ')[1])}</span></h4>
      <div class="list">${p ? `<div class="it"><div class="bins">${p.bins.map(binHTML).join('')}</div><div class="tx"><b>Abfuhr: ${esc(joinDe(p.bins.map(b => b[1])))}</b></div></div>` : ''}${tasks.map(t => itemHTML(t, { sub: (dueOf(t).time ? dueOf(t).time + ' Uhr' : '') + (isTermin(t) ? (dueOf(t).time ? ' · ' : '') + 'Termin' : '') })).join('')}</div></div>`;
  }
  $('#s-kalender').innerHTML = any ? h : `<div class="card empty"><b>Die nächsten zwei Wochen sind frei.</b>Termine kommen per „+“, Plaud oder Alexa.</div>`;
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
function getJSON(url) {
  if (AND && AND.httpGet) return new Promise((res, rej) => {
    const id = 'h' + Date.now() + Math.random().toString(16).slice(2);
    httpCbs[id] = (st, text) => { if (st >= 200 && st < 300) { try { res(JSON.parse(text)); } catch (e) { rej(e); } } else rej(new Error('HTTP ' + st)); };
    AND.httpGet(id, url);
    setTimeout(() => { if (httpCbs[id]) { delete httpCbs[id]; rej(new Error('timeout')); } }, 20000);
  });
  return fetch(url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
}
function km(a, b, c, d) { const R = 6371, x = (d - b) * Math.PI / 180 * Math.cos((a + c) * Math.PI / 360), y = (c - a) * Math.PI / 180; return R * Math.sqrt(x * x + y * y); }
function nearAp(lat, lon) { let best = null, bd = 1e9; for (const k in APS) { const d = km(lat, lon, APS[k][0], APS[k][1]); if (d < bd) { bd = d; best = k; } } return { ap: best, d: bd }; }
async function loadFleet(force) {
  if (flBusy || (!force && Date.now() - flTs < 50000)) return;
  flBusy = true; flTs = Date.now();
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
      FL[R] = { lat: a.lat, lon: a.lon, alt, gs: +a.gs || 0, trk: +a.track || +a.true_heading || 0, cs: String(a.flight || '').trim(), ts, ground, ap: na.d < 15 ? na.ap : '', from: old && old.ground ? old.ap : (old && old.from) || '', since: ground ? (old && old.ground && old.ap === (na.d < 15 ? na.ap : '') ? old.since : ts) : (old && !old.ground ? old.since : ts) };
    }
    LS.set('fleet', FL); flErr = '';
  } catch (e) { flErr = 'Flugdaten nicht erreichbar'; }
  flBusy = false;
  if (S.hub) renderHub();
}
// Zustand je Jet: live in der Luft, am Boden (zuletzt gesehen), unbekannt
function fleetState(reg) {
  const f = FL[reg];
  if (!f) return { k: 'none', txt: 'Noch keine Position' };
  const age = Date.now() - f.ts;
  const live = age < 4 * 60000;
  if (live && !f.ground) return { k: 'air', f, txt: `FL${pad(Math.round(f.alt / 100)).padStart(3, '0')} · ${Math.round(f.gs)} kt`, sub: f.cs && f.cs !== reg.replace('-', '') ? f.cs : '' };
  // nicht mehr gesehen: wenn tief bei einem Flughafen, dort gelandet
  const na = nearAp(f.lat, f.lon);
  if (f.ground || (f.alt < 6000 && na.d < 40)) return { k: 'gnd', f, ap: f.ap || (na.d < 40 ? na.ap : ''), txt: (f.ap || (na.d < 40 ? na.ap : '')) || 'am Boden', since: f.ground ? f.since : f.ts };
  return { k: 'lost', f, txt: 'Signal weg ' + hm(new Date(f.ts)), ap: na.d < 150 ? na.ap : '' };
}
// Karte: Web-Mercator wie in KARTE (0,1°)
const MY = lat => -10 * (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
function fleetMap(w, h) {
  const pts = FLEET.map(r => FL[r]).filter(Boolean).map(f => [f.lon * 10, MY(f.lat)]);
  pts.push([APS.EDRY[1] * 10, MY(APS.EDRY[0])]);
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  // Mindestausschnitt etwa 900 km, Rand 18 %
  const minW = 110;
  let cw = Math.max(x1 - x0, minW), ch = Math.max(y1 - y0, minW * h / w);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (cw / ch < w / h) cw = ch * w / h; else ch = cw * h / w;
  cw *= 1.36; ch *= 1.36;
  const vb = [cx - cw / 2, cy - ch / 2, cw, ch];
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
      labels += `<text x="${(x + 14 * sc).toFixed(1)}" y="${(y - 6 * sc).toFixed(1)}" font-size="${(13 * sc).toFixed(2)}" class="fl-lab">${r.slice(2)}</text><text x="${(x + 14 * sc).toFixed(1)}" y="${(y + 9 * sc).toFixed(1)}" font-size="${(11 * sc).toFixed(2)}" class="fl-sub">FL${String(Math.round(st.f.alt / 100)).padStart(3, '0')}</text>`;
    } else {
      const k = st.ap || r;
      const ap = st.ap && APS[st.ap];
      (ground[k] = ground[k] || { x: ap ? ap[1] * 10 : x, y: ap ? MY(ap[0]) : y, regs: [], ap: st.ap }).regs.push(r.slice(2));
    }
  }
  for (const k in ground) {
    const g = ground[k];
    marks += `<circle cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="${(7 * sc).toFixed(2)}" class="fl-gnd"/><text x="${g.x.toFixed(1)}" y="${(g.y + 3.6 * sc).toFixed(1)}" font-size="${(9 * sc).toFixed(2)}" text-anchor="middle" class="fl-n">${g.regs.length}</text>`;
    labels += `<text x="${(g.x + 11 * sc).toFixed(1)}" y="${(g.y - 2 * sc).toFixed(1)}" font-size="${(12.5 * sc).toFixed(2)}" class="fl-lab">${esc(g.ap || '')}</text><text x="${(g.x + 11 * sc).toFixed(1)}" y="${(g.y + 11 * sc).toFixed(1)}" font-size="${(10.5 * sc).toFixed(2)}" class="fl-sub">${esc(g.regs.join(' · '))}</text>`;
  }
  const ed = [APS.EDRY[1] * 10, MY(APS.EDRY[0])];
  const home = `<rect x="${(ed[0] - 4 * sc).toFixed(1)}" y="${(ed[1] - 4 * sc).toFixed(1)}" width="${(8 * sc).toFixed(2)}" height="${(8 * sc).toFixed(2)}" transform="rotate(45 ${ed[0].toFixed(1)} ${ed[1].toFixed(1)})" class="fl-home"/>`;
  return `<svg class="fl-map" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid slice"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" class="fl-sea"/>
    <path d="${KARTE.land}" class="fl-land"/><path d="${KARTE.grenzen}" class="fl-bord" vector-effect="non-scaling-stroke"/>${home}${marks}${labels}</svg>`;
}
function fleetTile() {
  loadFleet();
  const rows = FLEET.map(r => {
    const st = fleetState(r);
    const ic = st.k === 'air' ? '<i class="dot air"></i>' : st.k === 'gnd' ? '<i class="dot gnd"></i>' : '<i class="dot"></i>';
    const det = st.k === 'air' ? `${st.txt}${st.sub ? ' · ' + esc(st.sub) : ''}` : st.k === 'gnd' ? `${st.ap ? st.ap + ' · ' : ''}seit ${relDay(ymd(new Date(st.since))) === 'heute' ? hm(new Date(st.since)) : dayShort(ymd(new Date(st.since)))}` : st.k === 'lost' ? `${st.ap ? 'bei ' + st.ap + ' · ' : ''}${st.txt}` : st.txt;
    return `<div class="fl-r">${ic}<b>${r}</b><span class="fl-st ${st.k}">${st.k === 'air' ? 'In der Luft' : st.k === 'gnd' ? esc(st.txt) : st.k === 'lost' ? 'Unterwegs?' : '–'}</span><small>${det}</small></div>`;
  }).join('');
  const nAir = FLEET.filter(r => fleetState(r).k === 'air').length;
  return `<div class="tile fleet"><div class="fl-head"><div class="t-h">SCA-Flotte live</div><div class="fl-cnt">${nAir ? `${nAir} in der Luft` : 'alle am Boden'}</div></div>
    <div class="fl-mapbox">${fleetMap(560, 360)}</div><div class="fl-list">${rows}</div>
    <div class="fl-foot">${flErr ? esc(flErr) + ' · ' : ''}Daten: adsb.lol (ODbL) · Karte: Natural Earth</div></div>`;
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
    if (!of.length && !dn.length) continue;
    tl += `<div class="pg" style="--pc:${g.c}"><div class="pg-h"><i></i>${esc(g.n)}<span>${dn.length}/${of.length + dn.length}</span></div>
      <div class="list">${of.map(x => itemHTML(x, { sub: sub(x) })).join('')}${dn.map(dRow).join('')}</div></div>`;
  }
  if (!total && !S.tasks.some(isKlaeren)) tl += `<div class="t-free"><b>Nichts geplant.</b>Neue Aufgabe über „Neu“ oder das Mikrofon.</div>`;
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
    muell = `<div class="tile muell ${soon ? 'alert' : ''}"><div class="t-h">Müllabfuhr</div><div class="m-row"><div class="bins-big">${p.bins.map(bigBin).join('')}</div>
      <div class="m-txt"><div class="m-when">${soon ? (p.day === t0 ? 'Heute' : 'Heute Abend raus') : days === 2 ? 'Übermorgen' : 'In ' + days + ' Tagen'}</div><div class="m-what">${esc(names)}${soon ? '' : ' · ' + esc(dayShort(p.day))}</div></div></div>
      ${soon ? `<button class="pill pri big" data-muell="${esc(p.day)}">Tonnen sind draußen</button>` : ''}</div>`;
  } else muell = `<div class="tile muell"><div class="t-h">Müllabfuhr</div><div class="m-what" style="margin-top:auto">Keine Termine eingetragen</div></div>`;

  $('#hub').innerHTML = `
  <div class="tile today"><div class="t-row"><div><div class="t-h">Heute</div><div class="t-sub">${total ? `${done.length} von ${total} erledigt` : esc(dayLong(t0))}</div></div>
      <div class="t-ring">${ring(pct, 70, 'var(--ok)')}<span>${total ? Math.round(pct * 100) + '%' : '✓'}</span></div></div>
    <div class="t-list">${tl}</div>
    <div class="t-add">${AND && AND.listen ? `<button class="pill" id="hubMic" aria-label="Sprechen">${I.mic(24)}</button>` : ''}<button class="pill pri" id="hubAdd">${I.plus(22)} Neu</button></div></div>
  <div class="tile clockt"><div class="clock">${hm(d)}</div><div class="date">${esc(dayLong(t0))}</div><div class="c-g">${esc(greet())}</div>
    <button class="ibtn gear" id="hubGear" aria-label="Einstellungen">${I.gear(22)}</button></div>
  ${weatherTile()}
  ${muell}
  ${fleetTile()}`;
  renderNight();
}
function isNight() { const h = now().getHours(); return h >= 21 || h < 6; }
function renderNight() {
  const el = $('#night');
  const on = S.hub && isNight() && Date.now() > S.nightOff && !$('#ov').classList.contains('on');
  el.classList.toggle('on', on);
  if (!on) return;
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
  document.body.classList.toggle('shop', S.shop && S.screen === 'einkauf');
  keepAwake(!!S.hub || (S.shop && S.screen === 'einkauf'));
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
const RE_DATE = /\b(?:bis\s+)?(?:am\s+)?(heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|nächste\w*\s+woche|\d{1,2}\.\d{1,2}\.?(?:\d{2,4})?)(?:\s+(?:um\s+)?\d{1,2}(?:[:.]\d{2})?\s*(?:uhr)?)?\b|\bum\s+\d{1,2}(?:[:.]\d{2})?\s*(?:uhr)?\b/i;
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
  const body = { content: title, project_id: S.cfg.haushalt, section_id: p.area === 'putzplan' ? sec('Putzplan') : sec('Aufgaben'), labels: (p.area === 'termin' ? ['termin'] : []).concat(p.person ? [p.person] : []) };
  if (p.due) { body.due_string = p.due; body.due_lang = 'de'; }
  addTask(body);
  snack(`${p.area === 'termin' ? 'Termin' : p.area === 'putzplan' ? 'Im Putzplan' : 'Aufgabe'}: ${title}${p.due ? ' · ' + p.due : ''}`);
  render();
}
function openAdd(pre) {
  let p = parseInput(pre || '');
  let forced = null, fp = null;
  sheet(`<h2>Neuer Eintrag</h2>
    <div class="inp"><input id="qIn" placeholder="Milch, Eier · Bad putzen jeden Samstag · Kinderarzt Di 9 Uhr" enterkeyhint="done" autocomplete="off" value="${esc(pre || '')}">${AND && AND.listen ? `<button class="ibtn" data-mic="qIn">${I.mic(22)}</button>` : ''}<button class="go" id="qGo">${I.send(22)}</button></div>
    <div class="chips" id="qChips"></div><div class="chips" id="qPers"></div><div class="sugg" id="qSugg"></div>
    <p class="note" style="margin-top:14px">Mehrere Artikel mit Komma oder „und“. Datum und „jeden …“ werden erkannt; ein Tipp auf den Bereich ändert die Zuordnung.</p>`);
  const inp = $('#qIn');
  const upd = () => {
    p = parseInput(inp.value);
    if (forced) p.area = forced;
    if (fp !== null) p.person = fp; else if (!p.person && S.person) p.person = S.person;
    $('#qPers').innerHTML = inp.value.trim() && p.area !== 'einkauf' ? `<span class="note" style="margin:0 4px 0 2px">Für</span>` + [['', 'Alle']].concat(PEOPLE).map(([k, n, c]) => `<button class="pchip sm ${p.person === k ? 'on' : ''}" data-qp="${k}" style="--pc:${c || 'var(--brand)'}">${k ? '<i></i>' : ''}${esc(n)}</button>`).join('') : '';
    $('#qChips').innerHTML = inp.value.trim() ? AREAS.map(([k, n]) => `<button class="chip ${p.area === k ? 'fill' : ''}" data-area="${k}">${n}</button>`).join('') + (p.due && p.area !== 'einkauf' ? `<span class="chip on">${esc(p.due)}</span>` : '') : '';
    const top = Object.entries(S.freq).sort((a, b) => b[1] - a[1]).map(e => e[0]).filter(n => !S.tasks.some(t => isE(t) && nameOf(t) === n.toLowerCase())).slice(0, 5);
    $('#qSugg').innerHTML = !inp.value.trim() && top.length ? top.map(n => `<button class="chip" data-qsug="${esc(n)}">+ ${esc(n)}</button>`).join('') : '';
  };
  inp.addEventListener('input', () => { forced = null; upd(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
  $('#qChips').addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (b) { forced = b.dataset.area; upd(); inp.focus(); } });
  $('#qPers').addEventListener('click', e => { const b = e.target.closest('[data-qp]'); if (b) { fp = b.dataset.qp; upd(); inp.focus(); } });
  $('#qSugg').addEventListener('click', e => { const b = e.target.closest('[data-qsug]'); if (b) { addEinkauf(b.dataset.qsug); upd(); } });
  const done = () => { if (!inp.value.trim()) return closeSheet(); saveParsed(p); closeSheet(); };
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
    ${!e && !isMuell(t) ? `<div class="field"><label>Für wen?</label><div class="seg">${[['', 'Alle', '']].concat(PEOPLE).map(([k, n, c]) => `<button class="pchip ${personOf(t) === k ? 'on' : ''}" data-tp="${k}" style="--pc:${c || 'var(--brand)'}">${k ? '<i></i>' : ''}${esc(n)}</button>`).join('')}</div></div>` : ''}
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
  const masked = S.token ? S.token.slice(0, 4) + '…' + S.token.slice(-4) : '';
  const theme = S.theme;
  sheet(`<h2>Einstellungen</h2>
    <div class="card"><h3>${esc(S.me ? S.me.name : 'Todoist')}</h3><div class="line">Verbunden mit Todoist · ${esc(masked)}${S.cfg.shared ? ' · Listen geteilt' : ' · Listen noch nicht geteilt'}</div>
      <div class="line" style="margin-top:6px">Zuletzt synchron: ${S.lastSync ? hm(new Date(S.lastSync)) + ' Uhr' : '–'}${S.queue.length ? ` · ${S.queue.length} Änderung(en) warten` : ''}</div>
      <div class="chips"><button class="chip" id="sSync">Jetzt synchronisieren</button><button class="chip" id="sOut">Abmelden</button></div></div>
    <div class="field"><label>Standard-Markt</label><div class="seg">${S.stores.map(s => `<button class="chip ${s === S.store ? 'on' : ''}" data-sstore="${s}">${s}</button>`).join('')}</div></div>
    <div class="field"><label>Anzeige</label><div class="seg">
      <button class="chip ${S.hub ? 'on' : ''}" id="sHub">Tablet-Hub</button>
      ${[['auto', 'Design automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([k, n]) => `<button class="chip ${theme === k ? 'on' : ''}" data-theme="${k}">${n}</button>`).join('')}</div></div>
    <div class="field"><label>Wetter-Ort (Tablet-Hub)</label><div class="inp"><input id="sWx" value="${esc(wxLoc().name)}" enterkeyhint="done" autocomplete="off"><button class="go" id="sWxGo">${I.send(22)}</button></div></div>
    <div class="field"><label>Reihenfolge im Laden</label><div class="note">Lernt beim Einkaufen mit: Was du zuerst abhakst, steht beim nächsten Mal oben. Je Markt eigene Reihenfolge.</div>
      <div class="chips"><button class="chip" id="sOrder">Reihenfolge für ${esc(S.store)} zurücksetzen</button></div></div>
    ${!AND ? `<div class="field"><label>Auf dem iPhone installieren</label><div class="note">In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Danach startet Madhouse wie eine App, im Vollbild.</div></div>` : ''}
    <p class="note">Madhouse Planner · Version ${esc(BUILD)}</p>
    <div class="btnrow"><button class="pill pri" id="sClose">Fertig</button></div>`);
  $('#sClose').onclick = closeSheet;
  $('#sSync').onclick = async () => { closeSheet(); await discover(false).catch(() => { }); sync(true); };
  $('#sOut').onclick = () => { if (!confirmOut()) return; localStorage.clear(); location.reload(); };
  $('#sHub').onclick = () => { S.hub = !S.hub; LS.set('hub', S.hub); closeSheet(); render(); };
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
  $('#sOrder').onclick = () => { LS.set('order-' + S.store, null); LS.set('order-manual-' + S.store, null); toast('Reihenfolge zurückgesetzt'); };
  $$('[data-sstore]').forEach(b => b.onclick = () => { S.store = b.dataset.sstore; LS.set('store', S.store); openSettings(); render(); });
  $$('[data-theme]').forEach(b => b.onclick = () => { S.theme = b.dataset.theme; LS.set('theme', S.theme); applyTheme(); openSettings(); });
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
    <div class="card"><h3>Mit Todoist verbinden</h3><div class="line" style="line-height:1.5">Einkauf, Aufgaben, Wäsche und Müll liegen in Todoist. So seht ihr beide denselben Stand, und Plaud und Alexa schreiben mit.</div>
      <div class="field"><label for="tok">Todoist-API-Token</label><input id="tok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Token einfügen" value="${esc(S.token)}"></div>
      <div class="note">Zu finden in Todoist unter Einstellungen → Integrationen → Entwickler. Der Token bleibt nur auf diesem Gerät.</div>
      ${msg ? `<p class="note" style="color:var(--brand)">${msg}</p>` : ''}
      <div class="btnrow"><button class="pill pri" id="tokGo">Verbinden</button></div></div>`;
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
  const t = e.target;
  const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
  const ck = t.closest('[data-ck]');
  if (ck) {
    const task = S.tasks.find(x => x.id === ck.dataset.ck); if (!task) return;
    if (S.shop && isE(task)) { const n = secNameE(task.section_id); if (!S.shopOrder.includes(n)) S.shopOrder.push(n); }
    const row = ck.closest('.it');
    if (row) { row.classList.add('done'); setTimeout(() => closeTask(task), 220); } else closeTask(task);
    return;
  }
  const ro = t.closest('[data-reopen]'); if (ro) return reopenTask(ro.dataset.reopen);
  const op = t.closest('[data-open]');
  if (op) {
    if (S.shop && S.screen === 'einkauf') { const b = op.closest('.it') && op.closest('.it').querySelector('[data-ck]'); if (b) b.click(); return; }
    return openTask(op.dataset.open);
  }
  const mu = t.closest('[data-muell]');
  if (mu) { const ps = pickups().filter(p => p.day === mu.dataset.muell); ps.forEach(p => closeTask(p.t, 'Tonne abgehakt')); return; }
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
});
document.addEventListener('keydown', e => {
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
let drag = null;
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('#s-einkauf .grip');
  if (!g || drag) return;
  const el = g.closest('.it') || g.closest('.grp');
  if (!el) return;
  e.preventDefault();
  const r = el.getBoundingClientRect();
  const ph = document.createElement('div');
  ph.className = 'ph ' + (el.classList.contains('it') ? 'ph-it' : 'ph-grp');
  ph.style.height = r.height + 'px';
  el.after(ph);
  Object.assign(el.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 50, pointerEvents: 'none' });
  el.classList.add('dragging');
  document.body.appendChild(el);
  drag = { el, ph, item: el.classList.contains('it'), off: e.clientY - r.top, y: e.clientY, pid: e.pointerId };
  try { g.setPointerCapture(e.pointerId); } catch (x) { }
  vib(15);
  requestAnimationFrame(dragTick);
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  e.preventDefault();
  drag.y = e.clientY;
  drag.el.style.top = (e.clientY - drag.off) + 'px';
  dragPlace();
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
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const { el, ph, item } = drag;
  drag = null;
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
document.addEventListener('pointercancel', dragEnd);

$('#fab').onclick = () => openAdd('');
$('#bSettings').onclick = openSettings;
$('#night').addEventListener('click', () => { S.nightOff = Date.now() + 30000; renderNight(); });

// Spracheingabe über die Android-App
let micTarget = null;
function listen(target) { micTarget = target; try { AND.listen(); } catch (e) { toast('Spracheingabe nicht verfügbar'); } }
window.onSpeechFail = () => toast('Keine Spracherkennung gefunden. Bitte die Google-App installieren oder aktualisieren.');
window.onSpeech = text => {
  if (!text) return;
  if (micTarget === 'hub') {
    // Tablet-Hub: Gesagtes direkt speichern, mit Rückgängig
    const p = parseInput(text);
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
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(true); });
window.addEventListener('online', () => sync(true));
window.addEventListener('offline', () => { S.syncState = 'wait'; render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !AND) navigator.serviceWorker.register('sw.js').catch(() => { });
init();
window.__mh = { S, sync, parseInput, render };
