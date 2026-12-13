// Kleiner Todoist-Client (API v1) ohne Zusatzpakete
const https = require('https');
const cfg = require('./config');

const BASIS = 'https://api.todoist.com/api/v1';

function anfrage(methode, pfad, body) {
  return new Promise((resolve, reject) => {
    const daten = body ? JSON.stringify(body) : null;
    const url = new URL(BASIS + pfad);
    const req = https.request({
      method: methode,
      hostname: url.hostname,
      path: url.pathname + url.search,
      headers: Object.assign({ Authorization: 'Bearer ' + cfg.TODOIST_TOKEN },
        daten ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(daten) } : {}),
      timeout: 6000,
    }, res => {
      let txt = '';
      res.on('data', c => { txt += c; });
      res.on('end', () => {
        if (res.statusCode >= 300) return reject(new Error('Todoist ' + res.statusCode + ': ' + txt.slice(0, 200)));
        if (!txt) return resolve(null);
        try { resolve(JSON.parse(txt)); } catch (e) { resolve(txt); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Todoist antwortet nicht')));
    req.on('error', reject);
    if (daten) req.write(daten);
    req.end();
  });
}

// Für Tests austauschbar
const api = { anfrage };

async function aufgaben(param) {
  const q = new URLSearchParams(Object.assign({ limit: '200' }, param));
  let alle = [], cursor = null;
  do {
    if (cursor) q.set('cursor', cursor);
    const r = await api.anfrage('GET', '/tasks?' + q.toString());
    const liste = Array.isArray(r) ? r : (r && r.results) || [];
    alle = alle.concat(liste);
    cursor = r && !Array.isArray(r) ? r.next_cursor : null;
  } while (cursor);
  return alle;
}

const anlegen = body => api.anfrage('POST', '/tasks', body);
const abschliessen = id => api.anfrage('POST', '/tasks/' + id + '/close');
const aendern = (id, body) => api.anfrage('POST', '/tasks/' + id, body);
const schnell = text => api.anfrage('POST', '/tasks/quick', { text });

module.exports = { api, aufgaben, anlegen, aendern, abschliessen, schnell };
