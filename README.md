# Madhouse Planner

Haushalts-App der Familie Kunz: Einkauf, Aufgaben, Putzplan, Wäsche, Müllabfuhr und Termine an einem Ort.
Die Daten liegen in Todoist (Projekte „Einkauf“ und „Haushalt“); Plaud-Diktate und der Alexa-Skill schreiben dort mit.

- **Android (Handy und Tablet-Hub):** `Madhouse.apk` unter Releases → „neueste“.
- **iPhone:** Web-App über GitHub Pages öffnen, in Safari „Teilen“ → „Zum Home-Bildschirm“.
- Beim ersten Start den eigenen Todoist-API-Token eintragen (Todoist → Einstellungen → Integrationen → Entwickler). Der Token bleibt auf dem Gerät.

Aufbau: `web/` (Oberfläche, eine HTML-Datei), `app/` (Android-Hülle mit Bildschirm-an und Spracheingabe), `.github/workflows/build.yml` (APK und Web-App).
