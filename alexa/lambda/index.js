// Madhouse Planer – Alexa-Skill für den Familienhaushalt
// Daten liegen in Todoist (Projekte "Einkauf" und "Haushalt").
const Alexa = require('ask-sdk-core');
const cfg = require('./config');
const td = require('./todoist');
const { abteilung, zerlegen, gross, aufzaehlen, menge, mengeTitel } = require('./sortieren');

// Mengen für die Sprachausgabe ausschreiben ("2 l Milch" → "2 Liter Milch")
function sprich(text) {
  return String(text).replace(/^(\d+(?:,\d+)?)\s+(g|kg|ml|l|Pck\.|Fl\.)\s/, (m, n, u) => {
    const eins = n === '1';
    const w = { g: 'Gramm', kg: 'Kilo', ml: 'Milliliter', l: 'Liter', 'Pck.': eins ? 'Packung' : 'Packungen', 'Fl.': eins ? 'Flasche' : 'Flaschen' }[u];
    return n + ' ' + w + ' ';
  });
}

// ---------- Zeit (alles in Europe/Berlin) ----------
const jetzt = () => new Date(process.env.MADHOUSE_JETZT || Date.now());
function berlin(d) {
  const s = new Intl.DateTimeFormat('sv-SE', { timeZone: cfg.ZEITZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
  const [datum, zeit] = s.split(' ');
  return { datum, zeit };
}
function plusTage(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function tagText(iso) {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}
function faellig(task) {
  const d = task.due && (task.due.datetime || task.due.date);
  if (!d) return null;
  if (d.length === 10) return { datum: d, zeit: null };
  if (/Z$|[+-]\d\d:\d\d$/.test(d)) return berlin(new Date(d));
  return { datum: d.slice(0, 10), zeit: d.slice(11, 16) };
}
const esc = s => String(s).replace(/&/g, ' und ').replace(/[<>"]/g, '');

// ---------- Antworten ----------
function antwort(h, text, nachfrage) {
  const attr = h.attributesManager.getSessionAttributes();
  const rb = h.responseBuilder.speak(esc(text));
  if (nachfrage || attr.offen) {
    rb.reprompt(nachfrage || 'Noch etwas?');
    if (!nachfrage) rb.speak(esc(text) + ' Noch etwas?');
    return rb.withShouldEndSession(false).getResponse();
  }
  return rb.withShouldEndSession(true).getResponse();
}
const slot = (h, name) => Alexa.getSlotValue(h.requestEnvelope, name);
const istIntent = (h, name) => Alexa.getRequestType(h.requestEnvelope) === 'IntentRequest' && Alexa.getIntentName(h.requestEnvelope) === name;

// ---------- Müll ----------
async function muellTermine() {
  const liste = await td.aufgaben({ project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_MUELL });
  return liste.map(t => {
    const f = faellig(t);
    if (!f) return null;
    // Aufgabe liegt am Vorabend, abgeholt wird am Tag danach
    const tonnen = String(t.content).replace(/^[^:]*:\s*/, '').replace(/\s*\([^)]*\)/g, '').split(/\s*\+\s*/).filter(Boolean);
    return { id: t.id, abholung: plusTage(f.datum, 1), tonnen };
  }).filter(Boolean).sort((a, b) => a.abholung.localeCompare(b.abholung));
}
function muellSatz(t, heute) {
  const was = aufzaehlen(t.tonnen);
  const eine = t.tonnen.length === 1;
  if (t.abholung === heute) return `Heute ist Abfuhr für ${was}. Falls ${eine ? 'die Tonne' : 'die Tonnen'} noch nicht draußen ${eine ? 'steht' : 'stehen'}: schnell raus damit.`;
  if (t.abholung === plusTage(heute, 1)) return `Morgen ist Abfuhr für ${was}. ${eine ? 'Die Tonne muss' : 'Die Tonnen müssen'} heute Abend raus.`;
  return `Die nächste Abfuhr ist am ${tagText(t.abholung)}: ${was}.`;
}

// ---------- Handler ----------
const Start = {
  canHandle: h => Alexa.getRequestType(h.requestEnvelope) === 'LaunchRequest',
  async handle(h) {
    h.attributesManager.setSessionAttributes({ offen: true });
    const heute = berlin(jetzt()).datum;
    let hinweis = '';
    try {
      const naechste = (await muellTermine()).find(t => t.abholung >= heute);
      if (naechste && naechste.abholung <= plusTage(heute, 1)) hinweis = ' ' + muellSatz(naechste, heute);
    } catch (e) { /* Start soll nie an Todoist scheitern */ }
    return h.responseBuilder
      .speak('Madhouse Planer hier.' + esc(hinweis) + ' Was soll ich tun?')
      .reprompt('Du kannst zum Beispiel sagen: setz Milch auf die Einkaufsliste. Oder: welche Tonne muss raus?')
      .withShouldEndSession(false).getResponse();
  },
};

const EinkaufHinzufuegen = {
  canHandle: h => istIntent(h, 'EinkaufHinzufuegenIntent'),
  async handle(h) {
    const artikel = zerlegen(slot(h, 'artikel'));
    if (!artikel.length) return antwort(h, 'Was soll auf die Einkaufsliste?', 'Was soll auf die Einkaufsliste?');
    const offen = await td.aufgaben({ project_id: cfg.PROJEKT_EINKAUF });
    const name = c => menge(c).name.toLowerCase();
    const neu = [], mehr = [];
    for (const a of artikel) {
      const m = menge(a);
      const ex = offen.find(t => name(t.content) === m.name.toLowerCase());
      if (ex) {
        // schon auf der Liste: Menge erhöhen wie in der App
        const e = menge(ex.content);
        const titel = mengeTitel(e.unit === m.unit ? { n: e.n + m.n, unit: e.unit, name: e.name } : { n: m.n, unit: m.unit, name: e.name });
        await td.aendern(ex.id, { content: titel });
        ex.content = titel;
        mehr.push(titel);
        continue;
      }
      const titel = mengeTitel(m);
      const t = await td.anlegen({ content: titel, project_id: cfg.PROJEKT_EINKAUF, section_id: cfg.ABSCHNITTE_EINKAUF[abteilung(m.name)], labels: ['alexa'] });
      offen.push(t || { content: titel });
      neu.push(titel);
    }
    let text = '';
    if (neu.length) text += `Okay, ${aufzaehlen(neu.map(sprich))} ${neu.length === 1 ? 'steht' : 'stehen'} auf der Einkaufsliste.`;
    if (mehr.length) text += ` Jetzt auf der Liste: ${aufzaehlen(mehr.map(sprich))}.`;
    return antwort(h, text.trim());
  },
};

const EinkaufVorlesen = {
  canHandle: h => istIntent(h, 'EinkaufVorlesenIntent'),
  async handle(h) {
    const offen = await td.aufgaben({ project_id: cfg.PROJEKT_EINKAUF });
    if (!offen.length) return antwort(h, 'Die Einkaufsliste ist leer. Kühlschrank voll?');
    // Reihenfolge wie im Laden: Obst zuerst, Drogerie zuletzt
    const laden = ['Obst & Gemüse', 'Brot & Backwaren', 'Kühlung', 'Tiefkühl', 'Vorrat', 'Getränke', 'Drogerie', 'Baby', 'Sonstiges'].map(n => cfg.ABSCHNITTE_EINKAUF[n]);
    const pos = t => { const i = laden.indexOf(t.section_id); return i < 0 ? 99 : i; };
    const sortiert = offen.slice().sort((a, b) => pos(a) - pos(b));
    const namen = sortiert.map(t => sprich(t.content));
    const max = 15;
    let text = `Auf der Einkaufsliste ${namen.length === 1 ? 'steht' : 'stehen'} ${namen.length === 1 ? 'eine Sache' : namen.length + ' Sachen'}: ${aufzaehlen(namen.slice(0, max))}`;
    if (namen.length > max) text += ` und ${namen.length - max} weitere`;
    return antwort(h, text + '.');
  },
};

const EinkaufErledigt = {
  canHandle: h => istIntent(h, 'EinkaufErledigtIntent'),
  async handle(h) {
    const artikel = zerlegen(slot(h, 'artikel'));
    if (!artikel.length) return antwort(h, 'Was soll ich von der Liste streichen?', 'Was soll ich von der Liste streichen?');
    const offen = await td.aufgaben({ project_id: cfg.PROJEKT_EINKAUF });
    const weg = [], fehlt = [];
    for (const a of artikel) {
      const s = a.toLowerCase();
      const t = offen.find(x => String(x.content).toLowerCase() === s) || offen.find(x => String(x.content).toLowerCase().includes(s));
      if (t) { await td.abschliessen(t.id); offen.splice(offen.indexOf(t), 1); weg.push(t.content); } else fehlt.push(a);
    }
    let text = '';
    if (weg.length) text += `${aufzaehlen(weg)} ${weg.length === 1 ? 'ist' : 'sind'} abgehakt.`;
    if (fehlt.length) text += ` ${aufzaehlen(fehlt)} habe ich auf der Liste nicht gefunden.`;
    return antwort(h, text.trim());
  },
};

const Muell = {
  canHandle: h => istIntent(h, 'MuellIntent'),
  async handle(h) {
    const heute = berlin(jetzt()).datum;
    const termine = await muellTermine();
    const tag = slot(h, 'datum');
    if (tag && /^\d{4}-\d{2}-\d{2}$/.test(tag)) {
      const t = termine.find(x => x.abholung === tag);
      if (!t) return antwort(h, `Am ${tagText(tag)} wird kein Müll abgeholt.`);
      if (t.abholung <= plusTage(heute, 1)) return antwort(h, muellSatz(t, heute));
      return antwort(h, `Am ${tagText(tag)} ist Abfuhr für ${aufzaehlen(t.tonnen)}.`);
    }
    const naechste = termine.find(t => t.abholung >= heute);
    if (!naechste) return antwort(h, 'Ich habe keine weiteren Abfuhrtermine. Bitte den neuen Entsorgungsplan eintragen.');
    return antwort(h, muellSatz(naechste, heute));
  },
};

const MuellErledigt = {
  canHandle: h => istIntent(h, 'MuellErledigtIntent'),
  async handle(h) {
    const heute = berlin(jetzt()).datum;
    const faelligJetzt = (await muellTermine()).filter(t => t.abholung === heute || t.abholung === plusTage(heute, 1));
    if (!faelligJetzt.length) return antwort(h, 'Gerade muss keine Tonne raus. Trotzdem danke!');
    for (const t of faelligJetzt) await td.abschliessen(t.id);
    return antwort(h, 'Super, ist abgehakt. Die Erinnerung ist damit erledigt.');
  },
};

function dauerMinuten(iso) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(iso || ''));
  if (!m) return 0;
  return (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) + Math.round((+m[4] || 0) / 60);
}

const Waesche = {
  canHandle: h => istIntent(h, 'WaescheIntent'),
  async handle(h) {
    const min = dauerMinuten(slot(h, 'dauer'));
    const geraet = String(slot(h, 'geraet') || 'waschmaschine').toLowerCase();
    if (!min) return h.responseBuilder.speak('Wie lange läuft die Maschine? Sag zum Beispiel: die Waschmaschine läuft zwei Stunden.')
      .reprompt('Sag zum Beispiel: die Waschmaschine läuft zwei Stunden.').withShouldEndSession(false).getResponse();
    const fertig = new Date(jetzt().getTime() + min * 60000);
    const trockner = geraet.includes('trockner');
    await td.anlegen({
      content: trockner ? 'Wäsche aus dem Trockner holen' : 'Wäsche aufhängen',
      project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_WAESCHE, labels: ['alexa'],
      due_datetime: fertig.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    });
    const uhr = berlin(fertig).zeit;
    return antwort(h, `Alles klar. ${trockner ? 'Der Trockner' : 'Die Waschmaschine'} ist um ${uhr} Uhr fertig, dann kommt die Erinnerung ${trockner ? 'zum Ausräumen' : 'zum Aufhängen'}.`);
  },
};

const AufgabeHinzufuegen = {
  canHandle: h => istIntent(h, 'AufgabeHinzufuegenIntent'),
  async handle(h) {
    const text = String(slot(h, 'aufgabe') || '').trim();
    if (!text) return antwort(h, 'Was soll ich notieren?', 'Was soll ich notieren?');
    // „für Papa/Mama/Luis/Malea“ → Label der Person (Filter in der App)
    const pm = /(?:^\s*(papa|mama|luis|malea)\s*[:,-]?\s+)|(?:\s*\bfür\s+(papa|mama|luis|malea)\b)/i.exec(text);
    const person = pm ? (pm[1] || pm[2]).toLowerCase() : '';
    const rein = pm ? (text.slice(0, pm.index) + ' ' + text.slice(pm.index + pm[0].length)).replace(/\s+/g, ' ').trim() : text;
    const titel = gross(rein.charAt(0)) + rein.slice(1);
    let t;
    try { t = await td.schnell(`${titel} #Haushalt /Aufgaben @alexa${person ? ' @' + person : ''}`); }
    catch (e) { t = await td.anlegen({ content: titel, project_id: cfg.PROJEKT_HAUSHALT, section_id: cfg.ABSCHNITT_AUFGABEN, labels: ['alexa'].concat(person ? [person] : []) }); }
    const f = t && faellig(t);
    const wann = f ? ` für ${f.datum === berlin(jetzt()).datum ? 'heute' : tagText(f.datum)}${f.zeit ? ' um ' + f.zeit + ' Uhr' : ''}` : '';
    return antwort(h, `Notiert${person ? ' für ' + person.charAt(0).toUpperCase() + person.slice(1) : ''}${wann}: ${(t && t.content) || titel}.`);
  },
};

const Heute = {
  canHandle: h => istIntent(h, 'HeuteIntent'),
  async handle(h) {
    const heute = berlin(jetzt()).datum;
    const [haushalt, einkauf, muell] = await Promise.all([
      td.aufgaben({ project_id: cfg.PROJEKT_HAUSHALT }),
      td.aufgaben({ project_id: cfg.PROJEKT_EINKAUF }),
      muellTermine(),
    ]);
    const dran = haushalt.filter(t => t.section_id !== cfg.ABSCHNITT_MUELL).filter(t => { const f = faellig(t); return f && f.datum <= heute; })
      .map(t => { const f = faellig(t); return f.zeit && f.datum === heute ? `${t.content} um ${f.zeit} Uhr` : String(t.content); });
    const teile = [];
    teile.push(dran.length ? `Heute steht an: ${aufzaehlen(dran.slice(0, 8))}.` : 'Heute steht im Haushalt nichts an.');
    const m = muell.find(t => t.abholung >= heute);
    if (m && m.abholung <= plusTage(heute, 1)) teile.push(muellSatz(m, heute));
    teile.push(einkauf.length ? `Auf der Einkaufsliste ${einkauf.length === 1 ? 'steht eine Sache' : 'stehen ' + einkauf.length + ' Sachen'}.` : 'Die Einkaufsliste ist leer.');
    return antwort(h, teile.join(' '));
  },
};

const Hilfe = {
  canHandle: h => istIntent(h, 'AMAZON.HelpIntent'),
  handle(h) {
    h.attributesManager.setSessionAttributes({ offen: true });
    return h.responseBuilder.speak('Ich kümmere mich um Einkauf, Müll, Wäsche und Aufgaben. Sag zum Beispiel: setz Milch und Eier auf die Einkaufsliste. Welche Tonne muss raus? Die Waschmaschine läuft zwei Stunden. Oder: was steht heute an?')
      .reprompt('Was soll ich tun?').withShouldEndSession(false).getResponse();
  },
};

const Ja = {
  canHandle: h => istIntent(h, 'AMAZON.YesIntent'),
  handle: h => h.responseBuilder.speak('Was soll ich tun?').reprompt('Was soll ich tun?').withShouldEndSession(false).getResponse(),
};

const Ende = {
  canHandle: h => istIntent(h, 'AMAZON.StopIntent') || istIntent(h, 'AMAZON.CancelIntent') || istIntent(h, 'AMAZON.NavigateHomeIntent') || istIntent(h, 'AMAZON.NoIntent'),
  handle: h => h.responseBuilder.speak('Bis später.').withShouldEndSession(true).getResponse(),
};

const NichtVerstanden = {
  canHandle: h => istIntent(h, 'AMAZON.FallbackIntent'),
  handle: h => h.responseBuilder.speak('Das habe ich nicht verstanden. Sag zum Beispiel: setz Milch auf die Einkaufsliste.')
    .reprompt('Was soll ich tun?').withShouldEndSession(false).getResponse(),
};

const SitzungEnde = {
  canHandle: h => Alexa.getRequestType(h.requestEnvelope) === 'SessionEndedRequest',
  handle: h => h.responseBuilder.getResponse(),
};

const Fehler = {
  canHandle: () => true,
  handle(h, err) {
    console.log('Fehler:', err && err.stack || err);
    const token = String(cfg.TODOIST_TOKEN).startsWith('HIER_');
    return h.responseBuilder.speak(token ? 'Der Todoist-Zugang ist noch nicht eingerichtet. Bitte den Token in der Datei config eintragen.' : 'Todoist ist gerade nicht erreichbar. Versuch es gleich noch einmal.')
      .withShouldEndSession(true).getResponse();
  },
};

exports.handler = Alexa.SkillBuilders.custom()
  .addRequestHandlers(Start, EinkaufHinzufuegen, EinkaufVorlesen, EinkaufErledigt, Muell, MuellErledigt, Waesche, AufgabeHinzufuegen, Heute, Hilfe, Ja, Ende, NichtVerstanden, SitzungEnde)
  .addErrorHandlers(Fehler)
  .withCustomUserAgent('madhouse-planer/1.0')
  .lambda();

// für Tests
exports._intern = { berlin, plusTage, tagText, dauerMinuten, muellSatz };
