# Madhouse Planner – Hinweise für Claude

- Haushalts-App für Daniel (Android) und seine Frau (iPhone). Konzept: Claude-Doc „Madhouse Planner – Gesamtkonzept“.
- Daten nur in Todoist (API v1, direkt aus dem Browser, CORS erlaubt). Projekte per Namen: „Einkauf“ (Abschnitte Obst & Gemüse, Brot & Backwaren, Kühlung, Tiefkühl, Vorrat, Getränke, Drogerie, Baby, Sonstiges) und „Haushalt“ (Aufgaben, Putzplan, Wäsche, Müll). Labels: diktat (Plaud), alexa, termin, zu-klaeren, muell.
- Müll: Aufgabe am Vorabend 19 Uhr im Abschnitt Müll, Abholung = Fälligkeit + 1 Tag, Tonnen aus dem Titel (Bio, Papier, Gelb/Wertstoffe, Rest).
- Mengen stehen lesbar im Titel („2 l Milch“, „500 g Hack“, „3 Bananen“), Auswertung über `SORT.menge`/`mengeTitel` in `sortieren.js` (alte Form „Milch · 2x“ wird erkannt). Gleiche Artikel werden zusammengezählt (gleiche Einheit) – auch im Alexa-Skill.
- Reihenfolge: Artikel per Griff ziehen → `child_order` über `/sync` (`item_reorder`, Warteschlangen-Op `reorder`), Abteilungswechsel per `move`; Abteilungen je Markt lokal in `order-<Markt>` (`order-manual-<Markt>` stoppt das Lernen beim Einkaufen).
- Look „Executive“ in Blautönen: Navy #0F2747, Blau #1D4F91, Flächen #F2F5F9/#EBF0F6, Schrift nur Inter; Tonnenfarben bleiben echt.
- Personen über Labels `papa`, `mama`, `luis`, `malea` (`PEOPLE`, `personOf`, Filter `S.person`); Eingabe „für Mama: …“ oder „Papa: …“ (`takePerson`), auch Alexa und Plaud.
- Tablet-Hub (`renderHub`, Raster 4 Spalten): Heute nach Personen (fällig + ohne Datum + heute erledigt über `/tasks/completed/by_completion_date`, darunter Demnächst), Uhr+Wetter (Open-Meteo, Ort in `wxloc`), Timer, Müll, Kalender (zwei Spalten breit), SCA-Flotte; keine Einkaufsliste, keine Wäsche, kein Home Assistant. Abgehakte Aufgaben verschwinden sofort (nur der Fortschrittsring zählt sie). Spracheingabe im Hub speichert sofort („Timer 10 Minuten Pizza“ startet einen Timer).
- Timer: `TIMERS` in `mh-timers`, Alarm mit Web Audio (`chime`) und Vollbild `#alarm`.
- Kalender: geheime iCal-Adressen in `mh-cals` (nur lokal), `parseICS` mit RRULE (DAILY/WEEKLY+BYDAY/MONTHLY/YEARLY, EXDATE, RECURRENCE-ID), Cache `mh-calcache`.
- SCA-Flotte: 6 XLS (`FLEET`), adsb.lol `/v2/type/C56X`, gefiltert nach Kennzeichen; letzte Position in `mh-fleet`; Abflugort aus `globe.adsb.lol/data/traces`, Ziel aus `/api/0/routeset` oder Sinkflug (`enrichFlights`), Fortschritt und ETA in `fleetState`. Anfragen über `http()` (Android-Brücke `request`, erlaubt *.adsb.lol, calendar.google.com und freigegebene Hosts), sonst `fetch`. Karte aus `web/karte.js` (Natural Earth, Web-Mercator 0,1°). Tägliche Wiederholungen („jeden Tag“) gelten bis Mitternacht als erledigt (`dailyDone`).
- Wäsche: Aufgabe mit Fälligkeit = Endzeit, Beschreibung „<Programm> · start:<ISO>“ für den Fortschritt.
- Spiel-/App-Code nur in `web/` ändern: `page.html` (CSS), `main.js` (Logik), `sortieren.js` (Abteilungen, gleich wie im Alexa-Skill). `python3 web/build.py` → `dist/` (GitHub Pages), `--android` → `app/src/main/assets/www/` (nicht eingecheckt).
- Zustand in localStorage `mh-*` (Token, cfg, tasks, queue, done, freq, order-<Markt>). Änderungen sofort lokal, dann über die Warteschlange `S.queue` gesendet (add, close, reopen, update, delete, move).
- Android-Brücke `window.MadhouseAndroid`: keepScreenOn(bool) (Hub, Einkaufsmodus, Vollbild auf Tablets mit eigener Tastatur-Lücke), isTablet(), vibrate(ms), listen() → `window.onSpeech(text)` bzw. `onSpeechFail`, httpGet(id, url) und request(id, method, url, headersJson, body, b64) → `window.__httpCb`, allowHost(host); Zurück-Taste über `window.onAndroidBack`.
- Tests: Playwright mit nachgebautem Todoist (Route auf api.todoist.com), Handy 390×844, iPhone SE dunkel, Tablet 1280×800 Hub und Nachtmodus.
- Build: GitHub Actions, Release `neueste` (Madhouse.apk), Pages aus `dist/`. Schlüssel `app/keystore/madhouse.jks` (Alias und Passwort madhouse), Paket `de.kunz.madhouse`.
- Commit-Nachrichten auf Deutsch.
