// Gast-WLAN by NLS – Willkommensseite nach der FRITZ!Box-Vorschaltseite (gast.nextlvlstudios.de)
//
// Die FRITZ!Box zeigt Gästen zuerst ihre eigene Vorschaltseite (Text + Bild, Nutzungsbedingungen bestätigen).
// Danach leitet sie auf diese Seite weiter: https://gast.nextlvlstudios.de/<kunde>
//
//   /                         neutrale Seite „Du bist online.“
//   /<kunde>                  Willkommensseite des Kunden (Daten in kunden.mjs)
//   /<kunde>/vorschaltbild    Bild für die FRITZ!-Vorschaltseite (1200 × 630, per tools/vorschaltbild.mjs)
//   /<kunde>/vorschaltlogo    quadratisches Logo für die Vorschaltseite (600 × 600, per tools/vorschaltbild.mjs <kunde> logo)

import { KUNDEN } from './kunden.mjs';
import { NULL_FONT } from './font.mjs';
import logo from './assets/logo-180.png';

const FONT = Uint8Array.from(atob(NULL_FONT), (c) => c.charCodeAt(0));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SECURITY = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex, nofollow' };
const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '#');
const safeColor = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : null);

const REGELN = {
  privat: [
    { icon: '🏠', titel: 'Fühl dich wie zu Hause.', text: 'Surfen, streamen, Nachrichten – alles kein Problem.' },
    { icon: '🔒', titel: 'Getrennt vom Heimnetz.', text: 'Du siehst keine anderen Geräte im Haus – und sie dich nicht.' },
    { icon: '⚖️', titel: 'Nichts Illegales.', text: 'Bitte kein Filesharing und keine verbotenen Inhalte – der Anschluss gehört deinen Gastgebern.' },
  ],
  unternehmen: [
    { icon: '⚖️', titel: 'Nichts Illegales.', text: 'Kein Filesharing, keine verbotenen Inhalte.' },
    { icon: '🔒', titel: 'Getrennt vom Firmennetz.', text: 'Das Gast-WLAN hat keinen Zugriff auf interne Geräte und Daten.' },
    { icon: '🌱', titel: 'Fair teilen.', text: 'Große Downloads und System-Updates bitte nicht hier.' },
  ],
};

const CSS = (accent) => `@font-face{font-family:"Null";src:url(/assets/null.otf) format("opentype");font-display:swap;unicode-range:U+0020,U+0030-0039,U+0041-005A,U+0061-007A,U+00C0-00FF}
:root{--brand:#171616;--on-brand:#FEF8F8;--bg:#FEF8F8;--bg2:#F6EFED;--text:#171616;--muted:rgba(23,22,22,.72);--faint:rgba(23,22,22,.45);--glass:rgba(254,248,248,.6);--glass-strong:rgba(254,248,248,.8);--border:rgba(254,248,248,.85);--rim:rgba(255,255,255,.95);--rim-soft:rgba(255,255,255,.25);--shadow:0 20px 60px rgba(23,22,22,.13);--line:rgba(23,22,22,.08);--ok:#30D158;--accent:${accent || 'var(--brand)'};--on-accent:${accent ? '#fff' : 'var(--on-brand)'};color-scheme:light}
@media (prefers-color-scheme:dark){:root{--brand:#FEF8F8;--on-brand:#171616;--bg:#171616;--bg2:#0E0D0D;--text:#FEF8F8;--muted:rgba(254,248,248,.72);--faint:rgba(254,248,248,.45);--glass:rgba(254,248,248,.06);--glass-strong:rgba(254,248,248,.1);--border:rgba(254,248,248,.14);--rim:rgba(255,255,255,.35);--rim-soft:rgba(255,255,255,.06);--shadow:0 20px 60px rgba(0,0,0,.5);--line:rgba(254,248,248,.1);color-scheme:dark}}
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100dvh;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",system-ui,sans-serif;color:var(--text);background:linear-gradient(180deg,var(--bg),var(--bg2));-webkit-font-smoothing:antialiased;overflow-x:hidden;display:flex;flex-direction:column;align-items:center;padding:calc(28px + env(safe-area-inset-top)) 18px calc(28px + env(safe-area-inset-bottom))}
.blob{position:fixed;border-radius:50%;filter:blur(95px);pointer-events:none;z-index:0}.b1{width:560px;height:560px;background:var(--accent);opacity:.09;top:-200px;left:-180px}.b2{width:480px;height:480px;background:#6B5B4D;opacity:.14;bottom:-160px;right:-160px}
main{position:relative;z-index:1;width:100%;max-width:440px;display:flex;flex-direction:column;gap:14px}
.glass{position:relative;isolation:isolate;background:var(--glass);border:1px solid var(--border);border-radius:30px;backdrop-filter:blur(28px) saturate(175%);-webkit-backdrop-filter:blur(28px) saturate(175%);box-shadow:var(--shadow),inset 0 1px 0 var(--rim-soft)}
.glass::before{content:"";position:absolute;inset:-1px;z-index:-1;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(145deg,var(--rim),transparent 32%,transparent 68%,var(--rim-soft));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.top{display:flex;align-items:center;gap:14px;margin-bottom:6px}
.mono{flex:none;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font-family:"Null",sans-serif;font-size:24px;box-shadow:0 10px 24px rgba(23,22,22,.2)}
.who{font-family:"Null",sans-serif;font-size:22px;line-height:1.05}.who small{display:block;font-family:-apple-system,system-ui,sans-serif;font-size:13px;font-weight:600;color:var(--faint);margin-top:4px}
.kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:99px;background:var(--glass-strong);border:1px solid var(--border);font-size:12.5px;font-weight:700;color:var(--muted)}
.kicker i{width:7px;height:7px;border-radius:50%;background:var(--ok);box-shadow:0 0 10px var(--ok)}
h1{font-family:"Null",sans-serif;font-weight:400;font-size:clamp(40px,12vw,52px);line-height:1.02;margin:14px 0 10px}
h2{font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:0 0 10px}
.lead{font-size:16px;line-height:1.55;color:var(--muted)}
.card{padding:20px}.rows>div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 2px;border-bottom:1px solid var(--line);font-size:15px}.rows>div:last-child{border-bottom:0}.rows span{color:var(--muted)}.rows b{font-weight:700;text-align:right}
.rules{list-style:none;display:flex;flex-direction:column;gap:12px}.rules li{display:flex;gap:12px;font-size:15px;line-height:1.45;color:var(--muted)}.rules li em{font-style:normal;flex:none;width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--glass-strong);border:1px solid var(--border);font-size:17px}.rules b{color:var(--text)}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.tile{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px;border-radius:22px;text-decoration:none;color:var(--text);font-size:13px;font-weight:700;text-align:center;background:var(--glass-strong);border:1px solid var(--border)}.tile span{font-size:26px}
.btn{display:flex;align-items:center;justify-content:center;min-height:52px;width:100%;border-radius:99px;font-size:16px;font-weight:700;text-decoration:none;background:var(--accent);color:var(--on-accent);box-shadow:0 12px 30px rgba(23,22,22,.22),inset 0 1px 0 rgba(255,255,255,.18)}
.contact p{font-size:15px;line-height:1.5;color:var(--muted)}
.by{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px;text-decoration:none;color:var(--faint);font-size:12.5px;font-weight:600}.by img{width:26px;height:26px;border-radius:7px}.by b{font-family:"Null",sans-serif;font-weight:400;font-size:15px;color:var(--muted);white-space:nowrap}.by img{flex:none}
/* Bewegung */
@keyframes rise{from{opacity:0;transform:translateY(22px) scale(.98);filter:blur(6px)}}
@keyframes drift1{50%{transform:translate(60px,80px) scale(1.12)}}@keyframes drift2{50%{transform:translate(-70px,-50px) scale(.92)}}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(48,209,88,.55)}70%{box-shadow:0 0 0 10px rgba(48,209,88,0)}100%{box-shadow:0 0 0 0 rgba(48,209,88,0)}}
@keyframes draw{to{stroke-dashoffset:0}}@keyframes pop{from{opacity:0;transform:scale(.4)}60%{transform:scale(1.08)}}
.b1{animation:drift1 26s ease-in-out infinite}.b2{animation:drift2 30s ease-in-out infinite}
main>*{animation:rise .75s cubic-bezier(.2,.8,.2,1) both}
main>*:nth-child(2){animation-delay:.08s}main>*:nth-child(3){animation-delay:.18s}main>*:nth-child(4){animation-delay:.28s}main>*:nth-child(5){animation-delay:.38s}main>*:nth-child(6){animation-delay:.48s}main>*:nth-child(7){animation-delay:.58s}main>*:nth-child(8){animation-delay:.68s}main>*:nth-child(n+9){animation-delay:.78s}
.rules li{animation:rise .6s cubic-bezier(.2,.8,.2,1) both}.rules li:nth-child(1){animation-delay:.45s}.rules li:nth-child(2){animation-delay:.55s}.rules li:nth-child(3){animation-delay:.65s}.rules li:nth-child(n+4){animation-delay:.75s}
.tile{transition:transform .25s cubic-bezier(.25,.8,.25,1)}.tile:active{transform:scale(.95)}
.kicker i{animation:pulse 2.2s ease-out 1s infinite}
.hero{display:flex;flex-direction:column;align-items:flex-start}
.ok{width:64px;height:64px;margin-bottom:16px;animation:pop .6s cubic-bezier(.2,1.5,.4,1) .2s both}
.ok circle{fill:none;stroke:var(--ok);stroke-width:3;stroke-dasharray:151;stroke-dashoffset:151;animation:draw .7s ease-out .35s forwards}
.ok path{fill:none;stroke:var(--ok);stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:draw .45s ease-out .95s forwards}
button.btn{border:0;font:inherit;font-size:16px;font-weight:700;cursor:pointer;transition:transform .2s}button.btn:active{transform:scale(.97)}
/* Hinweis zum Schließen */
.sheet{position:fixed;inset:0;z-index:10;display:flex;align-items:flex-end;justify-content:center;padding:16px;background:rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .3s}
.sheet.on{opacity:1;pointer-events:auto}
.sheet .panel{width:100%;max-width:440px;padding:26px 22px 20px;border-radius:30px;background:var(--bg);border:1px solid var(--border);box-shadow:0 -10px 60px rgba(0,0,0,.25);transform:translateY(40px);transition:transform .45s cubic-bezier(.2,.9,.2,1);text-align:center}
.sheet.on .panel{transform:none}
.sheet .ok{margin:0 auto 12px}.sheet h3{font-family:"Null",sans-serif;font-weight:400;font-size:30px;line-height:1.05;margin-bottom:10px}
.sheet p{font-size:15.5px;line-height:1.5;color:var(--muted);margin-bottom:6px}.sheet p b{color:var(--text)}.sheet .alt{font-size:13px;color:var(--faint);margin:8px 0 16px}
@media (prefers-reduced-motion:reduce){*,*::before{animation:none!important;transition:none!important}.ok circle,.ok path{stroke-dashoffset:0}}`;

function html(title, body, accent, status = 200) {
  return new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#FEF8F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171616" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" href="/assets/logo.png"><style>${CSS(accent)}</style></head>
<body><div class="blob b1"></div><div class="blob b2"></div><main>${body}
<a class="by" href="https://nextlvlstudios.de/" target="_blank" rel="noopener"><img src="/assets/logo.png" alt=""><span>Gast-WLAN eingerichtet von <b>Next Level Studios</b></span></a>
</main></body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SECURITY } });
}

// „Lossurfen“: Fenster schließen, wenn der Browser es erlaubt – sonst zeigen, wie man es schließt.
// Kein Sprung auf fremde Seiten.
const LOSSURFEN = `<button class="btn" id="go" type="button">Lossurfen</button>
<div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="panel">
<div class="ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>
<h3 id="sheet-t">Alles bereit.</h3><p id="sheet-how"></p><p class="alt">Danach kannst du ganz normal im Browser und in allen Apps surfen.</p>
<button class="btn" id="sheet-ok" type="button">Verstanden</button></div></div>
<script>(()=>{const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),mac=/Macintosh/.test(ua)&&!ios,android=/Android/.test(ua),
mini=(ios||mac)&&!ua.includes('Safari/');
const how=mini?(mac?'Klicke oben rechts auf <b>„Fertig“</b> – das Fenster schließt sich.':'Tippe oben rechts auf <b>„Fertig“</b> – das Fenster schließt sich.')
:ios?'Wechsle einfach in eine andere App oder schließe diesen Tab über das <b>Tab-Symbol</b> unten.'
:android?'Tippe oben auf <b>✕</b> oder auf <b>Zurück</b> – oder wische diese Seite einfach weg.'
:'Schließe einfach diesen <b>Tab</b> oder dieses <b>Fenster</b> (z. B. mit <b>Strg + W</b> bzw. <b>⌘ + W</b>).';
const sheet=document.getElementById('sheet');document.getElementById('sheet-how').innerHTML=how;
const show=()=>{sheet.classList.add('on');document.getElementById('sheet-ok').focus()},hide=()=>sheet.classList.remove('on');
document.getElementById('go').addEventListener('click',()=>{try{window.close()}catch(e){}setTimeout(()=>{if(!document.hidden)show()},350)});
document.getElementById('sheet-ok').addEventListener('click',hide);sheet.addEventListener('click',e=>{if(e.target===sheet)hide()});
addEventListener('keydown',e=>{if(e.key==='Escape')hide()});})();</script>`;

const initials = (k) => esc(k.kuerzel || k.name.replace(/^(Familie|Fam\.)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase());

function kundenSeite(k) {
  const accent = safeColor(k.akzent);
  const regeln = k.hinweise || REGELN[k.typ] || REGELN.privat;
  const gruss = k.gruss || (k.typ === 'unternehmen'
    ? `Willkommen bei ${k.name}. Du bist mit unserem Gast-WLAN verbunden – viel Erfolg bei deinem Termin!`
    : 'Schön, dass du da bist! Du bist jetzt mit dem Gast-WLAN verbunden.');
  const infos = [...(k.wlan ? [{ label: 'Netzwerk', wert: k.wlan }] : []), ...(k.infos || [])];
  return html(`Gast-WLAN · ${k.name}`, `
<div class="top"><div class="mono">${initials(k)}</div><div class="who">${esc(k.name)}<small>${k.typ === 'unternehmen' ? 'Gast-WLAN' : 'WLAN für Gäste'}${k.ort ? ` · ${esc(k.ort)}` : ''}</small></div></div>
<section class="hero"><div class="ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div><span class="kicker"><i></i>${k.wlan ? `Verbunden mit ${esc(k.wlan)}` : 'Mit dem Gast-WLAN verbunden'}</span><h1>Du bist online.</h1><p class="lead">${esc(gruss)}</p></section>
${infos.length ? `<section class="glass card"><h2>Gut zu wissen</h2><div class="rows">${infos.map((i) => `<div><span>${esc(i.label)}</span><b>${esc(i.wert)}</b></div>`).join('')}</div></section>` : ''}
<section class="glass card"><h2>${k.typ === 'unternehmen' ? 'Hausregeln' : 'Kurz & wichtig'}</h2><ul class="rules">${regeln.map((r) => `<li><em>${esc(r.icon)}</em><span><b>${esc(r.titel)}</b> ${esc(r.text)}</span></li>`).join('')}</ul></section>
${k.links?.length ? `<section class="glass card"><h2>Für dich</h2><div class="tiles">${k.links.slice(0, 6).map((l) => `<a class="tile" href="${esc(safeUrl(l.url))}"><span>${esc(l.icon || '🔗')}</span>${esc(l.titel)}</a>`).join('')}</div></section>` : ''}
${k.kontakt ? `<section class="glass card contact"><h2>${esc(k.kontakt.titel || 'Fragen?')}</h2><p>${esc(k.kontakt.text)}</p></section>` : ''}
${LOSSURFEN}`, accent);
}

function neutraleSeite() {
  return html('Gast-WLAN', `
<div class="top"><img src="/assets/logo.png" alt="" style="width:52px;height:52px;border-radius:16px"><div class="who">Gast-WLAN<small>by Next Level Studios</small></div></div>
<section class="hero"><div class="ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div><span class="kicker"><i></i>Verbunden</span><h1>Du bist online.</h1><p class="lead">Du hast die Nutzungsbedingungen bestätigt und kannst jetzt lossurfen. Viel Spaß!</p></section>
<section class="glass card"><h2>Kurz & wichtig</h2><ul class="rules">${REGELN.privat.slice(1).map((r) => `<li><em>${r.icon}</em><span><b>${r.titel}</b> ${r.text}</span></li>`).join('')}</ul></section>
${LOSSURFEN}`);
}

/** Bild für die FRITZ!-Vorschaltseite – feste Größe, wird per Screenshot zum PNG */
function vorschaltbild(k) {
  const accent = safeColor(k.akzent);
  return new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
@font-face{font-family:"Null";src:url(/assets/null.otf) format("opentype");unicode-range:U+0020,U+0030-0039,U+0041-005A,U+0061-007A,U+00C0-00FF}
*{margin:0;box-sizing:border-box}html,body{width:1200px;height:630px;overflow:hidden}
body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter",system-ui,sans-serif;background:linear-gradient(160deg,#FEF8F8,#F1E8E5);color:#171616;position:relative;display:flex;flex-direction:column;justify-content:center;padding:0 90px}
.b{position:absolute;border-radius:50%;filter:blur(120px)}.b1{width:700px;height:700px;background:${accent || '#171616'};opacity:.1;top:-300px;right:-200px}.b2{width:600px;height:600px;background:#A08670;opacity:.22;bottom:-320px;left:-160px}
.mono{width:110px;height:110px;border-radius:32px;background:${accent || '#171616'};color:#fff;display:grid;place-items:center;font-family:"Null",sans-serif;font-size:52px;margin-bottom:40px;position:relative;box-shadow:0 24px 50px rgba(23,22,22,.25)}
.k{font-size:28px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:rgba(23,22,22,.55);position:relative}
h1{font-family:"Null",sans-serif;font-weight:400;font-size:96px;line-height:1.02;margin:18px 0 22px;position:relative}
p{font-size:32px;line-height:1.4;color:rgba(23,22,22,.7);position:relative;max-width:900px}
</style></head><body><div class="b b1"></div><div class="b b2"></div>
<div class="mono">${initials(k)}</div><div class="k">Gast-WLAN${k.wlan ? ` · ${esc(k.wlan)}` : ''}</div>
<h1>Willkommen bei<br>${esc(k.name)}.</h1><p>Bitte bestätige unten die Nutzungsbedingungen – dann bist du sofort online.</p>
</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', ...SECURITY } });
}

/** Quadratisches Logo für die FRITZ!-Vorschaltseite (600 × 600) */
function vorschaltlogo(k) {
  const accent = safeColor(k.akzent);
  return new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
@font-face{font-family:"Null";src:url(/assets/null.otf) format("opentype");unicode-range:U+0020,U+0030-0039,U+0041-005A,U+0061-007A,U+00C0-00FF}
*{margin:0;box-sizing:border-box}html,body{width:600px;height:600px;overflow:hidden}
body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter",system-ui,sans-serif;background:linear-gradient(160deg,#FEF8F8,#F1E8E5);color:#171616;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px}
.b{position:absolute;border-radius:50%;filter:blur(90px)}.b1{width:420px;height:420px;background:${accent || '#171616'};opacity:.1;top:-180px;right:-140px}.b2{width:380px;height:380px;background:#A08670;opacity:.24;bottom:-200px;left:-120px}
.mono{width:230px;height:230px;border-radius:62px;background:${accent || '#171616'};color:#fff;display:grid;place-items:center;font-family:"Null",sans-serif;font-size:108px;position:relative;box-shadow:0 30px 60px rgba(23,22,22,.28)}
.n{font-family:"Null",sans-serif;font-size:46px;line-height:1.05;margin-top:42px;position:relative}
.k{font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:rgba(23,22,22,.5);margin-top:14px;position:relative}
</style></head><body><div class="b b1"></div><div class="b b2"></div>
<div class="mono">${initials(k)}</div><div class="n">${esc(k.name)}</div><div class="k">Gast-WLAN${k.ort ? ` · ${esc(k.ort)}` : ''}</div>
</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', ...SECURITY } });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/assets/null.otf') return new Response(FONT, { headers: { 'content-type': 'font/otf', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/assets/logo.png') return new Response(logo, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });

    const [slug, sub] = url.pathname.replace(/^\/+|\/+$/g, '').toLowerCase().split('/');
    const kunde = slug && Object.hasOwn(KUNDEN, slug) ? KUNDEN[slug] : null;
    if (kunde && sub === 'vorschaltbild') return vorschaltbild(kunde);
    if (kunde && sub === 'vorschaltlogo') return vorschaltlogo(kunde);
    return kunde ? kundenSeite(kunde) : neutraleSeite();
  },
};
