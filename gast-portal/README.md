# Gast-WLAN by NLS

Für Kunden (Haushalte, Unternehmen), bei denen NLS die FRITZ!Box einrichtet: Statt nur der schlichten
FRITZ!-Vorschaltseite bekommen Gäste ein gestaltetes Willkommen – mit Namen des Gastgebers, WLAN-Infos,
Hausregeln, Links und Kontakt. Funktioniert mit jeder FRITZ!Box mit normalem FRITZ!OS, ohne Umbau.

```
Gast verbindet sich mit dem Gast-WLAN
        ▼
FRITZ!-Vorschaltseite  ← unser Bild + kurzer Text, „Nutzungsbedingungen akzeptieren“
        ▼  (Weiterleitung nach Bestätigung)
https://gast.nextlvlstudios.de/<kunde>  ← „Du bist online.“ im NLS-Design
```

> Die Vorschaltseite selbst gehört zu FRITZ!OS und lässt sich nicht ersetzen – nur Text und Bild sind anpassbar.
> Darum machen wir sie mit dem Bild hübsch und leiten danach auf unsere Seite weiter.

## Neuen Kunden anlegen
1. In `src/kunden.mjs` einen Eintrag ergänzen (Felder sind dort erklärt). Für Privathaushalte einen nicht
   erratbaren Schlüssel nehmen, z. B. `mueller-7f3k`.
2. `npm run deploy`
3. Bild für die Vorschaltseite erzeugen: `npm run bild -- mueller-7f3k` → `vorschaltbild-mueller-7f3k.jpg`
   (1200 × 630, ca. 50 KB; einmalig `npx playwright install chromium`).
4. Seite prüfen: `https://gast.nextlvlstudios.de/mueller-7f3k`

## FRITZ!Box beim Kunden einrichten
Menünamen wie in der **FRITZ!Box 7530 AX** (aktuelles FRITZ!OS); bei anderen Modellen gleich oder sehr ähnlich.

**WLAN → Gastzugang**

1. **Gastzugang aktiv** einschalten und die Art wählen:
   - **privater WLAN-Gastzugang** – für **Haushalte** (Freunde, Familie): mit WLAN-Netzwerkschlüssel.
   - **öffentlicher WLAN-Hotspot** – für **Laden, Café, Praxis, Empfang**: ohne Schlüssel, offen für alle
     (kompatible Geräte verschlüsseln trotzdem per OWE). Hier ist die Vorschaltseite besonders wichtig.
2. **WLAN-Zugang für Gastzugang/Hotspot**
   - **Name des WLAN-Gastzugangs (SSID)** – bleibt, wie er ist. Steht er auch in `kunden.mjs` (`wlan`), exakt gleich schreiben;
     ohne `wlan` zeigt die Seite einfach „Mit dem Gast-WLAN verbunden“.
   - **Verschlüsselung:** WPA2 + WPA3 · **WLAN-Netzwerkschlüssel:** mind. 12 Zeichen (nur beim privaten Gastzugang)
3. **Weitere Einstellungen**
   - ☑ **Vorschaltseite anzeigen**
   - ☑ **Anmeldung am Gastzugang/Hotspot nur nach Zustimmung zu den Nutzungsbedingungen gestatten**
   - **Bild hinzufügen:** `vorschaltbild-<kunde>.jpg` (Querformat, `npm run bild -- <kunde>`) oder
     `vorschaltlogo-<kunde>.jpg` (quadratisch, `npm run bild -- <kunde> logo`) – je nachdem, was in der Box besser aussieht
   - **Text hinzufügen:** Begrüßung + Nutzungsbedingungen (Vorlage unten)
   - ☑ **Nach der Anmeldung am Gastzugang/Hotspot die WLAN-Gäste auf die folgende Webseite leiten** →
     **Webseite:** `https://gast.nextlvlstudios.de/<kunde>`
   - **automatisch deaktivieren nach** – für Haushalte meist aus; für Firmen/Hotspots nach Bedarf
     (dann in `kunden.mjs` als `infos` „Zugang gültig“ eintragen)
   - ☐ **WLAN-Geräte dürfen untereinander kommunizieren** – **aus** (Gäste sehen sich nicht gegenseitig)
   - **Internetanwendungen beschränken** (nur Surfen und Mailen) – für Hotspots empfohlen, für Haushalte meist aus
4. **Übernehmen**
5. Optional:
   - **Infoblatt drucken** (mit QR-Code) und für Gäste auslegen
   - **Internet → Filter → Kindersicherung → Zugangsprofil „Gast“:** Zeiten oder Seiten sperren
   - **Internet → Filter → Priorisierung:** Bandbreite für den Gastzugang begrenzen (z. B. bei schwachem Anschluss)
     – dann in `kunden.mjs` als `infos` „Geschwindigkeit“ eintragen
6. **Testen mit dem Handy:** Gast-WLAN wählen → Vorschaltseite mit Bild und Text → zustimmen →
   NLS-Seite „Du bist online.“ erscheint.

### Vorlage für „Text hinzufügen“
**Haushalt:**
> Willkommen! Schön, dass du da bist. Bitte nutze das WLAN nur für rechtmäßige Zwecke – kein Filesharing
> urheberrechtlich geschützter Inhalte. Der Gastzugang ist vom Heimnetz getrennt, wird ohne Gewähr bereitgestellt
> und kann jederzeit beendet werden.

**Unternehmen / Hotspot:**
> Willkommen bei <Firma>! Unser Gast-WLAN steht dir kostenlos und ohne Gewähr zur Verfügung. Bitte nutze es nur
> für rechtmäßige Zwecke, insbesondere kein Filesharing urheberrechtlich geschützter Inhalte. Das Gast-WLAN ist
> vom Firmennetz getrennt; der Zugang kann jederzeit beendet werden. Mit der Zustimmung akzeptierst du diese Bedingungen.

(Für Unternehmen ggf. vom Kunden oder dessen Rechtsberatung prüfen lassen.)

## Adressen
| Pfad | Inhalt |
|---|---|
| `/` | neutrale Seite „Du bist online.“ (auch für unbekannte Schlüssel) |
| `/<kunde>` | Willkommensseite des Kunden |
| `/<kunde>/vorschaltbild` | Vorlage für das Bild der FRITZ!-Vorschaltseite (1200 × 630) |
| `/<kunde>/vorschaltlogo` | quadratisches Logo für die Vorschaltseite (600 × 600) |

Alle Seiten haben `noindex`, die Kundenliste ist nicht öffentlich abrufbar.
