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

function aufzaehlen(liste) {
  if (liste.length <= 1) return liste.join('');
  return liste.slice(0, -1).join(', ') + ' und ' + liste[liste.length - 1];
}

const SORT = { abteilung, zerlegen, gross, aufzaehlen, ABTEILUNGEN };
if (typeof module !== 'undefined') module.exports = SORT;
