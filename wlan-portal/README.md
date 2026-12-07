# NLS WLAN – Anmeldeseite für das Büro-WLAN

Ins Büro-WLAN kommt nur, wer sich mit dem **NLS Konto** anmeldet. Die FRITZ!Box 7490 im Büro läuft dafür mit
**OpenWrt + openNDS**. openNDS sperrt jedes neue Gerät und schickt es auf diese Seite (`wlan.nextlvlstudios.de`).
Erst nach der Anmeldung gibt die Seite das Gerät frei.

```
Glasfaser-Modem ─ FRITZ!Box 7690 (Familie, unverändert)
                        │ LAN
                  FRITZ!Box 7490 (OpenWrt + openNDS) ─ WLAN „NLS Büro“
                        │  neues Gerät → wlan.nextlvlstudios.de/?fas=…
                        ▼
                  Login mit NLS Konto (login.nextlvlstudios.de, App „wlan“)
                        ▼
                  „Gerät freischalten“ → http://<gateway>/opennds_auth/?tok=sha256(hid+FAS_KEY)
                        ▼
                  openNDS gibt genau dieses Gerät frei → /online („Du bist online.“)
```

## Ablauf und Seiten

| Pfad | Zweck |
|---|---|
| `/?fas=…` | Einstieg von openNDS. Die Gerätedaten werden 15 Min. signiert im Cookie gemerkt, die URL wird aufgeräumt. |
| `/` | Ohne Anmeldung: „Ins WLAN nur mit NLS Konto.“ – mit Anmeldung: „Hallo …“ + „Gerät freischalten“ |
| `/auth/login`, `/auth/callback`, `/auth/logout` | Anmeldung mit dem NLS Konto (OAuth 2 + PKCE, gleiche Logik wie Radio/Intern) |
| `POST /verbinden` | Freischaltung: Weiterleitung an openNDS mit `tok`, Eintrag ins Protokoll |
| `/online` | Erfolgsseite mit Hausregeln und App-Kacheln |

**Wer ins WLAN darf**, entscheidet das Portal: Freigegeben ist, wer Zugriff auf die App `wlan` hat.
Ohne Zugriff erscheint „Noch nicht freigeschaltet“ mit „Zugang anfragen“.

**Protokoll:** Jede Freischaltung wird als JSON-Zeile geloggt (`event: wlan_freigabe`, Nutzer, Name, MAC, IP, Zeit) –
zu sehen unter Cloudflare → Workers → nls-wlan → Logs (Workers Logs aktivieren).

**Sicherheit:** Nur Gateways mit privater IP werden akzeptiert (keine offene Weiterleitung), der Freigabe-Token
entsteht nur mit dem geheimen `FAS_KEY`, und jede Freischaltung braucht eine gültige Anmeldung.

## Einrichtung

### 1. Portal: App „wlan“ anlegen (Worker `nls-login`)
Neuen Client in der App-Liste des Portals (apps.json) eintragen, analog zu `intern`:
- `client_id`: `wlan`
- Redirect-URI: `https://wlan.nextlvlstudios.de/auth/callback`
- Name „NLS WLAN“, Seite für „Zugang anfragen“: `/apps/wlan`
- Zugriff für das Team freigeben

### 2. Worker deployen
```bash
cd wlan-portal
npm install
npx wrangler secret put SESSION_SECRET   # z. B. openssl rand -base64 48
npx wrangler secret put FAS_KEY          # z. B. openssl rand -hex 32  → auch in openNDS eintragen
npx wrangler deploy                       # legt auch die Domain wlan.nextlvlstudios.de an
```

### 3. FRITZ!Box 7490: OpenWrt + openNDS
1. OpenWrt nach <https://openwrt.org/toh/avm/fritz.box.7490> installieren (auf die NAND-Variante achten,
   vorher das AVM-Wiederherstellungsprogramm für die 7490 herunterladen).
2. Netz: eine LAN-Buchse als **WAN** zur 7690, Büro-Netz z. B. `10.20.0.1/24`, WLAN „NLS Büro“ (am besten 5 GHz).
3. Familiennetz sperren: Firewall-Regel *Forward* von `lan` nach `wan` mit Ziel `192.168.178.0/24` → **reject**.
4. openNDS installieren: `apk add opennds` (OpenWrt 25.x) bzw. `opkg install opennds`.
5. `/etc/config/opennds` anpassen:

```
config opennds
	option enabled '1'
	option gatewayinterface 'br-lan'
	option gatewayname 'NLS Büro'
	option sessiontimeout '480'                 # Minuten = 8 Stunden (WLAN_GUELTIG anpassen)

	# Anmeldeseite (FAS)
	option fas_secure_enabled '1'
	option fasremotefqdn 'wlan.nextlvlstudios.de'
	option fasport '80'                         # die Seite leitet selbst auf https um
	option faspath '/'
	option faskey 'GLEICHER-WERT-WIE-FAS_KEY'

	# Vor der Anmeldung erreichbar
	list walledgarden_fqdn_list 'wlan.nextlvlstudios.de login.nextlvlstudios.de'
	list walledgarden_port_list '80 443'
```

6. `service opennds restart` und mit dem Handy testen.

> **Bitte prüfen:** Die Optionsnamen stammen aus der openNDS-Doku bzw. dem Beispiel `fas-hid.php` und sind
> noch nicht an einer echten 7490 getestet. Je nach openNDS-Version können sie leicht abweichen
> (Doku: <https://opennds.readthedocs.io/en/stable/fas.html>). Falls `fasremotefqdn` allein nicht reicht,
> zusätzlich `fasremoteip` setzen. Lädt die Login-Seite des Portals Bilder oder Schriften von anderen
> Adressen, diese ebenfalls in `walledgarden_fqdn_list` aufnehmen.

### Kabelgeräte (Drucker, fester PC)
Dauerhaft freigeben, ohne Anmeldung: in `/etc/config/opennds` `list trustedmac 'aa:bb:cc:dd:ee:ff'`.

## Lokal testen
```bash
npx wrangler dev
# Beispiel-Aufruf wie von openNDS:
open "http://localhost:8787/?fas=$(printf 'clientip=10.20.0.23, clientmac=aa:bb:cc:dd:ee:ff, hid=test, gatewayaddress=10.20.0.1:2050, authdir=opennds_auth, gatewayname=NLS' | base64)"
```
Für lokal `WLAN_ORIGIN = "http://localhost:8787"` in `.dev.vars` setzen.
