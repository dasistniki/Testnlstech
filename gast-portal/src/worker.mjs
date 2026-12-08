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
/* ───── Intro / Ladebildschirm ───── */
.js:not(.go) main{visibility:hidden}.js:not(.go) main *,.js:not(.go) main{animation-play-state:paused!important}
.splash{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:radial-gradient(120% 80% at 50% 40%,#2a2524 0%,#171616 55%,#0b0a0a 100%);color:#FEF8F8;
clip-path:circle(150% at 50% 42%);transition:clip-path 1s cubic-bezier(.7,0,.15,1),opacity .35s .75s}
.splash.out{clip-path:circle(0% at var(--cx,50%) var(--cy,42%));opacity:0}
.sp{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;transition:transform .9s cubic-bezier(.7,0,.2,1),filter .9s}
.splash.out .sp{transform:translate(var(--tx,0),var(--ty,0)) scale(.25);filter:blur(6px)}
.sp{transition:transform 1s cubic-bezier(.7,0,.15,1),filter 1s}
.sp-stage{position:relative;width:200px;height:200px;display:grid;place-items:center;margin-bottom:26px}
.sp-ring{position:absolute;inset:40px;border-radius:50%;border:1.5px solid rgba(254,248,248,.35);animation:spring 2.4s cubic-bezier(.2,.6,.3,1) infinite}
.sp-ring:nth-child(2){animation-delay:.8s}.sp-ring:nth-child(3){animation-delay:1.6s}
@keyframes spring{0%{transform:scale(.6);opacity:0}15%{opacity:1}100%{transform:scale(2.1);opacity:0}}
.sp-glow{position:absolute;inset:20px;border-radius:50%;background:radial-gradient(circle,${accent || '#A08670'}66,transparent 65%);filter:blur(18px);animation:breathe 2.4s ease-in-out infinite}
@keyframes breathe{50%{transform:scale(1.2);opacity:.6}}
.sp-mono{position:relative;width:112px;height:112px;border-radius:32px;display:grid;place-items:center;background:${accent || '#FEF8F8'};color:${accent ? '#fff' : '#171616'};font-family:"Null",sans-serif;font-size:50px;
box-shadow:0 30px 70px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.4);animation:monoin 1s cubic-bezier(.2,1.6,.35,1) .1s both}
.sp-mono img{width:100%;height:100%;border-radius:inherit}
@keyframes monoin{from{transform:scale(.2) rotate(-18deg);opacity:0}}
.sp-wifi{position:absolute;top:-6px;right:-14px;width:54px;height:42px;fill:none;stroke:#30D158;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 8px rgba(48,209,88,.7))}
.sp-wifi .w{opacity:.15;animation:wave 1.2s ease-in-out infinite}.sp-wifi .w2{animation-delay:.2s}.sp-wifi .w3{animation-delay:.4s}.sp-wifi circle{fill:#30D158;stroke:none}
@keyframes wave{0%,100%{opacity:.15}40%,60%{opacity:1}}
.sp-name{font-family:"Null",sans-serif;font-size:30px;line-height:1.05;max-width:300px;animation:rise .8s cubic-bezier(.2,.8,.2,1) .35s both}
.sp-sub{font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:rgba(254,248,248,.55);margin-top:10px;animation:rise .8s cubic-bezier(.2,.8,.2,1) .5s both}
.sp-status{position:relative;height:22px;margin-top:26px;font-size:15px;font-weight:700;width:220px}
.sp-status span{position:absolute;inset:0;transition:opacity .4s,transform .4s}.sp-status .s2{opacity:0;transform:translateY(10px);color:#30D158}
.splash.done .s1{opacity:0;transform:translateY(-10px)}.splash.done .s2{opacity:1;transform:none}
.sp-bar{width:180px;height:4px;border-radius:9px;background:rgba(254,248,248,.14);margin-top:12px;overflow:hidden}
.sp-bar span{display:block;height:100%;width:100%;border-radius:9px;background:linear-gradient(90deg,#A08670,#FEF8F8,#30D158);transform-origin:left;animation:load 1.5s cubic-bezier(.6,0,.2,1) .2s both}
@keyframes load{from{transform:scaleX(0)}}
.sp-skip{position:absolute;bottom:calc(26px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;font-size:12px;color:rgba(254,248,248,.4);animation:rise .6s 1s both}
/* ───── Seite: epischer Auftritt ───── */
h1 .w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}
h1 .w>span{display:inline-block;animation:wordup .9s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(.25s + var(--i) * .09s)}
@keyframes wordup{from{transform:translateY(110%) rotate(6deg);opacity:0}}
.glass.card{transform-origin:50% 0;animation:tilt .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes tilt{from{opacity:0;transform:perspective(800px) rotateX(-22deg) translateY(30px) scale(.96);filter:blur(4px)}}
main>*:nth-child(3).glass{animation-delay:.55s}main>*:nth-child(4).glass{animation-delay:.7s}main>*:nth-child(5).glass{animation-delay:.85s}main>*:nth-child(6).glass{animation-delay:1s}
.mono{animation:monoin .9s cubic-bezier(.2,1.6,.35,1) both}
#go{position:relative;overflow:hidden;animation:rise .75s cubic-bezier(.2,.8,.2,1) 1s both}
#go::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);transform:skewX(-20deg);animation:shine 3.2s ease-in-out 2s infinite}
@keyframes shine{0%{left:-60%}35%,100%{left:130%}}
.ok{animation:pop .7s cubic-bezier(.2,1.6,.35,1) .1s both}.ok circle{animation-delay:.2s}.ok path{animation-delay:.75s}
#fx{position:fixed;inset:0;z-index:5;pointer-events:none}
.blob{transition:transform 1.2s}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.ok circle,.ok path{stroke-dashoffset:0}.splash{display:none}}`;

const words = (t) => esc(t).split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');

function html(title, body, accent, status = 200, intro = null) {
  return new Response(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#FEF8F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171616" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" href="/assets/logo.png"><style>${CSS(accent)}</style>
<script>document.documentElement.classList.add('js')</script></head>
<body><div class="blob b1"></div><div class="blob b2"></div>
${intro ? `<div class="splash" id="splash" aria-hidden="true"><div class="sp">
<div class="sp-stage"><i class="sp-ring"></i><i class="sp-ring"></i><i class="sp-ring"></i><i class="sp-glow"></i>
<div class="sp-mono">${intro.mono}<svg class="sp-wifi" viewBox="0 0 54 42"><path class="w w3" d="M4 16a33 33 0 0 1 46 0"/><path class="w w2" d="M12 25a21 21 0 0 1 30 0"/><path class="w" d="M20 33a9 9 0 0 1 14 0"/><circle cx="27" cy="38" r="3.5"/></svg></div></div>
<div class="sp-name">${esc(intro.name)}</div><div class="sp-sub">Gast-WLAN</div>
<div class="sp-status"><span class="s1">Verbinde …</span><span class="s2">✓ Verbunden</span></div><div class="sp-bar"><span></span></div>
</div><div class="sp-skip">Tippen zum Überspringen</div></div>` : ''}
<canvas id="fx"></canvas>
<main>${body}
<a class="by" href="https://nextlvlstudios.de/" target="_blank" rel="noopener"><img src="/assets/logo.png" alt=""><span>Gast-WLAN eingerichtet von <b>Next Level Studios</b></span></a>
</main>
<script>(()=>{const H=document.documentElement,sp=document.getElementById('splash'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const burst=()=>{if(calm)return;const ok=document.querySelector('.hero .ok');if(!ok)return;const c=document.getElementById('fx'),x=c.getContext('2d'),d=devicePixelRatio||1;
c.width=innerWidth*d;c.height=innerHeight*d;x.scale(d,d);const r=ok.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
const col=['#30D158','#A08670','#FEF8F8','#6B5B4D','#FF9F0A',getComputedStyle(H).getPropertyValue('--accent').trim()||'#171616'];
const P=Array.from({length:90},()=>{const a=Math.random()*Math.PI*2,v=3+Math.random()*7;return{x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,s:2+Math.random()*4,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:col[Math.random()*col.length|0],q:Math.random()<.5}});
const t0=performance.now();(function f(t){const k=(t-t0)/1600;x.clearRect(0,0,innerWidth,innerHeight);for(const p of P){p.vx*=.97;p.vy=p.vy*.97+.16;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;
x.save();x.globalAlpha=Math.max(0,1-k);x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;if(p.q)x.fillRect(-p.s,-p.s/2,p.s*2,p.s);else{x.beginPath();x.arc(0,0,p.s/1.4,0,7);x.fill()}x.restore()}
if(k<1)requestAnimationFrame(f);else x.clearRect(0,0,innerWidth,innerHeight)})(t0)};
const go=()=>{if(H.classList.contains('go'))return;H.classList.add('go');setTimeout(burst,900)};
if(!sp||calm||sessionStorage.getItem('nls-gast-intro')){sp&&sp.remove();go();return}
sessionStorage.setItem('nls-gast-intro','1');let done=false;
const end=()=>{if(done)return;done=true;sp.classList.add('done');setTimeout(()=>{const m=document.querySelector('.top .mono,.top img'),r=m.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,c=sp.querySelector('.sp-mono').getBoundingClientRect();sp.style.setProperty('--cx',cx+'px');sp.style.setProperty('--cy',cy+'px');sp.style.setProperty('--tx',(cx-c.left-c.width/2)+'px');sp.style.setProperty('--ty',(cy-c.top-c.height/2)+'px');requestAnimationFrame(()=>{sp.classList.add('out');setTimeout(go,350);setTimeout(()=>sp.remove(),1200)})},450)};
setTimeout(end,1900);sp.addEventListener('click',end);
addEventListener('pointermove',e=>{if(calm)return;const dx=e.clientX/innerWidth-.5,dy=e.clientY/innerHeight-.5;document.querySelector('.b1').style.translate=(dx*40)+'px '+(dy*40)+'px';document.querySelector('.b2').style.translate=(-dx*40)+'px '+(-dy*40)+'px'});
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

function kundenSeite(k) {
  const accent = safeColor(k.akzent);
  const regeln = k.hinweise || REGELN[k.typ] || REGELN.privat;
  const gruss = k.gruss || (k.typ === 'unternehmen'
    ? `Willkommen bei ${k.name}. Du bist mit unserem Gast-WLAN verbunden – viel Erfolg bei deinem Termin!`
    : 'Schön, dass du da bist! Du bist jetzt mit dem Gast-WLAN verbunden.');
  const infos = [...(k.wlan ? [{ label: 'Netzwerk', wert: k.wlan }] : []), ...(k.infos || [])];
  return html(`Gast-WLAN · ${k.name}`, `
<div class="top"><div class="mono">${initials(k)}</div><div class="who">${esc(k.name)}<small>${k.typ === 'unternehmen' ? 'Gast-WLAN' : 'WLAN für Gäste'}${k.ort ? ` · ${esc(k.ort)}` : ''}</small></div></div>
<section class="hero"><div class="ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div><span class="kicker"><i></i>${k.wlan ? `Verbunden mit ${esc(k.wlan)}` : 'Mit dem Gast-WLAN verbunden'}</span><h1>${words('Du bist online.')}</h1><p class="lead">${esc(gruss)}</p></section>
${infos.length ? `<section class="glass card"><h2>Gut zu wissen</h2><div class="rows">${infos.map((i) => `<div><span>${esc(i.label)}</span><b>${esc(i.wert)}</b></div>`).join('')}</div></section>` : ''}
<section class="glass card"><h2>${k.typ === 'unternehmen' ? 'Hausregeln' : 'Kurz & wichtig'}</h2><ul class="rules">${regeln.map((r) => `<li><em>${esc(r.icon)}</em><span><b>${esc(r.titel)}</b> ${esc(r.text)}</span></li>`).join('')}</ul></section>
${k.links?.length ? `<section class="glass card"><h2>Für dich</h2><div class="tiles">${k.links.slice(0, 6).map((l) => `<a class="tile" href="${esc(safeUrl(l.url))}"><span>${esc(l.icon || '🔗')}</span>${esc(l.titel)}</a>`).join('')}</div></section>` : ''}
${k.kontakt ? `<section class="glass card contact"><h2>${esc(k.kontakt.titel || 'Fragen?')}</h2><p>${esc(k.kontakt.text)}</p></section>` : ''}
${LOSSURFEN}`, accent, 200, { mono: initials(k), name: k.name });
}

function neutraleSeite() {
  return html('Gast-WLAN', `
<div class="top"><img src="/assets/logo.png" alt="" style="width:52px;height:52px;border-radius:16px"><div class="who">Gast-WLAN<small>by Next Level Studios</small></div></div>
<section class="hero"><div class="ok" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div><span class="kicker"><i></i>Verbunden</span><h1>${words('Du bist online.')}</h1><p class="lead">Du hast die Nutzungsbedingungen bestätigt und kannst jetzt lossurfen. Viel Spaß!</p></section>
<section class="glass card"><h2>Kurz & wichtig</h2><ul class="rules">${REGELN.privat.slice(1).map((r) => `<li><em>${r.icon}</em><span><b>${r.titel}</b> ${r.text}</span></li>`).join('')}</ul></section>
${LOSSURFEN}`, null, 200, { mono: '<img src="/assets/logo.png" alt="">', name: 'Gast-WLAN' });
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
