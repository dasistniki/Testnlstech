// Erzeugt das Bild für die FRITZ!-Vorschaltseite eines Kunden als JPG.
//   node tools/vorschaltbild.mjs <kunde> [basis-url]
//   z. B. node tools/vorschaltbild.mjs beispiel-firma
//         node tools/vorschaltbild.mjs beispiel-firma http://localhost:8787   (mit „npx wrangler dev“)
// Benötigt Playwright: npm i -D playwright && npx playwright install chromium

import { chromium } from 'playwright';

const [slug, base = 'https://gast.nextlvlstudios.de'] = process.argv.slice(2);
if (!slug) { console.error('Kunde fehlt: node tools/vorschaltbild.mjs <kunde>'); process.exit(1); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(`${base}/${slug}/vorschaltbild`);
await page.evaluate(() => document.fonts.ready);
const file = `vorschaltbild-${slug}.jpg`;
await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
await browser.close();
console.log(`Gespeichert: ${file}`);
