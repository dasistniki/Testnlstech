# Übergabe an die lokale Sitzung auf dem Mac (Stand 08.12.2026)

Diesen Text als erste Nachricht in Claude Code auf dem Mac einfügen – am besten im **Portal-Ordner** (iCloud, „NLS Technology
Portal“, Worker `nls-login`). Die Dateien zu WLAN und Gast-WLAN liegen im GitHub-Repo `dasistniki/testnlstech`,
Branch `claude/exciting-carson-9xw7f1` (Ordner `wlan-portal/` und `gast-portal/`).

---

Hallo! In einer Cloud-Sitzung wurde einiges für Next Level Studios gebaut und deployt. Hier der Stand und was noch offen ist.
Bitte erst lesen, dann mit mir Schritt für Schritt die offenen Punkte angehen. Nichts deployen ohne mein OK, keine Secrets ins Repo.

## 1. NLS-Portal (`login.nextlvlstudios.de`, Worker `nls-login`) – WICHTIG ZUERST

**Live ist Version `8b266edd-da1e-47d2-815c-2f04586c340e`** (vorher: `bed0c3fd-791e-4e77-b4e4-949da3d7bb3a` vom 07.12., Rückfallpunkt).

Neu im Portal (Code in `portal-aenderungen.zip`, 21 Dateien – liegt bei mir, bitte in den Portal-Ordner kopieren, falls noch nicht geschehen):
- **Verwaltung › Team › Dokumente:** an das ganze Team **oder an bestimmte Personen**; Haken „Unterschrift erforderlich“
  (ohne Haken: nur „gelesen“ bestätigen). Technik: bestehende Spalte `dokumente.fuer` = `'alle'` oder JSON-Liste von Nutzer-IDs.
  Gefiltert in `lib/personal.js` (Liste, Anhang, Bestätigen, Verwaltung) und `lib/arbeit.js` („Mein Tag“).
- **Verwaltung › Inhalte › Gast-WLAN:** Willkommensseiten für Kunden-FRITZ!Boxen anlegen/bearbeiten/aus-/einschalten/löschen.
  Neu: `lib/gast.js`, Tabelle `gast_seiten` (in `lib/db.js`), `public/assets/gast-admin.js`.
  Öffentlich: `GET /api/web/gast/<schlüssel>` (nur aktive Seiten), Verwaltung: `/api/admin/inhalte/gast`.
- **Verwaltung › Mail & Push:** **Ankündigung** und **App-Push** an alle oder an **bestimmte Personen**.
  Ankündigung: `lib/geraete.js` (`ankuendigungFuer(user)`, Firmen-PCs nur, wenn ein Empfänger dort angemeldet ist;
  „Auch auf der Website“ nur bei „an alle“). Push: `userIds` in `POST /api/admin/push`, Personenliste `GET /api/admin/push/personen`.
- Außerdem enthalten: der Stand vom 07.12. abends, der im Upload fehlte (App **„NLS WLAN“** in `apps.json`,
  **Radio-Hörliste** `/api/app/radio/hoerliste`, `public/assets/icons/wlan.png`).

**Übergangs-Hülle:** Aus der Cloud ließen sich keine Seitendateien (Assets) hochladen. Live läuft deshalb `cloudflare/bruecke.mjs`
(NICHT im ZIP, nicht im Quellcode), die `/verwaltung`, `/assets/app.js`, `/assets/personal.js`, `/assets/style.css` und
`/assets/gast-admin.js` direkt ausliefert. Ein normales `npm run deploy` **mit den Dateien aus dem ZIP** ersetzt sie.
**Ohne** die ZIP-Dateien würde ein Deploy alle neuen Funktionen (und „NLS WLAN“/Hörliste) wieder entfernen.

Tests (lokal, frische Datenbank; auch mit `DB_ENGINE=sqlite` wie D1):
`node tests/dokumente-gast.test.mjs` (40 Prüfungen) · `node tests/ankuendigung-push.test.mjs` (24 Prüfungen) ·
`npm test` = 288 bestanden + **2 Fehler, die schon vorher da waren** („Gelöscht → App erfährt account_deleted“,
„2FA: Hinweis ohne Frist“, danach bricht der Lauf in `kontoToken` mit „Invalid URL“ ab).

Achtung: **`tools/build-pages.py` ist älter als `public/`** – nicht ausführen (würde ~640 Zeilen in `verwaltung.html` überschreiben).

## 2. Büro-WLAN mit Pflicht-Anmeldung (`wlan.nextlvlstudios.de`, Worker `nls-wlan`)

```
Glasfaser-Modem ─ FRITZ!Box 7690 (Familiennetz 192.168.178.x, bleibt unverändert)
                        │ LAN
                  FRITZ!Box 7490 → OpenWrt + openNDS
                        ├─ WLAN „NLS Büro“   – Internet erst nach Login mit NLS Konto
                        └─ WLAN „NLS Intern“ – versteckt, mit Passwort, ohne Anmeldeseite
```
- Worker `nls-wlan` ist live. Secrets gesetzt: `SESSION_SECRET`, `FAS_KEY`, `PREVIEW_PATH` (privater Vorschau-Link).
  Außerhalb des WLANs zeigt die Seite „Diese Seite gibt es nur im Büro.“
- Code + Anleitung: Repo `dasistniki/testnlstech`, Ordner `wlan-portal/` (README Abschnitte 3 und 4, `MAC-SITZUNG.md`).
- Freigabe wer ins WLAN darf: Portal-App **„NLS WLAN“** (live).

## 3. Gast-WLAN by NLS (`gast.nextlvlstudios.de`, Worker `nls-gast`)

- Live: ruhiger Ladebildschirm, „Willkommen.“, Hinweis „Partner von NLS, NLS-Anmeldung hier nicht nötig/gültig“,
  Live-Uhr + Wetter (Open-Meteo, vom Worker geholt), 3 Tagesschau-Meldungen einzeilig, „Lossurfen“ mit bebilderter Anleitung
  zum Schließen des Anmeldefensters (iPhone/Android/Computer). Keine Weiterleitung zu Dritten.
- Kunden: aus dem Portal (Verwaltung › Inhalte › Gast-WLAN) **oder** fest in `gast-portal/src/kunden.mjs`
  (Vorrang). Fest eingetragen: **Jürgen Heidekrüger, Steinloge** → `https://gast.nextlvlstudios.de/heidekrueger-steinloge-zubq`.
- Vorschaltseiten-Bilder: `/<schlüssel>/vorschaltbild` (1200×630) und `/<schlüssel>/vorschaltlogo` (600×600);
  als JPG: `node gast-portal/tools/vorschaltbild.mjs <schlüssel> [logo]`.
- Anleitung FRITZ!Box (Menünamen wie FRITZ!Box 7530 AX): `gast-portal/README.md`.

## 4. Sonstiges
- `nextlvlstudios.de` (Worker `nls-website`): Route `/intern/wrapped` ist seit 07.12. 18:04 abgeschaltet. Ein Deploy aus dem
  lokalen Website-Projekt entfernt sie ganz – das ist in Ordnung.
- Cloudflare fügt auf allen Seiten das Analyse-Skript `static.cloudflareinsights.com` ein (Einstellung „Web Analytics“).

## Offene Punkte – bitte mit mir durchgehen
1. ZIP-Dateien im Portal-Ordner? Dann `npm test`, Tests oben laufen lassen, danach `npm run deploy` (ersetzt die Übergangs-Hülle)
   und live prüfen: Login, Verwaltung, die vier neuen Funktionen.
2. In der Verwaltung den Zugriff auf „NLS WLAN“ fürs Team freigeben.
3. FRITZ!Box 7490: OpenWrt (NAND-Variante prüfen, AVM-Wiederherstellungsprogramm bereitlegen), Netz/Firewall, openNDS
   (`faskey` = Wert von `FAS_KEY`), verstecktes WLAN „NLS Intern“, Test mit dem iPhone. Danach `PREVIEW_PATH` löschen.
4. FRITZ!Box bei Jürgen: Vorschaltseite an, Logo/Bild + Text, Weiterleitung auf seine Adresse, testen.
5. Optional: die zwei alten Portal-Tests reparieren; Cloudflare Web Analytics für `gast.` ausschalten;
   `tools/build-pages.py` an den heutigen Stand von `public/` anpassen.
