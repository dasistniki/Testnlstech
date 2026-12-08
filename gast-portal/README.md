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
Unter **WLAN → Gastzugang** (Menünamen je nach FRITZ!OS-Version leicht anders):
1. **Gastzugang aktivieren**, Name des Gast-WLANs = Feld `wlan` in `kunden.mjs`, WPA2/WPA3 mit Passwort.
2. **„Gastgeräte dürfen untereinander kommunizieren“** aus, **„Nur Surfen und Mailen erlauben“** nach Wunsch.
3. **Vorschaltseite anzeigen** einschalten:
   - **Bild:** das erzeugte `vorschaltbild-<kunde>.jpg` hochladen
   - **Text:** z. B. „Willkommen! Bitte bestätige die Nutzungsbedingungen, dann bist du sofort online.“
   - **Nutzungsbedingungen** müssen akzeptiert werden (Text des Kunden oder unsere Vorlage unten)
   - **Nach Bestätigung weiterleiten auf:** `https://gast.nextlvlstudios.de/<kunde>`
4. Optional: **Zeitbegrenzung** des Gastzugangs setzen und im Kunden-Eintrag als `infos` anzeigen
   („Zugang gültig: heute bis 20:00 Uhr“).
5. **QR-Code** für den Gastzugang aus der FRITZ!Box drucken (Infoblatt) – Gäste scannen, verbinden, landen
   auf der Vorschaltseite.
6. Testen mit dem iPhone: verbinden → Vorschaltseite mit Bild → bestätigen → NLS-Willkommensseite.

### Vorlage Nutzungsbedingungen (kurz)
> Der Gastzugang wird kostenlos und ohne Gewähr bereitgestellt. Bitte nutze ihn nur für rechtmäßige Zwecke –
> insbesondere kein Filesharing urheberrechtlich geschützter Inhalte. Der Zugang ist vom übrigen Netzwerk getrennt
> und kann jederzeit beendet werden.

(Für Unternehmen ggf. vom Kunden oder dessen Rechtsberatung prüfen lassen.)

## Adressen
| Pfad | Inhalt |
|---|---|
| `/` | neutrale Seite „Du bist online.“ (auch für unbekannte Schlüssel) |
| `/<kunde>` | Willkommensseite des Kunden |
| `/<kunde>/vorschaltbild` | Vorlage für das Bild der FRITZ!-Vorschaltseite (1200 × 630) |

Alle Seiten haben `noindex`, die Kundenliste ist nicht öffentlich abrufbar.
