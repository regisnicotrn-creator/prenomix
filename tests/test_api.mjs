// Test de l'API des comptes avec une base SQLite locale qui imite D1. Lancer : node tests/test_api.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../functions/schema.sql', import.meta.url), 'utf8'));
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  run: async () => { sqlite.prepare(sql).run(...args); return {}; },
  first: async () => sqlite.prepare(sql).get(...args) || null,
  all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
});
const DB = { prepare: (s) => stmt(s), batch: async (list) => { for (const s of list) await s.run(); } };
const { onRequest } = await import('../functions/api/[[route]].js');
const env = { DB, DEV_ECHO_LINK: '1', GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com' };
const ORIGIN = 'https://www.prenomix.fr';
let cookie = '';
async function call(path, { method = 'GET', body, headers = {}, csrf = true } = {}) {
  const h = { 'content-type': 'application/json', origin: ORIGIN, 'cf-connecting-ip': '1.2.3.4', ...headers };
  if (method !== 'GET' && csrf) h['x-px'] = '1';
  if (cookie) h.cookie = cookie;
  const res = await onRequest({ request: new Request(ORIGIN + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env });
  const sc = res.headers.get('set-cookie'); if (sc) cookie = sc.startsWith('__Host-px_s=;') || /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
  return { status: res.status, body: await res.json(), headers: res.headers, setCookie: sc };
}
let n = 0; const ok = (m) => console.log('ok', ++n, m);

// 1. protections
let r = await call('/api/auth/email', { method: 'POST', body: { email: 'a@b.fr' }, csrf: false }); assert.equal(r.status, 403); ok('CSRF : refus sans en-tête');
r = await call('/api/auth/email', { method: 'POST', body: { email: 'a@b.fr' }, headers: { origin: 'https://evil.example' } }); assert.equal(r.status, 403); ok('origine étrangère refusée');
r = await call('/api/auth/email', { method: 'POST', body: { email: 'pas-un-mail' } }); assert.equal(r.status, 400); ok('e-mail invalide refusé');
r = await call('/api/me'); assert.equal(r.status, 401); ok('/me sans session = 401');
r = await call('/api/data'); assert.equal(r.status, 401); ok('/data sans session = 401');
r = await call('/api/auth/email', { method: 'POST', body: { email: 'robot@x.fr', website: 'http://spam' } }); assert.deepEqual(r.body, { ok: true }); assert.equal(sqlite.prepare("select count(*) c from users where email='robot@x.fr'").get().c, 0); ok('champ-piège : aucun compte créé');

// 2. inscription par e-mail + confirmation
r = await call('/api/auth/email', { method: 'POST', body: { email: 'Marie@Example.fr ' } }); assert.equal(r.status, 200); assert.ok(r.body.dev_link.includes('/mon-espace/?login=')); ok('lien de connexion émis');
const token = new URL(r.body.dev_link).searchParams.get('login');
assert.equal(sqlite.prepare("select email_verified v from users where email='marie@example.fr'").get().v, 0); ok('e-mail non vérifié avant clic');
assert.ok(!sqlite.prepare('select hash from login_tokens').all().some((x) => x.hash === token)); ok('jeton stocké haché');
r = await call('/api/auth/verify', { method: 'POST', body: { t: 'faux' } }); assert.equal(r.status, 400); ok('mauvais jeton refusé');
r = await call('/api/auth/verify', { method: 'POST', body: { t: token } }); assert.equal(r.status, 200); assert.equal(r.body.email, 'marie@example.fr');
assert.match(r.setCookie, /HttpOnly/); assert.match(r.setCookie, /Secure/); assert.match(r.setCookie, /SameSite=Lax/); assert.match(r.setCookie, /^__Host-px_s=/); ok('session créée, cookie HttpOnly/Secure/SameSite');
assert.equal(sqlite.prepare("select email_verified v from users where email='marie@example.fr'").get().v, 1); ok('e-mail vérifié après clic');
const goodCookie = cookie;
cookie = ''; r = await call('/api/auth/verify', { method: 'POST', body: { t: token } }); assert.equal(r.status, 400); ok('jeton à usage unique');
cookie = goodCookie;
r = await call('/api/me'); assert.equal(r.status, 200); assert.equal(r.body.email, 'marie@example.fr'); ok('/me renvoie le compte');

// 3. données
r = await call('/api/data'); assert.equal(r.body.data, null); ok('pas de données au départ');
r = await call('/api/data', { method: 'PUT', body: { data: { 'px:favs': ['camille', 'leo'], 'px:archive': [{ id: 'a1', label: 'test' }], 'px:evil': 'x' } } }); assert.equal(r.status, 200); ok('données enregistrées');
r = await call('/api/data'); assert.deepEqual(r.body.data['px:favs'], ['camille', 'leo']); assert.equal(r.body.data['px:evil'], undefined); ok('lecture + clés inconnues retirées');
r = await call('/api/data', { method: 'PUT', body: { data: { 'px:favs': 'x'.repeat(300000) } } }); assert.equal(r.status, 400); ok('taille limitée');
r = await call('/api/data', { method: 'PUT', body: { data: [1] } }); assert.equal(r.status, 400); ok('format invalide refusé');

// 4. Google (réponse simulée de Google)
const realFetch = globalThis.fetch; let tokeninfo;
globalThis.fetch = async (u) => { if (String(u).startsWith('https://oauth2.googleapis.com/tokeninfo')) return new Response(JSON.stringify(tokeninfo), { status: tokeninfo ? 200 : 400 }); return realFetch(u); };
cookie = '';
tokeninfo = { iss: 'https://accounts.google.com', aud: 'cid.apps.googleusercontent.com', exp: String(Math.floor(Date.now() / 1000) + 600), email: 'Paul@gmail.com', email_verified: 'true', sub: '1234' };
r = await call('/api/auth/google', { method: 'POST', body: { credential: 'jwt' } }); assert.equal(r.status, 200); assert.equal(r.body.email, 'paul@gmail.com'); ok('connexion Google valide');
cookie = ''; tokeninfo.aud = 'autre'; r = await call('/api/auth/google', { method: 'POST', body: { credential: 'jwt' } }); assert.equal(r.status, 401); ok('Google : mauvaise audience refusée');
tokeninfo.aud = 'cid.apps.googleusercontent.com'; tokeninfo.email_verified = 'false'; r = await call('/api/auth/google', { method: 'POST', body: { credential: 'jwt' } }); assert.equal(r.status, 401); ok('Google : e-mail non vérifié refusé');
tokeninfo.email_verified = 'true'; tokeninfo.email = 'marie@example.fr'; tokeninfo.sub = '999'; r = await call('/api/auth/google', { method: 'POST', body: { credential: 'jwt' } }); assert.equal(r.status, 200);
assert.equal(sqlite.prepare("select count(*) c from users where email='marie@example.fr'").get().c, 1); ok('Google : rattaché au compte e-mail existant');
r = await call('/api/data'); assert.deepEqual(r.body.data['px:favs'], ['camille', 'leo']); ok('mêmes données retrouvées via Google');
globalThis.fetch = realFetch;

// 5. déconnexion et suppression
r = await call('/api/logout', { method: 'POST', body: {} }); assert.equal(r.status, 200); assert.equal(cookie, ''); ok('déconnexion');
r = await call('/api/me'); assert.equal(r.status, 401); ok('session invalide après déconnexion');
r = await call('/api/auth/email', { method: 'POST', body: { email: 'marie@example.fr' } }); const t2 = new URL(r.body.dev_link).searchParams.get('login');
r = await call('/api/auth/verify', { method: 'POST', body: { t: t2 } });
r = await call('/api/account/delete', { method: 'POST', body: {} }); assert.equal(r.status, 400); ok('suppression : confirmation exigée');
r = await call('/api/account/delete', { method: 'POST', body: { confirm: 'SUPPRIMER' } }); assert.equal(r.status, 200); ok('compte supprimé');
assert.equal(sqlite.prepare("select count(*) c from users where email='marie@example.fr'").get().c, 0);
assert.equal(sqlite.prepare('select count(*) c from user_data').get().c, 0);
assert.equal(sqlite.prepare('select count(*) c from sessions where user_id not in (select id from users)').get().c, 0); ok('plus aucune donnée liée');
// 6. limitation de débit
let last; for (let i = 0; i < 6; i++) last = await call('/api/auth/email', { method: 'POST', body: { email: 'spam@x.fr' } });
assert.ok(sqlite.prepare("select count(*) c from login_tokens where user_id=(select id from users where email='spam@x.fr')").get().c <= 4); ok('max 4 liens par heure et par e-mail');
console.log('\nTOUT PASSE :', n, 'vérifications');
