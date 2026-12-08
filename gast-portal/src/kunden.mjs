// Kunden für „Gast-WLAN by NLS“ – eine Seite pro FRITZ!Box-Installation.
//
// Adresse: https://gast.nextlvlstudios.de/<schlüssel>
// Diese Adresse in der FRITZ!Box als Weiterleitung nach der Vorschaltseite eintragen (siehe README).
//
// Für Privathaushalte einen nicht erratbaren Schlüssel nehmen (z. B. „mueller-7f3k“), damit niemand
// durch Ausprobieren auf fremde Seiten kommt. Unbekannte Schlüssel zeigen die neutrale Seite.
//
// Felder:
//   typ        'privat' | 'unternehmen'   – bestimmt Standardtexte und Hausregeln
//   name       Wer lädt ein? („Familie Müller“, „Muster GmbH“)
//   wlan       optional: Name des Gast-WLANs (SSID) – weglassen, wenn der Name in der Box bleiben soll
//   gruss      optional: eigener Begrüßungstext
//   hinweise   optional: eigene Hausregeln [{ icon, titel, text }] – sonst Standard je Typ
//   infos      optional: Zeilen in der Karte „Gut zu wissen“ [{ label, wert }]
//   kontakt    optional: { titel, text }
//   links      optional: Kacheln [{ titel, url, icon }]
//   akzent     optional: Akzentfarbe (Hex), z. B. Firmenfarbe – Standard ist das NLS-Schwarz/Creme
//   kuerzel    optional: 1–3 Zeichen im Logo-Kreis (sonst aus dem Namen)
//   ort        optional: Ort, erscheint unter dem Namen

export const KUNDEN = {
  'heidekrueger-steinloge-zubq': {
    typ: 'privat',
    name: 'Jürgen Heidekrüger',
    ort: 'Steinloge',
    gruss: 'Schön, dass du da bist! Das WLAN gehört dir – fühl dich wie zu Hause.',
  },

  // Beispiele zum Vorzeigen – vor dem Livegang durch echte Kunden ersetzen oder stehen lassen
  'beispiel-familie': {
    typ: 'privat',
    name: 'Familie Muster',
    wlan: 'Muster Gäste',
    gruss: 'Schön, dass du da bist! Das WLAN gehört dir – fühl dich wie zu Hause.',
    infos: [
      { label: 'Zugang gültig', wert: 'solange du hier bist' },
    ],
  },
  'beispiel-firma': {
    typ: 'unternehmen',
    name: 'Muster GmbH',
    wlan: 'Muster Guest',
    akzent: '#0A5CFF',
    kuerzel: 'M',
    infos: [
      { label: 'Zugang gültig', wert: 'heute bis 20:00 Uhr' },
      { label: 'Geschwindigkeit', wert: 'bis 100 Mbit/s' },
    ],
    kontakt: { titel: 'Fragen?', text: 'Unser Empfang hilft dir gern weiter – oder schreib an it@muster.de.' },
    links: [
      { titel: 'Website', url: 'https://example.com', icon: '🌐' },
      { titel: 'Speisekarte', url: 'https://example.com/kantine', icon: '🍽️' },
      { titel: 'Anfahrt', url: 'https://maps.apple.com/?q=Muster+GmbH', icon: '📍' },
    ],
  },
};
