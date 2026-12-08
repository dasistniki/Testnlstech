# Prompt für die lokale Sitzung auf dem Mac – NLS-Portal (`nls-login`)

Diesen Text als erste Nachricht in Claude Code auf dem Mac einfügen, **im Ordner des NLS-Portals**
(Projekt „NLS Technology Portal“, Worker `nls-login`, login.nextlvlstudios.de).

---

Wir erweitern das NLS-Portal (Worker `nls-login`) um zwei Funktionen. Bitte zuerst den Code lesen, dann mit mir den
Plan abstimmen, dann umsetzen, lokal testen und erst nach meinem OK deployen. Keine Secrets ins Repo.

Kontext aus einer Cloud-Sitzung (dort lag nur das gebündelte `worker.js` vor, nicht dieser Quellcode – Zeilenangaben
beziehen sich auf das Bundle und dienen nur zur Orientierung):
- Datenbank: Postgres (`DATABASE_URL`), Helfer `query2`/`one2`, Schema per `CREATE TABLE IF NOT EXISTS …`.
- Bestehendes Muster für öffentliche Website-Daten: `GET /api/web/site` und Verwaltung unter `/api/admin/inhalte/website/…`
  (Verwaltung › Inhalte). Daran orientieren.
- Bestehende Unterschriften: Tabelle `unterschriften` (id, user_id, titel, datei, datei_name, mime, hash, chef_name, chef_sig,
  chef_am, ma_sig, ma_am, fertig_datei, fertig_hash, fertig_am, erstellt_von, created_at), Routen
  `GET/POST /api/admin/team/unterschriften` (Admin legt Dokument für **eine** Person an: userId, titel, datei als Base64,
  dateiName, optional eigene Unterschrift), `GET /api/team/unterschriften` (Mitarbeiter-Sicht), Funktionen
  `unterschriftJson(r, fuerAdmin)` und `abschliessen(id, ctx)` (versiegelt das PDF), Mitteilung „Bitte unterschreiben“
  mit Link `/arbeit#dokumente`. Die NLS-Konto-App (Bereich „Arbeit“) zeigt diese Dokumente ebenfalls an.

## Aufgabe 1: Dokumente an Personen senden – „Unterschrift nötig“ ja/nein

Ziel: In der Verwaltung ein Dokument an **eine oder mehrere Personen** schicken; **jede Person bekommt ihr eigenes Exemplar**
(eigene Zeile, eigener Status). Per **Haken „Unterschrift erforderlich“** (Standard: an) wird festgelegt, ob unterschrieben
werden muss. Ohne Haken ist es ein reines Info-Dokument zum Lesen/Herunterladen mit „Gelesen“-Bestätigung.

Umsetzung (Vorschlag – bitte am echten Code prüfen):
1. Schema: `ALTER TABLE unterschriften ADD COLUMN IF NOT EXISTS unterschrift_noetig boolean NOT NULL DEFAULT true;`
   und `ADD COLUMN IF NOT EXISTS gelesen_am double precision;` (bestehende Zeilen bleiben „Unterschrift nötig“).
2. `POST /api/admin/team/unterschriften`: zusätzlich `userIds: number[]` (mehrere Empfänger, `userId` bleibt kompatibel)
   und `unterschriftNoetig: boolean`. Datei **einmal** speichern, pro Person eine Zeile anlegen.
   Ohne Unterschrift: keine Chef-Unterschrift verlangen, Mitteilung „Neues Dokument: <Titel>“ statt „Bitte unterschreiben“.
3. Mitarbeiter-Seite / `GET /api/team/unterschriften`: Feld `unterschriftNoetig` und `gelesenAm` ausliefern.
   Neue Route z. B. `POST /api/team/unterschriften/:id/gelesen` setzt `gelesen_am`. Unterschreiben bei
   `unterschrift_noetig = false` ablehnen. `abschliessen` nur für Dokumente mit Unterschrift.
4. Verwaltung (UI): Empfänger-Auswahl mit Mehrfachauswahl/Suche, Haken „Unterschrift erforderlich“, Liste mit Status
   „Offen“ / „Unterschrieben“ bzw. „Zur Kenntnis“ / „Gelesen“ je Person.
5. Mitarbeiter (Web `/arbeit#dokumente` und **NLS-Konto-App**): Info-Dokumente ohne Unterschriftsfeld, Knopf „Gelesen“.
   Die App muss mit dem neuen Feld umgehen – fehlt es (alte App), weiter wie bisher behandeln.
6. Protokoll (`logEvent2`) und Mitteilungen wie bei den bestehenden Unterschriften.

## Aufgabe 2: Gast-WLAN-Seiten im Portal anlegen

Ziel: Willkommensseiten für Kunden-FRITZ!Boxen (`https://gast.nextlvlstudios.de/<schlüssel>`) in der Verwaltung anlegen,
bearbeiten und löschen – statt im Code. Der Worker `nls-gast` (Repo `dasistniki/testnlstech`, Ordner `gast-portal/`)
**ist schon fertig** und lädt Kunden über ein Service-Binding `PORTAL` → `nls-login`:

- **Öffentlich:** `GET /api/web/gast/<schlüssel>` → `200` mit JSON oder `404`. Kein Login, keine personenbezogenen
  Daten außer dem, was auf der Seite steht. Antwort-Felder (alle bis auf `name` optional):
  ```json
  {
    "typ": "privat" | "unternehmen",
    "name": "Jürgen Heidekrüger",
    "ort": "Steinloge",
    "wlan": "Name des Gast-WLANs",
    "gruss": "Begrüßungstext",
    "akzent": "#0A5CFF",
    "kuerzel": "JH",
    "lat": 52.8, "lon": 8.4,
    "infos": [{ "label": "Zugang gültig", "wert": "heute bis 20 Uhr" }],
    "links": [{ "titel": "Website", "url": "https://…", "icon": "🌐" }],
    "kontakt": { "titel": "Fragen?", "text": "…" }
  }
  ```
  `nls-gast` prüft alles noch einmal (nur https-Links, Längen, Hex-Farbe) und merkt sich Antworten 60 Sekunden.
- **Verwaltung:** Tabelle z. B. `gast_seiten (schluessel text PRIMARY KEY, daten jsonb NOT NULL, aktiv boolean DEFAULT true,
  erstellt_von integer, created_at, updated_at)`. Routen unter `/api/admin/inhalte/gast` (Liste, anlegen, ändern, löschen),
  nur für Admins, mit `logEvent2`.
- **Schlüssel** beim Anlegen automatisch erzeugen: `<name>-<ort>-<4 Zufallszeichen>` in Kleinbuchstaben, nur `a-z0-9-`,
  3–60 Zeichen (z. B. `mueller-vechta-7f3k`) – nicht erratbar.
- **UI** unter Verwaltung › Inhalte › „Gast-WLAN“: Formular mit den Feldern oben, Vorschau-Link auf
  `https://gast.nextlvlstudios.de/<schlüssel>`, Links zum Herunterladen der Vorschaltseiten-Bilder:
  `https://gast.nextlvlstudios.de/<schlüssel>/vorschaltbild` (1200 × 630) und `/vorschaltlogo` (600 × 600)
  – das sind HTML-Vorlagen; als Bild speichern über `gast-portal/tools/vorschaltbild.mjs` oder später ein
  Screenshot-Endpunkt. Dazu die Kurzanleitung für die FRITZ!Box anzeigen (siehe `gast-portal/README.md`, Abschnitt
  „FRITZ!Box beim Kunden einrichten“): Weiterleitungs-Adresse zum Kopieren.
- Feste Kunden in `gast-portal/src/kunden.mjs` haben Vorrang (z. B. `heidekrueger-steinloge-zubq`); bei Bedarf ins
  Portal übernehmen und dort aus `kunden.mjs` löschen.

## Test
- Aufgabe 1: Dokument mit und ohne Unterschrift an zwei Personen senden, beide Sichten (Web + App) prüfen.
- Aufgabe 2: Seite im Portal anlegen → `curl https://login.nextlvlstudios.de/api/web/gast/<schlüssel>` → 200 JSON;
  `https://gast.nextlvlstudios.de/<schlüssel>` zeigt die Seite (nach max. 60 s).
