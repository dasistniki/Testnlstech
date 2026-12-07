# Prompt für die lokale Sitzung auf dem Mac

Diesen Text als erste Nachricht in Claude Code auf dem Mac einfügen (im Ordner des Repos `dasistniki/testnlstech`,
Branch `claude/exciting-carson-9xw7f1`):

---

Wir machen das Büro-WLAN von Next Level Studios fertig. Lies zuerst `wlan-portal/README.md` und `wlan-portal/src/worker.mjs` in diesem Repo (Branch `claude/exciting-carson-9xw7f1`, ggf. `git fetch && git checkout claude/exciting-carson-9xw7f1`).

**Ziel:** Ins Büro-WLAN „NLS Büro“ kommt man nur nach Anmeldung mit dem NLS Konto. Zusätzlich gibt es ein verstecktes WLAN „NLS Intern“ mit Passwort für eigene Geräte (ohne Anmeldeseite).

**Netz:**
```
Glasfaser-Modem ─ FRITZ!Box 7690 (Familiennetz 192.168.178.x, FRITZ!OS, NICHT anfassen)
                        │ LAN-Kabel
                  FRITZ!Box 7490 (Büro) → bekommt OpenWrt + openNDS
                        ├─ WLAN „NLS Büro“   (br-lan, 10.20.0.0/24, gesperrt durch openNDS bis Login)
                        └─ WLAN „NLS Intern“ (versteckt, br-intern, 10.20.1.0/24, WPA3/WPA2, ohne openNDS)
```
Beide Büro-Netze dürfen ins Internet, aber nicht ins Familiennetz 192.168.178.0/24.

**Schon erledigt (in der Cloud-Sitzung):**
- Cloudflare Worker `nls-wlan` ist deployt und unter `https://wlan.nextlvlstudios.de` erreichbar (Custom Domain).
  Bindings: Service `PORTAL` → `nls-login`, Vars `WLAN_ORIGIN`, `WLAN_NAME` („NLS Büro“), `WLAN_GUELTIG` („8 Stunden“),
  Secret `SESSION_SECRET` ist gesetzt (zufällig, nicht neu setzen). Logs (Observability) sind an.
- Der Worker ist der FAS für openNDS (`fas_secure_enabled 1`): `/?fas=<base64>` → Login mit NLS Konto (OAuth 2 + PKCE
  über login.nextlvlstudios.de, Client `wlan`, gleiche Logik wie radio/intern in `nls-unterseiten`) → `POST /verbinden`
  → Weiterleitung an `http://<gatewayaddress>/<authdir>/?tok=sha256hex(hid + FAS_KEY)&redir=https://wlan.nextlvlstudios.de/online`.
  Außerhalb des WLANs zeigt die Seite „Diese Seite gibt es nur im Büro.“; ohne `FAS_KEY` zeigt Freischalten „Gleich geht’s los“.
- Lokal mit simuliertem openNDS und Portal getestet; **noch nicht mit echtem Router getestet.**

**Offen – bitte Schritt für Schritt mit mir machen:**
1. **Portal (`nls-login`):** App/Client `wlan` anlegen (analog zu `intern`), Redirect-URI `https://wlan.nextlvlstudios.de/auth/callback`,
   Name „NLS WLAN“, Zugang-anfragen-Seite `/apps/wlan`, Team freigeben. Zuerst im Code von `nls-login` nachsehen, wo die Apps
   definiert sind (apps.json), dann ändern und deployen – vorher Änderung mit mir abstimmen.
2. **FAS_KEY:** `openssl rand -hex 32`, dann `cd wlan-portal && npx wrangler secret put FAS_KEY`. Denselben Wert als `faskey` in openNDS.
3. **FRITZ!Box 7490 → OpenWrt:** Anleitung https://openwrt.org/toh/avm/fritz.box.7490. Vorher: NAND-Variante der 7490 feststellen
   (es gibt verschiedene Images, z. B. „micron“), AVM-Wiederherstellungsprogramm für die 7490 herunterladen, Mac per LAN-Kabel anschließen.
   WLAN auf der 7490 ist unter OpenWrt nur experimentell (2,4 GHz hat Kalibrierungsprobleme) → 5 GHz bevorzugen.
   Plan B, falls WLAN instabil: Access Point/Repeater als Bridge an die 7490 hängen.
4. **Netz + Firewall:** eine LAN-Buchse als WAN zur 7690, `lan` = 10.20.0.1/24, Regel: Forward lan→wan mit Ziel 192.168.178.0/24 = REJECT.
5. **openNDS:** installieren und `/etc/config/opennds` nach README (Abschnitt 3) – `gatewayinterface br-lan`, `fas_secure_enabled 1`,
   `fasremotefqdn wlan.nextlvlstudios.de`, `fasport 80`, `faspath /`, `faskey`, `sessiontimeout 480`, Walled Garden
   `wlan.nextlvlstudios.de login.nextlvlstudios.de` auf Ports 80/443. Die Optionsnamen sind aus dem openNDS-Beispiel `fas-hid.php`
   abgeleitet → mit der Doku der installierten openNDS-Version abgleichen (https://opennds.readthedocs.io/en/stable/fas.html).
   Drucker/feste Geräte per `trustedmac` freigeben.
6. **Verstecktes WLAN „NLS Intern“:** nach README Abschnitt 4 (eigenes Netz br-intern 10.20.1.1/24, `option hidden '1'`,
   `sae-mixed`, eigene Firewall-Zone ohne Zugriff auf 192.168.178.0/24, nicht in openNDS). Passwort mit mir festlegen;
   für Team-iPads als Profil über Relution verteilen.
7. **Test mit dem iPhone:** „NLS Büro“ verbinden → Anmeldeseite erscheint → Login → „Gerät freischalten“ → „Du bist online.“;
   Familiennetz (z. B. 192.168.178.1) darf nicht erreichbar sein. „NLS Intern“ manuell verbinden. Freischaltungen in
   Cloudflare → Workers → nls-wlan → Logs prüfen (`event: wlan_freigabe`). Wenn `WLAN_GUELTIG` nicht zu `sessiontimeout` passt, anpassen.

**Wichtig:**
- Die FRITZ!Box 7690 und das Familiennetz bleiben unverändert.
- Nichts ins Repo committen, was Passwörter oder Keys enthält (FAS_KEY, WLAN-Passwort, Secrets).
- Hinweis zu einem anderen Worker: `nls-website` (nextlvlstudios.de) wurde in der Cloud-Sitzung per API geändert (Route `/intern/wrapped`,
  seit 07.12.2026 18:04 abgeschaltet). Ein `wrangler deploy` aus dem lokalen Website-Projekt entfernt diese Route wieder – das ist in Ordnung.
