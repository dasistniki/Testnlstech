// NLS WLAN – Anmeldeseite für das Büro-WLAN (wlan.nextlvlstudios.de)
//
// Die FRITZ!Box 7490 im Büro läuft mit OpenWrt + openNDS. openNDS lässt ein Gerät erst ins Internet,
// wenn dieser Dienst (FAS = Forwarding Authentication Service) es freigibt – und das tut er nur nach
// der Anmeldung mit dem NLS Konto. Wer ins WLAN darf, legt das Portal fest (App „wlan“).
//
//   /?fas=…        ← hierher schickt openNDS jedes neue Gerät (fas_secure_enabled = 1)
//   /auth/*        ← Anmeldung mit dem NLS Konto (wie bei Radio und Intern)
//   /verbinden     ← Gerät freischalten: Weiterleitung an openNDS mit tok = sha256(hid + FAS_KEY)
//   /online        ← „Du bist online.“ (openNDS leitet nach der Freigabe hierher)
//
// Secrets: SESSION_SECRET (≥ 32 Zeichen), FAS_KEY (= faskey in der openNDS-Konfiguration)

import { createAuth, portalUrl, seal, open, cookie } from './auth.mjs';
import { NULL_FONT } from './font.mjs';
import logo from './assets/logo-180.png';

const ORIGIN = (env) => (env.WLAN_ORIGIN || 'https://wlan.nextlvlstudios.de').replace(/\/$/, '');
const auth = createAuth({ clientId: 'wlan', cookie: 'nls_wlan', origin: ORIGIN });
const FAS_COOKIE = 'nls_wlan_fas';
// Vorschau: geheimer Pfad (Secret PREVIEW_PATH) setzt ein Cookie – damit lassen sich alle Seiten außerhalb
// des Büro-WLANs durchklicken. Es wird dabei nie ein Gerät bei openNDS freigeschaltet.
const PREVIEW_COOKIE = 'nls_wlan_vorschau';
const PREVIEW_TTL = 30 * 24 * 3600;
const DEMO_FAS = { clientmac: 'Vorschau', gatewayname: 'Vorschau' };
const DEMO_USER = { id: 'vorschau', name: 'Vorschau', firstName: 'Vorschau' };
const previewNote = '<p class="small">Vorschau – hier wird kein Gerät freigeschaltet. <a href="/vorschau-beenden">Vorschau beenden</a></p>';
const FAS_TTL = 15 * 60;            // so lange darf die Anmeldung dauern
const NETWORK = (env) => env.WLAN_NAME || 'NLS Büro';
const VALIDITY = (env) => env.WLAN_GUELTIG || '8 Stunden';   // nur Anzeige – die echte Dauer ist „sessiontimeout“ in openNDS

const FONT = Uint8Array.from(atob(NULL_FONT), (c) => c.charCodeAt(0));
const enc = new TextEncoder();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const SECURITY = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex, nofollow' };

// ───────────────────────── openNDS (FAS, Sicherheitsstufe 1) ─────────────────────────

/** Rohwert von ?fas= – „+“ aus Base64 bleibt erhalten (URLSearchParams würde ein Leerzeichen daraus machen). */
function rawFas(url) {
  for (const part of url.search.slice(1).split('&')) {
    if (part.startsWith('fas=')) return decodeURIComponent(part.slice(4)).replace(/ /g, '+');
  }
  return null;
}

/** openNDS schickt „key=value, key=value, …“ als Base64. */
export function parseFas(b64) {
  let text;
  try { text = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))); } catch { return null; }
  const out = {};
  for (const pair of text.split(', ')) {
    const i = pair.indexOf('=');
    if (i > 0) out[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  for (const k of ['originurl', 'gatewayname', 'gatewayurl']) if (out[k]) out[k] = dec(out[k]);
  // Nur Gateways im eigenen Netz – sonst wäre /verbinden eine offene Weiterleitung
  const privateGw = /^(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(:\d{1,5})?$/;
  if (!out.hid || !privateGw.test(out.gatewayaddress || '')) return null;
  if (!/^[\w-]+$/.test(out.authdir || 'opennds_auth')) return null;
  return out;
}

async function token(hid, env) {
  if (!env.FAS_KEY) throw new Error('FAS_KEY fehlt');
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(hid + env.FAS_KEY)));
}

// ───────────────────────── Seiten ─────────────────────────

const CSS = `@font-face{font-family:"Null";src:url(/assets/null.otf) format("opentype");font-display:swap;unicode-range:U+0020,U+0030-0039,U+0041-005A,U+0061-007A,U+00C0-00FF}
:root{--brand:#171616;--on-brand:#FEF8F8;--bg:#FEF8F8;--bg2:#F6EFED;--text:#171616;--muted:rgba(23,22,22,.72);--faint:rgba(23,22,22,.45);--glass:rgba(254,248,248,.6);--glass-strong:rgba(254,248,248,.8);--border:rgba(254,248,248,.85);--rim:rgba(255,255,255,.95);--rim-soft:rgba(255,255,255,.25);--shadow:0 20px 60px rgba(23,22,22,.13);--line:rgba(23,22,22,.08);--ok:#30D158;--warn:#FF9F0A;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--brand:#FEF8F8;--on-brand:#171616;--bg:#171616;--bg2:#0E0D0D;--text:#FEF8F8;--muted:rgba(254,248,248,.72);--faint:rgba(254,248,248,.45);--glass:rgba(254,248,248,.06);--glass-strong:rgba(254,248,248,.1);--border:rgba(254,248,248,.14);--rim:rgba(255,255,255,.35);--rim-soft:rgba(255,255,255,.06);--shadow:0 20px 60px rgba(0,0,0,.5);--line:rgba(254,248,248,.1);color-scheme:dark}.mark{box-shadow:0 0 0 1px rgba(254,248,248,.18),0 8px 20px rgba(0,0,0,.4)!important}}
*{box-sizing:border-box;margin:0;padding:0}
body{min-height:100dvh;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",system-ui,sans-serif;color:var(--text);background:linear-gradient(180deg,var(--bg),var(--bg2));-webkit-font-smoothing:antialiased;overflow-x:hidden;display:flex;flex-direction:column;align-items:center;padding:calc(28px + env(safe-area-inset-top)) 18px calc(28px + env(safe-area-inset-bottom))}
.blob{position:fixed;border-radius:50%;filter:blur(95px);pointer-events:none;z-index:0}.b1{width:560px;height:560px;background:var(--brand);opacity:.07;top:-200px;left:-180px}.b2{width:480px;height:480px;background:#6B5B4D;opacity:.14;bottom:-160px;right:-160px}
main{position:relative;z-index:1;width:100%;max-width:440px;display:flex;flex-direction:column;gap:14px}
.glass{position:relative;isolation:isolate;background:var(--glass);border:1px solid var(--border);border-radius:30px;backdrop-filter:blur(28px) saturate(175%);-webkit-backdrop-filter:blur(28px) saturate(175%);box-shadow:var(--shadow),inset 0 1px 0 var(--rim-soft)}
.glass::before{content:"";position:absolute;inset:-1px;z-index:-1;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(145deg,var(--rim),transparent 32%,transparent 68%,var(--rim-soft));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.wordmark{font-family:"Null",sans-serif;font-size:21px}.mark{width:44px;height:44px;border-radius:12px;box-shadow:0 8px 20px rgba(23,22,22,.22)}
.kicker{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:99px;background:var(--glass-strong);border:1px solid var(--border);font-size:12.5px;font-weight:700;color:var(--muted)}
.kicker i{width:7px;height:7px;border-radius:50%;background:var(--ok);box-shadow:0 0 10px var(--ok)}.kicker i.warn{background:var(--warn);box-shadow:0 0 10px var(--warn)}
h1{font-family:"Null",sans-serif;font-weight:400;font-size:clamp(40px,12vw,52px);line-height:1.02;margin:14px 0 10px}
h2{font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:0 0 10px}
.lead{font-size:16px;line-height:1.55;color:var(--muted)}.lead b{color:var(--text)}
.card{padding:20px}.rows>div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 2px;border-bottom:1px solid var(--line);font-size:15px}.rows>div:last-child{border-bottom:0}.rows span{color:var(--muted)}.rows b{font-weight:700;text-align:right}
.rules{list-style:none;display:flex;flex-direction:column;gap:12px}.rules li{display:flex;gap:12px;font-size:15px;line-height:1.45;color:var(--muted)}.rules li em{font-style:normal;flex:none;width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--glass-strong);border:1px solid var(--border);font-size:17px}.rules b{color:var(--text)}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.tile{display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 8px;border-radius:22px;text-decoration:none;color:var(--text);font-size:13px;font-weight:700;text-align:center;background:var(--glass-strong);border:1px solid var(--border)}.tile img{width:52px;height:52px;border-radius:13px;box-shadow:0 6px 16px rgba(23,22,22,.18)}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;width:100%;border:0;border-radius:99px;font:inherit;font-size:16px;font-weight:700;cursor:pointer;text-decoration:none;background:var(--brand);color:var(--on-brand);box-shadow:0 12px 30px rgba(23,22,22,.25),inset 0 1px 0 rgba(255,255,255,.18)}
.btn.ghost{background:var(--glass-strong);color:var(--text);border:1px solid var(--border);box-shadow:none}.btn:active{transform:scale(.98)}
.stack{display:flex;flex-direction:column;gap:10px}.small{font-size:12.5px;line-height:1.5;color:var(--faint);text-align:center}.small a{color:inherit}
.foot{font-family:"Null",sans-serif;font-size:15px;color:var(--faint);text-align:center;margin-top:10px}`;

function page(title, body, { status = 200, cookies = [] } = {}) {
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)} · NLS WLAN</title><meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#FEF8F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#171616" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" href="/assets/logo.png"><link rel="apple-touch-icon" href="/assets/logo.png"><style>${CSS}</style></head>
<body><div class="blob b1"></div><div class="blob b2"></div><main>
<div class="top"><span class="wordmark">Next Level Studios</span><img class="mark" src="/assets/logo.png" alt=""></div>
${body}
<div class="foot">Next Level Studios</div></main></body></html>`;
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SECURITY });
  for (const c of cookies) headers.append('set-cookie', c);
  return new Response(html, { status, headers });
}

const kicker = (text, warn) => `<span class="kicker"><i${warn ? ' class="warn"' : ''}></i>${esc(text)}</span>`;

const pages = {
  /** Gerät ist im WLAN, aber noch niemand angemeldet */
  signIn: (env, preview) => page('Anmelden', `<section>${kicker(`WLAN ${NETWORK(env)}`, true)}<h1>Ins WLAN nur mit NLS Konto.</h1>
<p class="lead">Dein Gerät ist mit <b>${esc(NETWORK(env))}</b> verbunden. Ins Internet geht es erst, wenn du dich anmeldest.</p></section>
<section class="glass card stack"><a class="btn" href="/auth/login">Mit NLS Konto anmelden</a>${preview ? '<a class="btn ghost" href="/vorschau-weiter">Vorschau: ohne Anmeldung weiter</a>' : ''}
<p class="small">Noch keinen Zugang? Nach der Anmeldung kannst du ihn im NLS Konto anfragen.</p></section>`),

  /** Angemeldet – Gerät freischalten */
  confirm: (env, user, fas, preview) => page('Freischalten', `<section>${kicker('Angemeldet')}<h1>Hallo ${esc(user.firstName || user.name)}.</h1>
<p class="lead">Ein Tippen noch, dann ist dieses Gerät für <b>${esc(VALIDITY(env))}</b> online.</p></section>
<section class="glass card"><h2>Dieses Gerät</h2><div class="rows">
<div><span>Netzwerk</span><b>${esc(NETWORK(env))}</b></div><div><span>Angemeldet als</span><b>${esc(user.name)}</b></div>
${fas.clientmac ? `<div><span>Geräteadresse</span><b>${esc(fas.clientmac)}</b></div>` : ''}</div></section>
<form method="post" action="/verbinden" class="stack"><button class="btn" type="submit">Gerät freischalten</button>
<a class="btn ghost" href="/auth/logout">Anderes Konto</a></form>
<p class="small">Mit der Freischaltung akzeptierst du die Hausregeln des NLS-WLANs. Alle Freischaltungen werden mit deinem Namen protokolliert.</p>${preview ? previewNote : ''}`),

  /** Seite außerhalb des Büro-WLANs aufgerufen (openNDS hat kein Gerät geschickt) */
  notInWifi: (env) => page('Nur im Büro-WLAN', `<section>${kicker('Nicht im NLS-WLAN', true)}<h1>Diese Seite gibt es nur im Büro.</h1>
<p class="lead">Hier schaltest du dein Gerät für das WLAN <b>${esc(NETWORK(env))}</b> frei. Du bist gerade nicht damit verbunden – darum gibt es hier nichts zu tun.</p></section>
<section class="glass card"><h2>Im Büro?</h2><ul class="rules">
<li><em>📶</em><span><b>Mit „${esc(NETWORK(env))}“ verbinden.</b> Die Anmeldeseite öffnet sich dann von selbst.</span></li>
<li><em>🌐</em><span><b>Öffnet sie sich nicht?</b> Im Browser eine beliebige Seite aufrufen, z.&nbsp;B. <b>neverssl.com</b>.</span></li>
<li><em>👤</em><span><b>Zugang mit NLS Konto.</b> Freigeschaltet wird, wer im NLS Konto Zugriff auf das WLAN hat.</span></li></ul></section>
<a class="btn ghost" href="https://nextlvlstudios.de/">Zu nextlvlstudios.de</a>`),

  notReady: () => page('Noch nicht bereit', `<section>${kicker('Einrichtung', true)}<h1>Gleich geht’s los.</h1>
<p class="lead">Das NLS-WLAN wird gerade eingerichtet. Bitte versuche es später noch einmal.</p></section>`, { status: 503 }),

  expired: (env) => page('Abgelaufen', `<section>${kicker('Neu starten', true)}<h1>Das hat zu lange gedauert.</h1>
<p class="lead">Aus Sicherheitsgründen muss die Freischaltung innerhalb von 15 Minuten passieren. Trenne das WLAN kurz und verbinde dich neu – oder öffne <b>neverssl.com</b>.</p></section>`, { status: 400 }),

  online: (env, user, preview) => page('Online', `<section>${kicker(`Verbunden mit ${NETWORK(env)}`)}<h1>Du bist online.</h1>
<p class="lead">Viel Spaß! Bitte halte dich an die drei Hausregeln.</p></section>
<section class="glass card"><h2>Dein Zugang</h2><div class="rows">
<div><span>Netzwerk</span><b>${esc(NETWORK(env))}</b></div>${user ? `<div><span>Angemeldet als</span><b>${esc(user.name)}</b></div>` : ''}
<div><span>Gültig für</span><b>${esc(VALIDITY(env))}</b></div></div></section>
<section class="glass card"><h2>Hausregeln</h2><ul class="rules">
<li><em>⚖️</em><span><b>Nichts Illegales.</b> Kein Filesharing, keine verbotenen Inhalte – du surfst über unseren Anschluss.</span></li>
<li><em>🔒</em><span><b>Dein Zugang ist persönlich.</b> Freigeschaltet wird nur dein Gerät – bitte keine Zugänge weitergeben.</span></li>
<li><em>🌱</em><span><b>Fair teilen.</b> Große Downloads und Updates bitte zu Hause.</span></li></ul></section>
<section class="glass card"><h2>Gleich ausprobieren</h2><div class="tiles">
<a class="tile" href="https://radio.nextlvlstudios.de/"><img src="https://nextlvlstudios.de/assets/apps/radio.png" alt="">Radio</a>
<a class="tile" href="https://my.nextlvlstudios.de/"><img src="https://nextlvlstudios.de/assets/apps/mynls.png" alt="">My NLS</a>
<a class="tile" href="https://unterwegs.nextlvlstudios.de/"><img src="https://nextlvlstudios.de/assets/apps/unterwegs.png" alt="">Unterwegs</a></div></section>
<a class="btn" href="https://nextlvlstudios.de/">Weiter zu nextlvlstudios.de</a>${preview ? previewNote : ''}`),

  // für auth.mjs
  error: (title, text, cookies) => page(title, `<section>${kicker('Anmeldung', true)}<h1>${esc(title)}</h1><p class="lead">${esc(text)}</p></section>
<a class="btn" href="/auth/login">Erneut anmelden</a>`, { status: 400, cookies }),
  noAccess: (email, cookies) => page('Kein Zugang', `<section>${kicker('Kein Zugang', true)}<h1>Noch nicht freigeschaltet.</h1>
<p class="lead">${email ? `Das Konto <b>${esc(email)}</b> ist` : 'Dein NLS Konto ist'} noch nicht fürs NLS-WLAN freigegeben. Frag den Zugang im NLS Konto an.</p></section>
<div class="stack"><a class="btn" href="${esc(portalUrl({}))}/apps/wlan">Zugang anfragen</a><a class="btn ghost" href="/auth/login">Erneut prüfen</a></div>`, { status: 403, cookies }),
  signedOut: (cookies) => new Response(null, { status: 302, headers: (() => { const h = new Headers({ location: '/', 'cache-control': 'no-store' }); for (const c of cookies) h.append('set-cookie', c); return h; })() }),
};

// ───────────────────────── Ablauf ─────────────────────────

const setCookie = (env, name, value, maxAge) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${ORIGIN(env).startsWith('https://') ? '; Secure' : ''}`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/assets/null.otf') return new Response(FONT, { headers: { 'content-type': 'font/otf', 'cache-control': 'public, max-age=31536000, immutable' } });
    if (url.pathname === '/assets/logo.png') return new Response(logo, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });

    // openNDS kann das Gerät per http schicken – Anmeldung immer über https
    if (url.protocol === 'http:' && ORIGIN(env).startsWith('https://')) return Response.redirect(ORIGIN(env) + url.pathname + url.search, 302);

    if (url.pathname.startsWith('/auth/') && !env.SESSION_SECRET) return pages.notReady();
    // Privater Vorschau-Link
    if (env.PREVIEW_PATH && url.pathname.replace(/\/$/, '') === '/' + env.PREVIEW_PATH) {
      const token = await seal(env, { p: 1, exp: Math.floor(Date.now() / 1000) + PREVIEW_TTL });
      return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': setCookie(env, PREVIEW_COOKIE, token, PREVIEW_TTL), 'cache-control': 'no-store', ...SECURITY } });
    }
    if (url.pathname === '/vorschau-beenden') {
      return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': setCookie(env, PREVIEW_COOKIE, '', 0), 'cache-control': 'no-store' } });
    }
    const preview = env.PREVIEW_PATH ? !!(await open(env, cookie(request, PREVIEW_COOKIE)).catch(() => null)) : false;

    const authRes = await auth.handle(request, env, url, pages);
    if (authRes) return authRes;
    const user = await auth.user(request, env);

    if (url.pathname === '/online') return user || preview ? pages.online(env, user || DEMO_USER, preview) : pages.notInWifi(env);
    if (url.pathname === '/vorschau-weiter' && preview) return pages.confirm(env, user || DEMO_USER, DEMO_FAS, true);

    if (url.pathname === '/verbinden') {
      if (request.method !== 'POST') return Response.redirect(ORIGIN(env) + '/', 302);
      const held = await open(env, cookie(request, FAS_COOKIE));
      const fas = held && parseFas(held.f);
      if (!fas && preview) return Response.redirect(ORIGIN(env) + '/online', 303);
      if (!fas) return pages.expired(env);
      if (!user) return pages.signIn(env);
      if (!env.FAS_KEY) return pages.notReady();
      const tok = await token(fas.hid, env);
      console.log(JSON.stringify({ event: 'wlan_freigabe', user: user.id, name: user.name, clientmac: fas.clientmac, clientip: fas.clientip, gateway: fas.gatewayname, at: new Date().toISOString() }));
      const target = `http://${fas.gatewayaddress}/${fas.authdir || 'opennds_auth'}/?tok=${tok}&redir=${encodeURIComponent(ORIGIN(env) + '/online')}`;
      const headers = new Headers({ location: target, 'cache-control': 'no-store' });
      headers.append('set-cookie', setCookie(env, FAS_COOKIE, '', 0));
      return new Response(null, { status: 302, headers });
    }

    if (url.pathname === '/') {
      // Neues Gerät von openNDS: Daten kurz merken (signiert), dann aufräumen (URL ohne ?fas=)
      const fasRaw = rawFas(url);
      if (fasRaw) {
        if (!parseFas(fasRaw)) return pages.notInWifi(env);
        const held = await seal(env, { f: fasRaw, exp: Math.floor(Date.now() / 1000) + FAS_TTL });
        return new Response(null, { status: 302, headers: { location: '/', 'set-cookie': setCookie(env, FAS_COOKIE, held, FAS_TTL), 'cache-control': 'no-store' } });
      }
      const held = await open(env, cookie(request, FAS_COOKIE));
      const fas = held && parseFas(held.f);
      if (!fas && preview) return user ? pages.confirm(env, user, DEMO_FAS, true) : pages.signIn(env, true);
      if (!fas) return pages.notInWifi(env);
      return user ? pages.confirm(env, user, fas) : pages.signIn(env);
    }

    return Response.redirect(ORIGIN(env) + '/', 302);
  },
};
