// Erzeugt das Bild für die FRITZ!-Vorschaltseite eines Kunden als JPG.
//   node tools/vorschaltbild.mjs <kunde> [logo] [basis-url]   (logo = quadratisch 600 × 600)
//   z. B. node tools/vorschaltbild.mjs beispiel-firma
//         node tools/vorschaltbild.mjs beispiel-firma http://localhost:8787   (mit „npx wrangler dev“)
// Benötigt Playwright: npm i -D playwright && npx playwright install chromium

import { chromium } from 'playwright';

const args = process.argv.slice(2);
const logo = args.includes('logo');
const [slug, base = 'https://gast.nextlvlstudios.de'] = args.filter((a) => a !== 'logo');
if (!slug) { console.error('Kunde fehlt: node tools/vorschaltbild.mjs <kunde>'); process.exit(1); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: logo ? { width: 600, height: 600 } : { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(`${base}/${slug}/${logo ? 'vorschaltlogo' : 'vorschaltbild'}`);
await page.evaluate(() => document.fonts.ready);
const file = `${logo ? 'vorschaltlogo' : 'vorschaltbild'}-${slug}.jpg`;
await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
await browser.close();
console.log(`Gespeichert: ${file}`);
