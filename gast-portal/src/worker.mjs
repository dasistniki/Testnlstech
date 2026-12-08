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
/* Hinweis zum Schließen – bebilderte Anleitung */
.sheet{position:fixed;inset:0;z-index:10;display:flex;align-items:flex-end;justify-content:center;padding:12px;background:rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:opacity .3s}
.sheet.on{opacity:1;pointer-events:auto}
.sheet .panel{width:100%;max-width:440px;max-height:calc(100dvh - 24px);overflow:auto;padding:22px 20px 18px;border-radius:32px;background:var(--bg);border:1px solid var(--border);box-shadow:0 -10px 60px rgba(0,0,0,.3);transform:translateY(60px);transition:transform .5s cubic-bezier(.2,.9,.2,1);text-align:center}
.sheet.on .panel{transform:none}
.sheet h3{font-family:"Null",sans-serif;font-weight:400;font-size:30px;line-height:1.05;margin:2px 0 14px}
.seg{display:flex;gap:4px;padding:4px;border-radius:99px;background:var(--glass-strong);border:1px solid var(--border);margin-bottom:16px}
.seg button{flex:1;min-height:38px;border:0;border-radius:99px;background:none;color:var(--muted);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;transition:background .25s,color .25s}
.seg button[aria-selected=true]{background:var(--brand);color:var(--on-brand)}
.guide{display:none}.guide.on{display:block;animation:rise .45s cubic-bezier(.2,.8,.2,1) both}
.stage{position:relative;height:250px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}
.steps{list-style:none;text-align:left;display:flex;flex-direction:column;gap:10px;margin:0 2px 14px;counter-reset:s}
.steps li{display:flex;gap:12px;align-items:flex-start;font-size:15px;line-height:1.45;color:var(--muted)}
.steps li::before{counter-increment:s;content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--brand);color:var(--on-brand);font-size:13px;font-weight:800;margin-top:-1px}
.steps b{color:var(--text)}
/* gezeichnete Geräte */
.phone{position:relative;width:150px;height:240px;border-radius:30px;background:#0d0d0d;padding:7px;box-shadow:0 20px 40px rgba(0,0,0,.28),inset 0 0 0 2px #2a2a2a}
.scr{position:relative;width:100%;height:100%;border-radius:24px;overflow:hidden;background:#f2f2f7;color:#111;font-family:-apple-system,system-ui,sans-serif}
.android .phone{border-radius:22px}.android .scr{border-radius:16px;background:#fff}
.sb{display:flex;justify-content:space-between;align-items:center;height:20px;padding:0 14px;font-size:8.5px;font-weight:700;color:#111}
.island{position:absolute;top:6px;left:50%;width:44px;height:12px;margin-left:-22px;border-radius:9px;background:#000}
.cna{position:absolute;inset:26px 0 0;background:#fff;border-radius:12px 12px 0 0;box-shadow:0 -2px 10px rgba(0,0,0,.08)}
.bar{display:flex;align-items:center;justify-content:space-between;height:30px;padding:0 9px;border-bottom:1px solid #e5e5ea;font-size:8.5px}
.bar .t{font-weight:700;color:#111}.bar .muted{color:#c7c7cc}.bar .blue{color:#0a84ff;font-weight:700}
.sk{padding:12px 10px;display:flex;flex-direction:column;gap:7px}.sk i{display:block;height:7px;border-radius:4px;background:#ececf0}.sk i.c{width:24px;height:24px;border-radius:50%;border:2.5px solid #30D158;background:none}.sk i.h{height:13px;width:80%;background:#d9d9de}.sk i:nth-child(n+4){width:92%}.sk i:last-child{width:60%}
.abar{display:flex;align-items:center;gap:8px;height:38px;padding:0 9px;background:#f4f1f8;font-size:8px}
.abar .x{font-size:13px;font-weight:700;color:#111;width:16px;text-align:center}.abar .tt{flex:1;text-align:left;line-height:1.2}.abar .tt b{display:block;font-size:8.5px}.abar .tt span{color:#666}
.nav{position:absolute;bottom:0;left:0;right:0;height:22px;display:flex;justify-content:center;align-items:center;gap:26px;font-size:9px;color:#555;background:#fff}
.win{position:relative;width:260px;height:170px;border-radius:12px;background:#fff;box-shadow:0 20px 40px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.08);overflow:hidden;color:#111;font-family:-apple-system,system-ui,sans-serif}
.tabs{display:flex;align-items:flex-end;gap:6px;height:28px;padding:0 8px;background:#e8e6e6}.tabs .dots{display:flex;gap:4px;align-self:center;margin-right:6px}.tabs .dots i{width:7px;height:7px;border-radius:50%;background:#ff5f57}.tabs .dots i+i{background:#febc2e}.tabs .dots i+i+i{background:#28c840}
.tab{display:flex;align-items:center;gap:8px;height:22px;padding:0 8px;border-radius:7px 7px 0 0;background:#fff;font-size:8.5px;font-weight:600}.tab .cx{font-size:10px;color:#333}
.url{height:20px;margin:6px 8px;border-radius:6px;background:#f1f1f1;font-size:7.5px;display:flex;align-items:center;padding:0 7px;color:#666}
/* Markierung + Finger */
.target{position:relative;z-index:2;display:inline-grid;place-items:center;padding:2px 6px;border-radius:7px;background:rgba(255,159,10,.25);box-shadow:0 0 0 2px #FF9F0A;animation:glow 1.6s ease-in-out infinite}
.target::after{content:"";position:absolute;inset:-3px;border-radius:9px;border:2px solid #FF9F0A;animation:ring 1.6s ease-out infinite;pointer-events:none}
@keyframes ring{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}
@keyframes glow{50%{background:rgba(255,159,10,.45)}}
.finger{position:absolute;z-index:3;font-size:34px;line-height:1;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));animation:tap 1.6s cubic-bezier(.4,0,.2,1) infinite;pointer-events:none}
@keyframes tap{0%,100%{transform:translate(10px,16px)}40%{transform:translate(0,0) scale(1)}50%{transform:translate(0,0) scale(.85)}62%{transform:translate(0,0) scale(1)}}
.sheet .alt{font-size:12.5px;color:var(--faint);margin:2px 0 14px;line-height:1.5}
/* ───── Ladebildschirm – ruhig ───── */
.js:not(.go) main{visibility:hidden}.js:not(.go) main *,.js:not(.go) main{animation-play-state:paused!important}
.splash{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:linear-gradient(180deg,var(--bg),var(--bg2));transition:opacity .6s ease,visibility .6s}
.splash.out{opacity:0;visibility:hidden}
.sp{display:flex;flex-direction:column;align-items:center;gap:22px;animation:spin .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes spin{from{opacity:0;transform:scale(.94)}}
.sp-mono{width:72px;height:72px;border-radius:20px;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font-family:"Null",sans-serif;font-size:32px;box-shadow:0 14px 34px rgba(23,22,22,.18)}
.sp-mono img{width:100%;height:100%;border-radius:inherit}
.sp-line{width:96px;height:2px;border-radius:2px;background:var(--line);overflow:hidden}
.sp-line span{display:block;width:40%;height:100%;border-radius:2px;background:var(--text);animation:slide 1s ease-in-out infinite}
@keyframes slide{from{transform:translateX(-110%)}to{transform:translateX(260%)}}
/* ───── Seite ───── */
h1 .w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}
h1 .w>span{display:inline-block;animation:wordup .8s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(.15s + var(--i) * .12s)}
@keyframes wordup{from{transform:translateY(105%);opacity:0}}
.partner{display:flex;gap:9px;align-items:flex-start;margin-top:12px;font-size:12.5px;line-height:1.5;color:var(--faint)}
.partner svg{flex:none;width:15px;height:15px;margin-top:1px;stroke:currentColor;fill:none;stroke-width:1.8}
.live{display:grid;grid-template-columns:minmax(0,1fr) max-content;align-items:center;gap:12px}
.place{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.place h2{margin:0}.livedot{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:var(--muted)}
.livedot i{width:6px;height:6px;border-radius:50%;background:#FF453A;animation:pulse-r 2s ease-out infinite}
@keyframes pulse-r{0%{box-shadow:0 0 0 0 rgba(255,69,58,.5)}70%,100%{box-shadow:0 0 0 7px rgba(255,69,58,0)}}
.clock{font-family:"Null",sans-serif;font-size:clamp(40px,12.5vw,54px);line-height:.95;letter-spacing:.01em;font-variant-numeric:tabular-nums}
.clock small{font-family:-apple-system,system-ui,sans-serif;font-size:15px;font-weight:700;color:var(--faint);margin-left:3px;letter-spacing:0}
.date{font-size:13.5px;color:var(--muted);margin-top:8px}
.wx{text-align:right}.wx .e{font-size:34px;line-height:1}.wx .t{font-family:"Null",sans-serif;font-size:38px;line-height:1;margin-top:4px}
.wx .d{font-size:13px;color:var(--muted);margin-top:6px;white-space:nowrap}.wx .m{font-size:12px;color:var(--faint);margin-top:2px;white-space:nowrap;word-spacing:2px}
.news{list-style:none;display:flex;flex-direction:column}
.news li+li{border-top:1px solid var(--line)}
.news a{display:flex;align-items:baseline;gap:10px;padding:9px 2px;text-decoration:none;color:var(--text)}
.news b{flex:1;min-width:0;font-size:13.5px;line-height:1.3;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.news span{flex:none;font-size:11.5px;color:var(--faint)}
.src{font-size:11.5px;font-weight:700;color:var(--faint)}
.sk{display:block;height:11px;border-radius:6px;margin:7px 0;background:linear-gradient(90deg,var(--line),color-mix(in srgb,var(--line) 40%,transparent),var(--line));background-size:200% 100%;animation:shimmer 1.3s linear infinite}
@keyframes shimmer{to{background-position:-200% 0}}
.fadein{animation:rise .5s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.splash{display:none}}`;

const words = (t) => esc(t).split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');

/** Gerät aus dem User-Agent – der echte Gerätename ist für Webseiten nicht lesbar. */
function geraet(ua = '') {
  if (/iPad/.test(ua)) return 'iPad';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) { const m = ua.match(/Android [\d.]+; ([^;)]+)\)/); const n = m && m[1].trim(); return n && n !== 'K' && n.length < 30 ? n : 'Android-Gerät'; }
  if (/Macintosh/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows-PC';
  if (/CrOS/.test(ua)) return 'Chromebook';
  return 'Gerät';
}

function html(title, body, accent, status = 200, intro = null, live = null) {
  return new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#FEF8F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171616" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" href="/assets/logo.png"><style>${CSS(accent)}</style>
<script>document.documentElement.classList.add('js')</script></head>
<body><div class="blob b1"></div><div class="blob b2"></div>
${intro ? `<div class="splash" id="splash" aria-hidden="true"><div class="sp"><div class="sp-mono">${intro.mono}</div><div class="sp-line"><span></span></div></div></div>` : ''}
<main>${body}
<a class="by" href="https://nextlvlstudios.de/" target="_blank" rel="noopener"><img src="/assets/logo.png" alt=""><span>Gast-WLAN eingerichtet von <b>Next Level Studios</b></span></a>
</main>
<script>(()=>{const H=document.documentElement,sp=document.getElementById('splash'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,go=()=>H.classList.add('go');
if(!sp||calm){sp&&sp.remove();go()}else{setTimeout(()=>{sp.classList.add('out');go();setTimeout(()=>sp.remove(),700)},1200)}
const dev=document.getElementById('dev');if(dev&&navigator.userAgentData&&navigator.userAgentData.getHighEntropyValues){navigator.userAgentData.getHighEntropyValues(['model']).then(v=>{if(v.model)dev.textContent=v.model}).catch(()=>{})}
const ck=document.getElementById('clock'),dt=document.getElementById('date');
const tick=()=>{if(!ck)return;const n=new Date(),o={timeZone:'Europe/Berlin'};const t=n.toLocaleTimeString('de-DE',{...o,hour:'2-digit',minute:'2-digit'}),sec=n.toLocaleTimeString('de-DE',{...o,second:'2-digit'}).padStart(2,'0');
ck.innerHTML=t+'<small>'+sec+'</small>';dt.textContent=n.toLocaleDateString('de-DE',{...o,weekday:'long',day:'numeric',month:'long'})};tick();setInterval(tick,1000);
const LIVE=${JSON.stringify(live)};if(!LIVE)return;
const e=(t)=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ago=(d)=>{const m=Math.round((Date.now()-new Date(d))/60000);return m<1?'gerade eben':m<60?'vor '+m+' Min.':m<1440?'vor '+Math.round(m/60)+' Std.':new Date(d).toLocaleDateString('de-DE')};
const load=()=>fetch(LIVE,{cache:'no-store'}).then(r=>r.json()).then(d=>{const wx=document.getElementById('wx');
if(wx&&d.wetter){const w=d.wetter;wx.innerHTML='<div class="e">'+e(w.emoji)+'</div><div class="t">'+Math.round(w.temp)+'°</div><div class="d">'+e(w.text)+'</div><div class="m">↑ '+Math.round(w.max)+'°  ↓ '+Math.round(w.min)+'°</div><div class="m">Wind '+Math.round(w.wind)+' km/h</div>';wx.classList.add('fadein')}
else if(wx){wx.innerHTML=''}
const nw=document.getElementById('news');if(nw&&d.news&&d.news.length){nw.innerHTML=d.news.map(n=>'<li><a href="'+e(n.url)+'" target="_blank" rel="noopener noreferrer"><b>'+e(n.titel)+'</b><span>'+e(ago(n.zeit))+'</span></a></li>').join('');nw.classList.add('fadein')}
else if(nw){nw.closest('section').remove()}}).catch(()=>{});
load();setInterval(load,600000);
})();</script></body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SECURITY } });
}

// „Lossurfen“: Fenster schließen, wenn der Browser es erlaubt – sonst zeigen, wie man es schließt.
// Kein Sprung auf fremde Seiten.
const LOSSURFEN = `<button class="btn" id="go" type="button">Lossurfen</button>
<div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="panel">
<h3 id="sheet-t">So geht’s weiter.</h3>
<div class="seg" role="tablist"><button role="tab" data-g="ios">iPhone & iPad</button><button role="tab" data-g="android">Android</button><button role="tab" data-g="pc">Computer</button></div>

<div class="guide" id="g-ios">
 <div class="stage"><div class="phone"><div class="scr"><div class="island"></div><div class="sb"><span>9:41</span><span>📶</span></div>
  <div class="cna"><div class="bar"><span class="muted">‹</span><span class="t">Gast-WLAN</span><span class="blue target" id="t-ios">Fertig</span></div>
  <div class="sk"><i class="c"></i><i class="h"></i><i></i><i></i><i></i></div></div></div></div>
  <span class="finger" id="f-ios">👆</span></div>
 <ol class="steps"><li><span>Oben rechts im Anmeldefenster auf <b>„Fertig“</b> tippen.</span></li>
 <li><span>Das Fenster schließt sich – du bist <b>online</b>, auch in allen Apps.</span></li></ol>
 <p class="alt">Steht dort „Abbrechen“ statt „Fertig“? Kurz warten, bis „Fertig“ erscheint. In Safari geöffnet? Dann einfach den Tab schließen.</p>
</div>

<div class="guide android" id="g-android">
 <div class="stage"><div class="phone"><div class="scr"><div class="sb"><span>9:41</span><span>▾ ▮</span></div>
  <div class="abar"><span class="x target" id="t-android">✕</span><span class="tt"><b>Gast-WLAN</b><span>Bei Netzwerk anmelden</span></span><span>⋮</span></div>
  <div class="sk"><i class="c"></i><i class="h"></i><i></i><i></i><i></i></div>
  <div class="nav"><span>◁</span><span>○</span><span>▢</span></div></div></div>
  <span class="finger" id="f-android">👆</span></div>
 <ol class="steps"><li><span>Oben links auf <b>✕</b> tippen – oder unten auf <b>◁ Zurück</b> bzw. vom Rand wischen.</span></li>
 <li><span>Fertig – du bist <b>online</b>, auch in allen Apps.</span></li></ol>
 <p class="alt">Fragt Android „Mit diesem Netzwerk verbunden bleiben?“, tippe auf <b>Ja</b>.</p>
</div>

<div class="guide" id="g-pc">
 <div class="stage"><div class="win"><div class="tabs"><span class="dots"><i></i><i></i><i></i></span><span class="tab">Gast-WLAN <span class="cx target" id="t-pc">✕</span></span></div>
  <div class="url">gast.nextlvlstudios.de</div><div class="sk"><i class="c"></i><i class="h"></i><i></i><i></i></div></div>
  <span class="finger" id="f-pc">👆</span></div>
 <ol class="steps"><li><span>Den <b>Tab schließen</b> – mit dem ✕ oder <b>Strg + W</b> (Mac: <b>⌘ + W</b>).</span></li>
 <li><span>Am Mac im Anmeldefenster: oben rechts auf <b>„Fertig“</b> klicken.</span></li></ol>
</div>

<button class="btn" id="sheet-ok" type="button">Verstanden</button></div></div>
<script>(()=>{const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua);
const sheet=document.getElementById('sheet'),tabs=[...sheet.querySelectorAll('.seg button')];
const place=(g)=>{const t=document.getElementById('t-'+g),f=document.getElementById('f-'+g);if(!t||!f)return;const st=f.parentElement.getBoundingClientRect(),r=t.getBoundingClientRect();
f.style.left=(r.left-st.left+r.width/2-9)+'px';f.style.top=(r.top-st.top+r.height/2-4)+'px'};
const pick=(g)=>{tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.g===g));sheet.querySelectorAll('.guide').forEach(x=>x.classList.toggle('on',x.id==='g-'+g));requestAnimationFrame(()=>place(g))};
tabs.forEach(b=>b.addEventListener('click',()=>pick(b.dataset.g)));
const show=()=>{sheet.classList.add('on');pick(ios?'ios':android?'android':'pc');document.getElementById('sheet-ok').focus({preventScroll:true})},hide=()=>sheet.classList.remove('on');
document.getElementById('go').addEventListener('click',()=>{try{window.close()}catch(e){}setTimeout(()=>{if(!document.hidden)show()},350)});
document.getElementById('sheet-ok').addEventListener('click',hide);sheet.addEventListener('click',e=>{if(e.target===sheet)hide()});
addEventListener('keydown',e=>{if(e.key==='Escape')hide()});addEventListener('resize',()=>{const s=tabs.find(b=>b.getAttribute('aria-selected')==='true');if(s)place(s.dataset.g)});})();</script>`;

const initials = (k) => esc(k.kuerzel || k.name.replace(/^(Familie|Fam\.)\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase());

const INFO_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.5"/></svg>';

function willkommen(device, partnerText) {
  return `<section class="hero"><span class="kicker"><i></i>Online · Gast-WLAN</span>
<h1><span class="w"><span style="--i:0">Willkommen.</span></span></h1>
<p class="partner">${INFO_ICON}<span>${partnerText}</span></p></section>`;
}

function liveKarte(ort) {
  return `<section class="glass card"><div class="place"><h2>${ort ? esc(ort) : 'Jetzt'}</h2><span class="livedot"><i></i>Live</span></div>
<div class="live"><div><div class="clock" id="clock">--:--</div><div class="date" id="date">&nbsp;</div></div>
${ort ? '<div class="wx" id="wx"><span class="sk" style="width:40px;height:30px;margin-left:auto"></span><span class="sk" style="width:70px;height:26px;margin-left:auto"></span><span class="sk" style="width:90px;margin-left:auto"></span></div>' : ''}</div></section>`;
}

const NEWS_KARTE = `<section class="glass card"><div class="place"><h2>Nachrichten</h2><span class="src">tagesschau</span></div>
<ul class="news" id="news"><li><span class="sk" style="width:90%"></span></li><li><span class="sk" style="width:80%"></span></li><li><span class="sk" style="width:86%"></span></li></ul></section>`;

function kundenSeite(k, slug, ua) {
  const accent = safeColor(k.akzent);
  const infos = [...(k.wlan ? [{ label: 'Netzwerk', wert: k.wlan }] : []), ...(k.infos || [])];
  const partner = `Du bist im Gast-WLAN von <b>${esc(k.name)}</b>, einem Partner von Next Level Studios. Eine Anmeldung mit dem NLS Konto ist hier nicht nötig – und auch nicht gültig.`;
  return html(`Gast-WLAN · ${k.name}`, `
<div class="top"><div class="mono">${initials(k)}</div><div class="who">${esc(k.name)}<small>${k.typ === 'unternehmen' ? 'Gast-WLAN' : 'WLAN für Gäste'}${k.ort ? ` · ${esc(k.ort)}` : ''}</small></div></div>
${willkommen(geraet(ua), partner)}
${liveKarte(k.ort || null)}
${NEWS_KARTE}
${infos.length ? `<section class="glass card"><h2>Gut zu wissen</h2><div class="rows">${infos.map((i) => `<div><span>${esc(i.label)}</span><b>${esc(i.wert)}</b></div>`).join('')}</div></section>` : ''}
${k.links?.length ? `<section class="glass card"><h2>Für dich</h2><div class="tiles">${k.links.slice(0, 6).map((l) => `<a class="tile" href="${esc(safeUrl(l.url))}"><span>${esc(l.icon || '🔗')}</span>${esc(l.titel)}</a>`).join('')}</div></section>` : ''}
${k.kontakt ? `<section class="glass card contact"><h2>${esc(k.kontakt.titel || 'Fragen?')}</h2><p>${esc(k.kontakt.text)}</p></section>` : ''}
${LOSSURFEN}`, accent, 200, { mono: initials(k) }, `/${slug}/live`);
}

function neutraleSeite(ua) {
  const partner = 'Du bist im Gast-WLAN eines Partners von Next Level Studios. Eine Anmeldung mit dem NLS Konto ist hier nicht nötig – und auch nicht gültig.';
  return html('Gast-WLAN', `
<div class="top"><img src="/assets/logo.png" alt="" style="width:52px;height:52px;border-radius:16px"><div class="who">Gast-WLAN<small>by Next Level Studios</small></div></div>
${willkommen(geraet(ua), partner)}
${liveKarte(null)}
${NEWS_KARTE}
${LOSSURFEN}`, null, 200, { mono: '<img src="/assets/logo.png" alt="">' }, '/live');
}

// ───────────── Live-Daten (Wetter: Open-Meteo, Nachrichten: tagesschau) ─────────────
// Abgerufen vom Worker, nicht vom Gerät des Gastes – dessen Browser spricht nur mit gast.nextlvlstudios.de.

const WMO = { 0: ['☀️', 'Klar'], 1: ['🌤️', 'Überwiegend klar'], 2: ['⛅', 'Teils bewölkt'], 3: ['☁️', 'Bewölkt'], 45: ['🌫️', 'Nebel'], 48: ['🌫️', 'Reifnebel'],
  51: ['🌦️', 'Leichter Niesel'], 53: ['🌦️', 'Niesel'], 55: ['🌧️', 'Starker Niesel'], 56: ['🌧️', 'Gefrierender Niesel'], 57: ['🌧️', 'Gefrierender Niesel'],
  61: ['🌦️', 'Leichter Regen'], 63: ['🌧️', 'Regen'], 65: ['🌧️', 'Starker Regen'], 66: ['🌧️', 'Gefrierender Regen'], 67: ['🌧️', 'Gefrierender Regen'],
  71: ['🌨️', 'Leichter Schnee'], 73: ['🌨️', 'Schnee'], 75: ['❄️', 'Starker Schnee'], 77: ['🌨️', 'Schneegriesel'], 80: ['🌦️', 'Schauer'], 81: ['🌧️', 'Schauer'],
  82: ['⛈️', 'Starke Schauer'], 85: ['🌨️', 'Schneeschauer'], 86: ['❄️', 'Starke Schneeschauer'], 95: ['⛈️', 'Gewitter'], 96: ['⛈️', 'Gewitter mit Hagel'], 99: ['⛈️', 'Gewitter mit Hagel'] };

const cached = (url, ttl) => fetch(url, { cf: { cacheTtl: ttl, cacheEverything: true }, headers: { 'user-agent': 'nls-gast/1.0 (+https://nextlvlstudios.de)' } });

async function ortKoordinaten(k) {
  if (typeof k.lat === 'number' && typeof k.lon === 'number') return { lat: k.lat, lon: k.lon, name: k.ort };
  if (!k.ort) return null;
  const r = await cached(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(k.ort)}&count=1&language=de&countryCode=DE`, 86400);
  const g = (await r.json()).results?.[0];
  return g ? { lat: g.latitude, lon: g.longitude, name: g.name, region: g.admin1 } : null;
}

async function wetter(k) {
  const o = await ortKoordinaten(k);
  if (!o) return null;
  const r = await cached(`https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1`, 600);
  const d = await r.json();
  const c = d.current; if (!c) return null;
  let [emoji, text] = WMO[c.weather_code] || ['🌡️', 'Wetter'];
  if (!c.is_day && c.weather_code <= 1) emoji = '🌙';
  return { ort: o.name, region: o.region, temp: c.temperature_2m, code: c.weather_code, emoji, text, wind: c.wind_speed_10m, max: d.daily?.temperature_2m_max?.[0], min: d.daily?.temperature_2m_min?.[0] };
}

const decode = (t) => String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

async function nachrichten() {
  const r = await cached('https://www.tagesschau.de/index~rss2.xml', 600);
  const xml = await r.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    titel: decode(it.match(/<title>([\s\S]*?)<\/title>/)?.[1]),
    url: decode(it.match(/<link>([\s\S]*?)<\/link>/)?.[1]),
    zeit: decode(it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]),
  })).filter((n) => n.titel && /^https:\/\/(www\.)?tagesschau\.de\//.test(n.url)).slice(0, 3);
}

async function liveDaten(k) {
  const [w, n] = await Promise.allSettled([k ? wetter(k) : Promise.resolve(null), nachrichten()]);
  return new Response(JSON.stringify({ wetter: w.status === 'fulfilled' ? w.value : null, news: n.status === 'fulfilled' ? n.value : [] }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', ...SECURITY } });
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

// ───────────── Kunden aus dem NLS-Portal ─────────────
// Im Portal (Verwaltung › Inhalte › Gast-WLAN) angelegte Seiten kommen über GET /api/web/gast/<schlüssel>.
// Fest eingetragene Kunden in kunden.mjs haben Vorrang und dienen als Rückfallebene, falls das Portal nicht antwortet.
const PORTAL = 'https://login.nextlvlstudios.de';
const portalCache = new Map();
const str = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
function kundeAusPortal(d) {
  if (!d || typeof d !== 'object' || !str(d.name, 80)) return null;
  const liste = (a, f, n) => (Array.isArray(a) ? a.slice(0, n).map(f).filter(Boolean) : undefined);
  return {
    typ: d.typ === 'unternehmen' ? 'unternehmen' : 'privat', name: str(d.name, 80), ort: str(d.ort, 60), wlan: str(d.wlan, 40),
    gruss: str(d.gruss, 300), akzent: safeColor(d.akzent) || undefined, kuerzel: str(d.kuerzel, 3),
    lat: typeof d.lat === 'number' ? d.lat : undefined, lon: typeof d.lon === 'number' ? d.lon : undefined,
    infos: liste(d.infos, (i) => (str(i?.label, 40) && str(i?.wert, 60) ? { label: str(i.label, 40), wert: str(i.wert, 60) } : null), 6),
    links: liste(d.links, (l) => (str(l?.titel, 30) && /^https:\/\//.test(l?.url || '') ? { titel: str(l.titel, 30), url: l.url.slice(0, 300), icon: str(l.icon, 4) } : null), 6),
    kontakt: d.kontakt && str(d.kontakt.text, 300) ? { titel: str(d.kontakt.titel, 40), text: str(d.kontakt.text, 300) } : undefined,
  };
}
async function kundeLaden(slug, env) {
  if (!slug || !/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  if (Object.hasOwn(KUNDEN, slug)) return KUNDEN[slug];
  const hit = portalCache.get(slug);
  if (hit && Date.now() - hit.at < 60_000) return hit.kunde;
  let kunde = hit?.kunde ?? null;
  try {
    const url = `${env.PORTAL_URL || PORTAL}/api/web/gast/${slug}`;
    const r = env.PORTAL ? await env.PORTAL.fetch(new Request(url)) : await fetch(url, { cf: { cacheTtl: 60 } });
    if (r.status === 404) kunde = null;
    else if (r.ok) kunde = kundeAusPortal(await r.json());
  } catch { /* letzter Stand bleibt */ }
  portalCache.set(slug, { at: Date.now(), kunde });
  return kunde;
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname === '/assets/null.otf') return new Response(FONT, { headers: { 'content-type': 'font/otf', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/assets/logo.png') return new Response(logo, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });

    const [slug, sub] = url.pathname.replace(/^\/+|\/+$/g, '').toLowerCase().split('/');
    const kunde = slug === 'live' ? null : await kundeLaden(slug, env);
    if (slug === 'live' && !sub) return liveDaten(null);
    if (kunde && sub === 'live') return liveDaten(kunde);
    if (kunde && sub === 'vorschaltbild') return vorschaltbild(kunde);
    if (kunde && sub === 'vorschaltlogo') return vorschaltlogo(kunde);
    const ua = request.headers.get('user-agent') || '';
    return kunde ? kundenSeite(kunde, slug, ua) : neutraleSeite(ua);
  },
};
