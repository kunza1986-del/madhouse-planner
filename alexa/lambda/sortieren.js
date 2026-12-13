// (Gleiche Logik wie im Alexa-Skill)
// Ordnet Einkaufsartikel einer Abteilung zu und zerlegt gesprochene Listen.
// Deutsche Wörter tragen das Hauptwort am Ende ("Vollkornbrot", "Orangensaft"),
// deshalb zählt ein Treffer am Wortende.

const ABTEILUNGEN = [
  ['Baby', ['windel', 'windeln', 'feuchttücher', 'feuchttuch', 'babybrei', 'brei', 'gläschen', 'milchpulver', 'pre-milch', 'premilch', 'pre milch', 'folgemilch', 'schnuller', 'wundcreme', 'babyöl', 'babybad', 'babyshampoo']],
  ['Drogerie', ['zahnpasta', 'zahncreme', 'zahnbürste', 'duschgel', 'shampoo', 'spülung', 'klopapier', 'toilettenpapier', 'spülmittel', 'waschmittel', 'weichspüler', 'deo', 'deodorant', 'seife', 'küchenrolle', 'taschentücher', 'müllbeutel', 'mülltüten', 'tabs', 'spülmaschinentabs', 'putzmittel', 'reiniger', 'schwamm', 'schwämme', 'rasierer', 'creme', 'wattepads', 'wattestäbchen', 'pflaster', 'tampons', 'binden', 'sonnencreme', 'handseife', 'glasreiniger', 'entkalker', 'batterien', 'glühbirne']],
  ['Getränke', ['wasser', 'sprudel', 'saft', 'bier', 'wein', 'sekt', 'cola', 'limo', 'limonade', 'schorle', 'eistee', 'sprite', 'fanta', 'radler', 'mate', 'energydrink']],
  ['Tiefkühl', ['tiefkühlpizza', 'pommes', 'fischstäbchen', 'tiefkühlgemüse', 'rahmspinat', 'eiswürfel', 'speiseeis', 'kroketten', 'tk']],
  ['Kühlung', ['milch', 'joghurt', 'jogurt', 'butter', 'käse', 'quark', 'sahne', 'eier', 'ei', 'wurst', 'schinken', 'salami', 'frischkäse', 'aufschnitt', 'hähnchen', 'hähnchenbrust', 'fleisch', 'hack', 'lachs', 'fisch', 'tofu', 'margarine', 'schmand', 'mozzarella', 'feta', 'parmesan', 'würstchen', 'speck', 'pudding', 'skyr', 'kefir', 'buttermilch', 'creme fraiche', 'crème fraîche', 'gnocchi', 'teig', 'blätterteig', 'pizzateig', 'hefe', 'hummus']],
  ['Brot & Backwaren', ['brot', 'brötchen', 'toast', 'baguette', 'croissant', 'croissants', 'brezel', 'brezeln', 'laugenstange', 'zwieback', 'knäckebrot', 'semmel', 'wecken', 'kuchen']],
  ['Obst & Gemüse', ['apfel', 'äpfel', 'banane', 'bananen', 'tomate', 'tomaten', 'gurke', 'gurken', 'salat', 'kartoffel', 'kartoffeln', 'zwiebel', 'zwiebeln', 'paprika', 'karotte', 'karotten', 'möhre', 'möhren', 'zitrone', 'zitronen', 'limette', 'limetten', 'beeren', 'obst', 'gemüse', 'avocado', 'avocados', 'knoblauch', 'pilze', 'champignons', 'brokkoli', 'zucchini', 'spinat', 'trauben', 'birne', 'birnen', 'orange', 'orangen', 'mandarine', 'mandarinen', 'clementinen', 'kiwi', 'kiwis', 'mango', 'ananas', 'melone', 'lauch', 'porree', 'sellerie', 'kohl', 'blumenkohl', 'kohlrabi', 'ingwer', 'kräuter', 'petersilie', 'basilikum', 'schnittlauch', 'radieschen', 'rucola', 'süßkartoffel', 'süßkartoffeln', 'mais', 'aubergine', 'kürbis', 'erdbeeren', 'heidelbeeren', 'himbeeren', 'pflaumen', 'nektarinen', 'pfirsiche']],
  ['Vorrat', ['nudeln', 'spaghetti', 'reis', 'mehl', 'zucker', 'salz', 'pfeffer', 'öl', 'olivenöl', 'essig', 'kaffee', 'kaffeebohnen', 'tee', 'müsli', 'haferflocken', 'cornflakes', 'konserve', 'konserven', 'tomatensoße', 'tomatensauce', 'passata', 'honig', 'marmelade', 'nutella', 'gewürz', 'gewürze', 'brühe', 'linsen', 'bohnen', 'kichererbsen', 'chips', 'schokolade', 'kekse', 'gummibärchen', 'nüsse', 'mandeln', 'senf', 'ketchup', 'mayo', 'mayonnaise', 'backpulver', 'vanillezucker', 'puderzucker', 'kakao', 'tomatenmark', 'thunfisch', 'couscous', 'quinoa', 'erdnussbutter', 'cracker', 'salzstangen']],
];

// Kurze Wörter nur als ganzes Wort, damit "reis" nicht als "eis" zählt
const NUR_GANZ = new Set(['ei', 'eis', 'tee', 'öl', 'tk', 'mais', 'hack', 'brei', 'deo', 'mate']);
// Getränke, Tiefkühl und "eis" als ganzes Wort
const EXTRA_GANZ = { 'eis': 'Tiefkühl' };

// Funktionswörter und Adjektive klein, Hauptwörter (auch Liter, Packung, Größe) groß
const KLEIN = new Set(['und', 'mit', 'ohne', 'für', 'von', 'vom', 'zum', 'zur', 'der', 'die', 'das', 'x', 'mal', 'große', 'großes', 'großen', 'großer', 'kleine', 'kleines', 'kleinen', 'kleiner', 'frische', 'frischen', 'frisches', 'frischer', 'griechischer', 'griechischen', 'laktosefreie', 'laktosefreien', 'vegane', 'veganen', 'rote', 'roten', 'grüne', 'grünen', 'gelbe', 'gelben', 'weiße', 'weißen']);
const ZAHLWORT = { 'ein': '1', 'eine': '1', 'einen': '1', 'zwei': '2', 'drei': '3', 'vier': '4', 'fünf': '5', 'sechs': '6', 'sieben': '7', 'acht': '8', 'neun': '9', 'zehn': '10', 'elf': '11', 'zwölf': '12' };
const ZAHLEN = new Set(Object.keys(ZAHLWORT).concat(['halbe', 'halben']));

function abteilungFuerWort(w) {
  if (EXTRA_GANZ[w]) return EXTRA_GANZ[w];
  for (const [name, liste] of ABTEILUNGEN) {
    for (const kw of liste) {
      if (w === kw) return name;
      if (!NUR_GANZ.has(kw) && kw.length >= 4 && w.endsWith(kw)) return name;
    }
  }
  return null;
}

function abteilung(text) {
  const t = String(text).toLowerCase().trim();
  // ganze Phrase zuerst (z. B. "creme fraiche")
  for (const [name, liste] of ABTEILUNGEN) if (liste.includes(t)) return name;
  const woerter = t.split(/[\s\-]+/).filter(Boolean);
  // Hauptwort steht meist hinten
  for (let i = woerter.length - 1; i >= 0; i--) {
    const a = abteilungFuerWort(woerter[i]);
    if (a) return a;
  }
  return 'Sonstiges';
}

function gross(text) {
  const s = String(text);
  return s.trim().split(/\s+/).map((w, i) => {
    const l = w.toLowerCase();
    if (ZAHLWORT[l] && (i > 0 || s.trim().split(/\s+/).length > 1)) return ZAHLWORT[l];
    if (i > 0 && (KLEIN.has(l) || ZAHLEN.has(l))) return l;
    if (/^\d/.test(w)) return w;
    return w.charAt(0).toUpperCase() + w.slice(1);
  }).join(' ');
}

// "milch eier und zwei liter orangensaft" → ["Milch", "Eier", "zwei Liter Orangensaft"]
function zerlegen(gesprochen) {
  const roh = String(gesprochen || '').toLowerCase()
    .replace(/[.!?]/g, ' ')
    .replace(/\b(bitte|noch|auch|mal)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!roh) return [];
  const teile = roh.split(/\s*(?:,|\bund\b|\bsowie\b|\bplus\b)\s*/).map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const teil of teile) {
    const woerter = teil.split(' ');
    // Mehrere bekannte Artikel ohne "und" dazwischen ("milch eier butter") trennen,
    // aber Beschreibungen wie "frische milch" oder "zwei liter milch" zusammenlassen
    const alleBekannt = woerter.length > 1 && woerter.every(w => abteilungFuerWort(w) && !KLEIN.has(w) && !ZAHLEN.has(w));
    if (alleBekannt) woerter.forEach(w => out.push(w));
    else out.push(teil);
  }
  return out.map(gross).filter(s => s.length > 1);
}


// ---------- Mengen ----------
// Gespeichert wird lesbar im Titel: "2 l Milch", "500 g Hack", "3 Bananen". Alte Form "Milch · 2x" wird auch erkannt.
const EINHEITEN = [
  ['g', ['g', 'gr', 'gramm']], ['kg', ['kg', 'kilo', 'kilogramm']], ['ml', ['ml', 'milliliter']], ['l', ['l', 'liter', 'ltr']],
  ['Pck.', ['pck', 'packung', 'packungen', 'pack', 'päckchen', 'packs']], ['Fl.', ['fl', 'flasche', 'flaschen']],
  ['Dose', ['dose', 'dosen']], ['Becher', ['becher']], ['Glas', ['glas', 'gläser']], ['Kiste', ['kiste', 'kisten', 'kasten', 'kästen']],
  ['Bund', ['bund']], ['Netz', ['netz', 'netze']], ['Beutel', ['beutel', 'tüte', 'tüten']], ['Rolle', ['rolle', 'rollen']], ['Tafel', ['tafel', 'tafeln']],
  ['', ['stück', 'stk', 'st']],
];
const MEHRZAHL = { Dose: 'Dosen', Glas: 'Gläser', Kiste: 'Kisten', Netz: 'Netze', Rolle: 'Rollen', Tafel: 'Tafeln' };
function einheit(w) {
  const l = String(w || '').toLowerCase().replace(/\.$/, '');
  for (const [k, liste] of EINHEITEN) if (liste.includes(l)) return k;
  return null;
}
const ZAHL = '(\\d+(?:[.,]\\d+)?|' + Object.keys(ZAHLWORT).join('|') + ')';
const RE_VORN = new RegExp('^' + ZAHL + '\\s*(?:x|×)?\\s*([a-zäöü]+\\.?)?\\s+(.+)$', 'i');
function zahl(z) { z = String(z).toLowerCase(); return ZAHLWORT[z] ? +ZAHLWORT[z] : parseFloat(z.replace(',', '.')); }
function menge(text) {
  let s = String(text || '').trim(), n = 1, unit = '';
  let m = /\s*·\s*(\d+)\s*x$/i.exec(s) || /\s+(?:(\d+)\s*[x×]|[x×]\s*(\d+))$/i.exec(s);
  if (m) { n = +(m[1] || m[2]); s = s.slice(0, m.index).trim(); return { n, unit, name: s }; }
  m = RE_VORN.exec(s);
  if (m) {
    const e = m[2] ? einheit(m[2]) : '';
    if (e !== null) return { n: zahl(m[1]) || 1, unit: e, name: m[3].trim() };
    return { n: zahl(m[1]) || 1, unit: '', name: (m[2] + ' ' + m[3]).trim() };
  }
  m = /^(\d+(?:[.,]\d+)?)(g|kg|ml|l)\s+(.+)$/i.exec(s);
  if (m) return { n: zahl(m[1]), unit: einheit(m[2]), name: m[3].trim() };
  return { n, unit, name: s };
}
function zahlText(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }
function einheitText(unit, n) { return n !== 1 && MEHRZAHL[unit] ? MEHRZAHL[unit] : unit; }
// kurze Anzeige für das Mengen-Schild: "2 l", "3×", "" bei 1 Stück
function mengeKurz(m) { if (!m.unit && m.n === 1) return ''; return m.unit ? zahlText(m.n) + ' ' + einheitText(m.unit, m.n) : zahlText(m.n) + '×'; }
function mengeTitel(m) {
  const name = m.name.charAt(0).toUpperCase() + m.name.slice(1);
  if (!m.unit && m.n === 1) return name;
  return zahlText(m.n) + ' ' + (m.unit ? einheitText(m.unit, m.n) + ' ' : '') + name;
}

function aufzaehlen(liste) {
  if (liste.length <= 1) return liste.join('');
  return liste.slice(0, -1).join(', ') + ' und ' + liste[liste.length - 1];
}

const SORT = { abteilung, zerlegen, gross, aufzaehlen, menge, mengeKurz, mengeTitel, einheitText, zahlText, ABTEILUNGEN };
if (typeof module !== 'undefined') module.exports = SORT;
