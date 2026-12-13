// Lokaler Test des Skills mit nachgebautem Todoist (kein Netz nötig)
process.env.MADHOUSE_JETZT = process.env.MADHOUSE_JETZT || '2026-12-14T08:30:00Z';
const path = require('path');
const L = p => path.join(__dirname, '..', 'lambda', p);
const cfg = require(L('config'));
cfg.TODOIST_TOKEN = 'test';
const td = require(L('todoist'));
let id = 100;
const tasks = [
  { id: 't1', content: 'Tonnen raus: Bio (grün) + Wertstoffe (gelb)', project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_MUELL, due: { date: '2026-12-14T19:00:00' } },
  { id: 't2', content: 'Tonne raus: Restmüll (grau)', project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_MUELL, due: { date: '2026-12-16T19:00:00' } },
  { id: 't3', content: 'Bad putzen', project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_PUTZPLAN, due: { date: '2026-12-14' } },
  { id: 't4', content: 'Butter', project_id: cfg.PROJEKT_EINKAUF, section_id: cfg.ABSCHNITTE_EINKAUF['Kühlung'] },
];
const log = [];
td.api.anfrage = async (m, pfad, body) => {
  log.push(m + ' ' + pfad.split('?')[0] + (body ? ' ' + JSON.stringify(body) : ''));
  if (m === 'GET') {
    const q = new URLSearchParams(pfad.split('?')[1]);
    return { results: tasks.filter(t => !t.done && (!q.get('project_id') || t.project_id === q.get('project_id')) && (!q.get('section_id') || t.section_id === q.get('section_id'))), next_cursor: null };
  }
  if (pfad === '/tasks') { const t = Object.assign({ id: 'n' + (id++) }, body); if (body.due_datetime) t.due = { date: body.due_datetime }; tasks.push(t); return t; }
  if (pfad === '/tasks/quick') { const t = { id: 'q' + (id++), content: body.text.replace(/ [#/@]\S+/g, ''), project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_AUFGABEN, due: /freitag/i.test(body.text) ? { date: '2026-12-18' } : null }; t.content = t.content.replace(/ bis freitag/i, ''); tasks.push(t); return t; }
  const c = /^\/tasks\/(\w+)\/close$/.exec(pfad); if (c) { tasks.find(t => t.id === c[1]).done = true; return null; }
  const u = /^\/tasks\/(\w+)$/.exec(pfad); if (u && m === 'POST') { const t = tasks.find(x => x.id === u[1]); Object.assign(t, body); return t; }
  throw new Error('unbekannt ' + pfad);
};
const { handler } = require(L('index'));
function env(type, intent, slots, attrs) {
  const req = { type, requestId: 'r', locale: 'de-DE', timestamp: new Date().toISOString() };
  if (intent) req.intent = { name: intent, confirmationStatus: 'NONE', slots: Object.fromEntries(Object.entries(slots || {}).map(([k, v]) => [k, { name: k, value: v }])) };
  return { version: '1.0', session: { new: !attrs, sessionId: 's', application: { applicationId: 'a' }, attributes: attrs || {}, user: { userId: 'u' } }, context: { System: { application: { applicationId: 'a' }, user: { userId: 'u' } } }, request: req };
}
const say = r => (r.response.outputSpeech ? r.response.outputSpeech.ssml.replace(/<\/?speak>/g, '') : '(still)') + (r.response.shouldEndSession === false ? '  [offen]' : '');
(async () => {
  const fall = [
    ['Start', env('LaunchRequest')],
    ['Aufgabe für Luis', env('IntentRequest', 'AufgabeHinzufuegenIntent', { aufgabe: 'kita tasche packen für luis' })],
    ['Einkauf: milch eier und butter', env('IntentRequest', 'EinkaufHinzufuegenIntent', { artikel: 'milch eier und butter' })],
    ['Einkauf: zwei liter orangensaft und windeln größe vier', env('IntentRequest', 'EinkaufHinzufuegenIntent', { artikel: 'zwei liter orangensaft und windeln größe vier' })],
    ['Liste vorlesen', env('IntentRequest', 'EinkaufVorlesenIntent')],
    ['Milch ist gekauft', env('IntentRequest', 'EinkaufErledigtIntent', { artikel: 'milch' })],
    ['Müll?', env('IntentRequest', 'MuellIntent')],
    ['Müll am 17.12.?', env('IntentRequest', 'MuellIntent', { datum: '2026-12-17' })],
    ['Müll am 18.12.?', env('IntentRequest', 'MuellIntent', { datum: '2026-12-18' })],
    ['Heute', env('IntentRequest', 'HeuteIntent')],
    ['Waschmaschine 2 h', env('IntentRequest', 'WaescheIntent', { geraet: 'waschmaschine', dauer: 'PT2H' })],
    ['Trockner 90 min', env('IntentRequest', 'WaescheIntent', { geraet: 'trockner', dauer: 'PT1H30M' })],
    ['Wäsche ohne Dauer', env('IntentRequest', 'WaescheIntent', { geraet: 'wäsche' })],
    ['Aufgabe', env('IntentRequest', 'AufgabeHinzufuegenIntent', { aufgabe: 'dachrinne prüfen bis freitag' })],
    ['Tonne draußen', env('IntentRequest', 'MuellErledigtIntent')],
    ['Müll danach', env('IntentRequest', 'MuellIntent')],
    ['Leere Eingabe', env('IntentRequest', 'EinkaufHinzufuegenIntent', {})],
    ['Hilfe', env('IntentRequest', 'AMAZON.HelpIntent')],
    ['In Sitzung: Liste', env('IntentRequest', 'EinkaufVorlesenIntent', {}, { offen: true })],
    ['Stopp', env('IntentRequest', 'AMAZON.StopIntent')],
  ];
  for (const [name, e] of fall) {
    const r = await new Promise((res, rej) => handler(e, {}, (err, out) => err ? rej(err) : res(out)));
    console.log('• ' + name + '\n  ' + say(r));
  }
  console.log('\nTodoist-Aufrufe (schreibend):'); log.filter(l => !l.startsWith('GET')).forEach(l => console.log('  ' + l));
})().catch(e => { console.error(e); process.exit(1); });
