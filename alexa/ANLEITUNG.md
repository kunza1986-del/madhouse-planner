# Madhouse Planer für Alexa – Einrichtung

Der Skill schreibt direkt in eure Todoist-Projekte „Einkauf“ und „Haushalt“. Was ihr Alexa sagt, steht also sofort auch auf den Handys.
Einrichtung am Computer, Dauer etwa 15 Minuten, kostenlos.

## 1. Todoist-Token holen

Todoist öffnen → Einstellungen → Integrationen → Entwickler → API-Token kopieren.
Den Token niemandem schicken; er gibt vollen Zugriff auf dein Todoist.

## 2. Skill anlegen

1. https://developer.amazon.com/alexa/console/ask öffnen und mit **demselben Amazon-Konto** anmelden, mit dem eure Echos laufen.
2. „Skill erstellen“:
   - Name: **Madhouse Planer**
   - Sprache: **Deutsch (DE)**
   - Typ: **Benutzerdefiniert (Custom)**
   - Hosting: **Alexa-hosted (Node.js)**, Region **EU (Irland)**
   - Vorlage: **Von Grund auf neu (Start from Scratch)**
3. Warten, bis der Skill angelegt ist (etwa eine Minute).

## 3. Sprachmodell einspielen

1. Reiter **Build** → links **Interaction Model** → **JSON Editor**.
2. Die Datei `de-DE.json` aus diesem Paket in das Feld ziehen (oder den Inhalt hineinkopieren).
3. **Save** und danach **Build Skill** (oben). Der Build dauert ein bis zwei Minuten.

## 4. Code einspielen

1. Reiter **Code** → oben **Import Code** → `lambda-code.zip` aus diesem Paket wählen → alle Dateien übernehmen.
2. Links die Datei `config.js` öffnen und bei `TODOIST_TOKEN` den Token aus Schritt 1 zwischen die Anführungszeichen setzen.
3. **Save**, dann **Deploy**.

## 5. Einschalten und testen

1. Reiter **Test** → oben „Skill testing is enabled in“ auf **Development** stellen.
2. Im Testfeld eintippen: `öffne madhouse planer`.
3. Ab jetzt hören alle Echo-Geräte eures Amazon-Kontos darauf. Eine Veröffentlichung im Skill-Store ist nicht nötig.

## Was du sagen kannst

| Du sagst | Was passiert |
| --- | --- |
| „Alexa, öffne Madhouse Planer“ | Begrüßung, Hinweis auf die Tonne, wenn morgen Abfuhr ist; danach weiter im Gespräch |
| „Alexa, sag Madhouse Planer, setz Milch und Eier auf die Einkaufsliste“ | Artikel landen einzeln in der passenden Abteilung. Steht etwas schon drauf, erhöht sich die Menge |
| „Alexa, sag Madhouse Planer, notiere Kita-Tasche packen für Luis“ | Aufgabe mit Person (Papa, Mama, Luis, Malea) – in der App filterbar |
| „Alexa, sag Madhouse Planer, setz zwei Liter Milch auf die Einkaufsliste“ | Mit Menge: erscheint in der App als „Milch · 2 l“ |
| „Alexa, frag Madhouse Planer, was auf der Einkaufsliste steht“ | Liest die Liste in Laden-Reihenfolge vor |
| „Alexa, sag Madhouse Planer, Milch ist gekauft“ | Hakt den Artikel ab |
| „Alexa, frag Madhouse Planer, welche Tonne raus muss“ | Nächste Abfuhr mit Tonnen |
| „Alexa, frag Madhouse Planer, was am Donnerstag abgeholt wird“ | Abfuhr an einem bestimmten Tag |
| „Alexa, sag Madhouse Planer, die Tonnen sind draußen“ | Hakt die Müll-Erinnerung ab |
| „Alexa, sag Madhouse Planer, die Waschmaschine läuft zwei Stunden“ | Erinnerung „Wäsche aufhängen“ zur Endzeit auf den Handys |
| „Alexa, sag Madhouse Planer, neue Aufgabe Dachrinne prüfen bis Freitag“ | Aufgabe im Haushalt, Datum wird erkannt |
| „Alexa, frag Madhouse Planer, was heute ansteht“ | Aufgaben von heute, Tonne, Anzahl Einkaufsartikel |

Im Gespräch nach „öffne Madhouse Planer“ reicht der Satz ohne „sag Madhouse Planer“.

## Wenn etwas nicht klappt

- **„Der Todoist-Zugang ist noch nicht eingerichtet“:** Token in `config.js` fehlt oder ist falsch → eintragen, Save, Deploy.
- **Alexa versteht „Madhouse“ schlecht:** Im JSON Editor `invocationName` ändern, zum Beispiel auf `mein madhouse` oder `haushalts zentrale`, dann Save und Build.
- **Neue Müll-Termine:** Die Termine liegen als Aufgaben in Todoist (Haushalt → Müll). Der Skill liest sie von dort; am Skill muss nichts geändert werden.
