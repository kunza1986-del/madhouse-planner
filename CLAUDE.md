# Madhouse Planner – Hinweise für Claude

- Haushalts-App für Daniel (Android) und seine Frau (iPhone). Konzept: Claude-Doc „Madhouse Planner – Gesamtkonzept“.
- Daten nur in Todoist (API v1, direkt aus dem Browser, CORS erlaubt). Projekte per Namen: „Einkauf“ (Abschnitte Obst & Gemüse, Brot & Backwaren, Kühlung, Tiefkühl, Vorrat, Getränke, Drogerie, Baby, Sonstiges) und „Haushalt“ (Aufgaben, Putzplan, Wäsche, Müll). Labels: diktat (Plaud), alexa, termin, zu-klaeren, muell.
- Müll: Aufgabe am Vorabend 19 Uhr im Abschnitt Müll, Abholung = Fälligkeit + 1 Tag, Tonnen aus dem Titel (Bio, Papier, Gelb/Wertstoffe, Rest).
- Wäsche: Aufgabe mit Fälligkeit = Endzeit, Beschreibung „<Programm> · start:<ISO>“ für den Fortschritt.
- Spiel-/App-Code nur in `web/` ändern: `page.html` (CSS), `main.js` (Logik), `sortieren.js` (Abteilungen, gleich wie im Alexa-Skill). `python3 web/build.py` → `dist/` (GitHub Pages), `--android` → `app/src/main/assets/www/` (nicht eingecheckt).
- Zustand in localStorage `mh-*` (Token, cfg, tasks, queue, done, freq, order-<Markt>). Änderungen sofort lokal, dann über die Warteschlange `S.queue` gesendet (add, close, reopen, update, delete, move).
- Android-Brücke `window.MadhouseAndroid`: keepScreenOn(bool) (Hub, Einkaufsmodus), isTablet(), vibrate(ms), listen() → `window.onSpeech(text)`; Zurück-Taste über `window.onAndroidBack`.
- Tests: Playwright mit nachgebautem Todoist (Route auf api.todoist.com), Handy 390×844, iPhone SE dunkel, Tablet 1280×800 Hub und Nachtmodus.
- Build: GitHub Actions, Release `neueste` (Madhouse.apk), Pages aus `dist/`. Schlüssel `app/keystore/madhouse.jks` (Alias und Passwort madhouse), Paket `de.kunz.madhouse`.
- Commit-Nachrichten auf Deutsch.
