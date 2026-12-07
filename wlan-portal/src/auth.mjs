// Anmeldung mit dem NLS Konto – übernommen aus nls-unterseiten (radio-auth.mjs) (OAuth 2 + PKCE über login.nextlvlstudios.de).
//
//   /auth/login     → weiter zum Portal (Client „radio“)
//   /auth/callback  → Code gegen Tokens tauschen (serverseitig), Zugriff prüft das Portal,
//                     danach eigene, signierte Sitzung (Cookie, 12 h). Die Portal-Tokens werden sofort widerrufen.
//   /auth/logout    → Sitzung beenden
//
// Ist die Sitzung abgelaufen, reicht ein Klick: Mit offener Portal-Sitzung kommt man ohne erneute
// Passworteingabe zurück – und das Portal prüft dabei jedes Mal, ob Radio noch freigegeben ist.
// Benötigt das Secret SESSION_SECRET (npx wrangler secret put SESSION_SECRET), mindestens 32 Zeichen.

const SESSION_TTL = 12 * 3600;
const LOGIN_TTL = 10 * 60;

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const random = (n = 32) => b64u(crypto.getRandomValues(new Uint8Array(n)));

export const portalUrl = (env) => (env.PORTAL_URL || 'https://login.nextlvlstudios.de').replace(/\/$/, '');

async function hmacKey(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error('SESSION_SECRET fehlt');
  return crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function seal(env, data) {
  const body = b64u(enc.encode(JSON.stringify(data)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body));
  return `${body}.${b64u(sig)}`;
}

export async function open(env, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), fromB64u(sig), enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(dec.decode(fromB64u(body)));
    return data.exp > Date.now() / 1000 ? data : null;
  } catch {
    return null;
  }
}

export function cookie(request, name) {
  for (const part of (request.headers.get('cookie') || '').split(/;\s*/)) {
    const i = part.indexOf('=');
    if (part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

/** Portal aufrufen – per Service Binding (Cloudflare) oder direkt über die Adresse. */
function portalFetch(env, path, init) {
  const url = portalUrl(env) + path;
  return env.PORTAL ? env.PORTAL.fetch(new Request(url, init)) : fetch(url, init);
}

const redirect = (location, cookies = []) => {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const c of cookies) headers.append('set-cookie', c);
  return new Response(null, { status: 302, headers });
};

/**
 * Anmeldung für eine Unterseite. `clientId` = App im Portal (apps.json), `origin` = eigene Adresse,
 * `cookie` = Name des Sitzungs-Cookies. Die Sitzung gilt nur für genau diese App (Feld `c`).
 */
export function createAuth({ clientId, origin, cookie: sessionCookie }) {
  const loginCookie = `${sessionCookie}_login`;
  const ownOrigin = (env) => origin(env).replace(/\/$/, '');
  const setCookie = (env, name, value, maxAge) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${ownOrigin(env).startsWith('https://') ? '; Secure' : ''}`;

  /** Angemeldete Person ({id, name, firstName}) oder null. */
  async function user(request, env) {
    const data = await open(env, cookie(request, sessionCookie)).catch(() => null);
    if (!data || (data.c && data.c !== clientId) || !data.c) return null;
    return { id: data.u, name: data.n, firstName: String(data.n || '').split(' ')[0] };
  }

  async function handle(request, env, url, pages) {
    return handleAuthFor({ clientId, ownOrigin, setCookie, sessionCookie, loginCookie }, request, env, url, pages);
  }
  return { user, handle, logoutCookie: (env) => setCookie(env, sessionCookie, '', 0) };
}


/**
 * Bearbeitet /auth/*. Liefert eine Response oder null (kein Anmelde-Pfad).
 * `pages`: { error(title, text) → Response, noAccess(email) → Response, signedOut() → Response }
 */
async function handleAuthFor({ clientId: CLIENT_ID, ownOrigin, setCookie, sessionCookie: SESSION_COOKIE, loginCookie: LOGIN_COOKIE }, request, env, url, pages) {
  if (!url.pathname.startsWith('/auth/')) return null;

  if (url.pathname === '/auth/login') {
    const state = random(18), verifier = random(32);
    const challenge = b64u(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
    const login = await seal(env, { s: state, v: verifier, exp: Math.floor(Date.now() / 1000) + LOGIN_TTL });
    const target = new URL(portalUrl(env) + '/oauth/authorize');
    target.search = new URLSearchParams({
      client_id: CLIENT_ID, redirect_uri: `${ownOrigin(env)}/auth/callback`, response_type: 'code',
      code_challenge: challenge, code_challenge_method: 'S256', state,
    }).toString();
    return redirect(target.toString(), [setCookie(env, LOGIN_COOKIE, login, LOGIN_TTL)]);
  }

  if (url.pathname === '/auth/callback') {
    const login = await open(env, cookie(request, LOGIN_COOKIE));
    const clearLogin = setCookie(env, LOGIN_COOKIE, '', 0);
    const q = url.searchParams;
    if (!login || q.get('state') !== login.s) return pages.error('Anmeldung abgelaufen', 'Bitte starte die Anmeldung noch einmal.', [clearLogin]);
    if (q.get('error') === 'access_denied') return pages.noAccess(q.get('email'), [clearLogin]);
    if (q.get('error') || !q.get('code')) return pages.error('Anmeldung nicht möglich', q.get('error_description') || 'Das NLS Konto hat die Anmeldung abgelehnt.', [clearLogin]);

    let data;
    try {
      const res = await portalFetch(env, '/oauth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ grant_type: 'authorization_code', client_id: CLIENT_ID, code: q.get('code'),
          code_verifier: login.v, redirect_uri: `${ownOrigin(env)}/auth/callback` }),
      });
      data = await res.json().catch(() => ({}));
      if (res.status === 403) return pages.noAccess(null, [clearLogin]);
      if (!res.ok || !data.user) return pages.error('Anmeldung nicht möglich', data.error_description || 'Bitte versuche es gleich noch einmal.', [clearLogin]);
    } catch {
      return pages.error('NLS Konto nicht erreichbar', 'Bitte versuche es in einem Moment noch einmal.', [clearLogin]);
    }
    // Im Browser braucht es keine App-Tokens – sofort wieder abgeben (taucht nicht als „angemeldete App“ auf)
    if (data.refresh_token) {
      await portalFetch(env, '/oauth/revoke', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: data.refresh_token, client_id: CLIENT_ID }) }).catch(() => {});
    }
    const session = await seal(env, { u: data.user.id, n: data.user.name, c: CLIENT_ID, exp: Math.floor(Date.now() / 1000) + SESSION_TTL });
    return redirect('/', [clearLogin, setCookie(env, SESSION_COOKIE, session, SESSION_TTL)]);
  }

  if (url.pathname === '/auth/logout') {
    return pages.signedOut([setCookie(env, SESSION_COOKIE, '', 0)]);
  }

  return null;
}

