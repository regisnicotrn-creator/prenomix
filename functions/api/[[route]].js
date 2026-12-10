/* Prénomix – API des comptes (Cloudflare Pages Functions + D1).
   Routes : POST /api/auth/email · POST /api/auth/verify · POST /api/auth/google · GET /api/me
            GET|PUT /api/data · POST /api/logout · POST /api/account/delete
   Sécurité : connexion sans mot de passe (lien à usage unique, 15 min), jetons et sessions stockés
   hachés (SHA-256), cookie HttpOnly + Secure + SameSite=Lax, en-tête anti-CSRF obligatoire,
   limitation de débit, aucune fuite sur l'existence d'un compte. */

const DAY = 86400, SESSION_TTL = 30 * DAY, TOKEN_TTL = 15 * 60, MAX_DATA = 256 * 1024;
const COOKIE = '__Host-px_s';
const enc = new TextEncoder();

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(s) { return b64url(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
const now = () => Math.floor(Date.now() / 1000);

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}
const bad = (code, status = 400) => json({ error: code }, status);

function cookieOf(req, name) {
  const c = req.headers.get('cookie') || ''; for (const part of c.split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim(); } return null;
}
const setCookie = (v, maxAge) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

/* Origine : la requête doit venir de notre propre site (défense en plus du jeton CSRF). */
function sameOrigin(req) {
  const o = req.headers.get('origin'); if (!o) return true;
  try { return new URL(o).host === new URL(req.url).host; } catch (e) { return false; }
}

async function limit(db, key, max, windowSec) {
  const win = Math.floor(now() / windowSec);
  await db.prepare('INSERT INTO rate (k, win, n) VALUES (?, ?, 1) ON CONFLICT(k, win) DO UPDATE SET n = n + 1').bind(key, win).run();
  const r = await db.prepare('SELECT n FROM rate WHERE k = ? AND win = ?').bind(key, win).first();
  if (Math.random() < 0.02) await db.prepare('DELETE FROM rate WHERE win < ?').bind(win - 2).run().catch(() => {});
  return (r ? r.n : 1) <= max;
}

async function newSession(db, userId) {
  const raw = rand(32), t = now();
  await db.prepare('INSERT INTO sessions (hash, user_id, expires, created_at) VALUES (?, ?, ?, ?)').bind(await sha256(raw), userId, t + SESSION_TTL, t).run();
  await db.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(t, userId).run();
  return raw;
}
async function sessionUser(db, req) {
  const raw = cookieOf(req, COOKIE); if (!raw) return null;
  const h = await sha256(raw), t = now();
  const r = await db.prepare('SELECT u.id, u.email, u.email_verified FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?').bind(h, t).first();
  return r || null;
}

async function sendLoginMail(env, email, link) {
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1c1b2e"><h2 style="margin:0 0 12px">Bienvenue sur Prénomix</h2><p>Touchez le bouton pour confirmer votre adresse et vous connecter. Le lien est valable 15 minutes et ne sert qu’une fois.</p><p><a href="${link}" style="display:inline-block;background:#6c4cf1;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-weight:bold">Me connecter</a></p><p style="font-size:13px;color:#55536d">Si vous n’avez rien demandé, ignorez ce message : aucun compte ne sera utilisé.</p></div>`;
  const text = `Bienvenue sur Prénomix.\n\nPour confirmer votre adresse et vous connecter (valable 15 minutes, usage unique) :\n${link}\n\nSi vous n’avez rien demandé, ignorez ce message.`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Prénomix <connexion@prenomix.fr>', to: [email], subject: 'Votre lien de connexion Prénomix', html, text })
  });
  if (!res.ok) throw new Error('mail ' + res.status);
}

async function readJson(req) {
  const ct = req.headers.get('content-type') || ''; if (!ct.includes('application/json')) return null;
  try { const t = await req.text(); if (t.length > MAX_DATA + 4096) return null; return JSON.parse(t); } catch (e) { return null; }
}

/* On ne garde que les clés « px:* » connues, et uniquement des données JSON de taille raisonnable. */
const ALLOWED = new Set(['px:favs', 'px:lists', 'px:searches', 'px:quiz', 'px:game', 'px:duo', 'px:made', 'px:duel', 'px:archive']);
function cleanData(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const out = {}; for (const k of Object.keys(obj)) if (ALLOWED.has(k)) out[k] = obj[k];
  const s = JSON.stringify(out); return s.length > MAX_DATA ? null : s;
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url), path = url.pathname.replace(/\/+$/, ''), method = request.method;
  const db = env.DB; if (!db) return bad('not_configured', 503);
  if (method !== 'GET' && method !== 'HEAD') {
    if (request.headers.get('x-px') !== '1' || !sameOrigin(request)) return bad('forbidden', 403);
  }
  const ip = request.headers.get('cf-connecting-ip') || 'x';

  try {
    /* ---- connexion / inscription par e-mail ---- */
    if (path === '/api/auth/email' && method === 'POST') {
      const b = await readJson(request); if (!b) return bad('bad_request');
      if (b.website) return json({ ok: true });                         // champ-piège pour les robots
      const email = String(b.email || '').trim().toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 254) return bad('invalid_email');
      if (!(await limit(db, 'ip:' + await sha256(ip), 10, 3600))) return bad('too_many', 429);
      if (!(await limit(db, 'em:' + await sha256(email), 4, 3600))) return json({ ok: true }); // pas de fuite, pas de spam
      let u = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (!u) { const id = crypto.randomUUID(); await db.prepare('INSERT INTO users (id, email, email_verified, created_at) VALUES (?, ?, 0, ?)').bind(id, email, now()).run(); u = { id }; }
      const raw = rand(32), t = now();
      await db.prepare('INSERT INTO login_tokens (hash, user_id, expires, used, created_at) VALUES (?, ?, ?, 0, ?)').bind(await sha256(raw), u.id, t + TOKEN_TTL, t).run();
      const link = `${url.origin}/mon-espace/?login=${raw}`;
      if (env.DEV_ECHO_LINK === '1') return json({ ok: true, dev_link: link });
      if (!env.RESEND_API_KEY) return bad('mail_not_configured', 503);
      await sendLoginMail(env, email, link);
      return json({ ok: true });
    }
    if (path === '/api/auth/verify' && method === 'POST') {
      const b = await readJson(request); if (!b || typeof b.t !== 'string' || b.t.length > 100) return bad('bad_request');
      if (!(await limit(db, 'vf:' + await sha256(ip), 30, 3600))) return bad('too_many', 429);
      const h = await sha256(b.t), t = now();
      const r = await db.prepare('UPDATE login_tokens SET used = 1 WHERE hash = ? AND used = 0 AND expires > ? RETURNING user_id').bind(h, t).first();
      if (!r) return bad('invalid_or_expired', 400);
      await db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(r.user_id).run();
      const raw = await newSession(db, r.user_id);
      const u = await db.prepare('SELECT email FROM users WHERE id = ?').bind(r.user_id).first();
      return json({ ok: true, email: u.email }, 200, { 'set-cookie': setCookie(raw, SESSION_TTL) });
    }
    /* ---- Google Identity Services : on vérifie le jeton auprès de Google ---- */
    if (path === '/api/auth/google' && method === 'POST') {
      if (!env.GOOGLE_CLIENT_ID) return bad('google_not_configured', 503);
      const b = await readJson(request); if (!b || typeof b.credential !== 'string' || b.credential.length > 4000) return bad('bad_request');
      if (!(await limit(db, 'go:' + await sha256(ip), 20, 3600))) return bad('too_many', 429);
      const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(b.credential));
      if (!r.ok) return bad('invalid_token', 401);
      const g = await r.json();
      const okIss = g.iss === 'accounts.google.com' || g.iss === 'https://accounts.google.com';
      if (g.aud !== env.GOOGLE_CLIENT_ID || !okIss || Number(g.exp) < now() || String(g.email_verified) !== 'true' || !g.sub || !g.email) return bad('invalid_token', 401);
      const email = String(g.email).toLowerCase();
      let u = await db.prepare('SELECT id FROM users WHERE google_sub = ?').bind(g.sub).first();
      if (!u) u = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (u) await db.prepare('UPDATE users SET google_sub = ?, email_verified = 1 WHERE id = ?').bind(g.sub, u.id).run();
      else { const id = crypto.randomUUID(); await db.prepare('INSERT INTO users (id, email, email_verified, google_sub, created_at) VALUES (?, ?, 1, ?, ?)').bind(id, email, g.sub, now()).run(); u = { id }; }
      const raw = await newSession(db, u.id);
      return json({ ok: true, email }, 200, { 'set-cookie': setCookie(raw, SESSION_TTL) });
    }
    /* ---- à partir d'ici : session obligatoire ---- */
    const user = await sessionUser(db, request);
    if (path === '/api/me' && method === 'GET') return user ? json({ email: user.email, verified: !!user.email_verified }) : bad('unauthorized', 401);
    if (!user) return bad('unauthorized', 401);

    if (path === '/api/data' && method === 'GET') {
      const r = await db.prepare('SELECT json, updated_at FROM user_data WHERE user_id = ?').bind(user.id).first();
      return json({ data: r ? JSON.parse(r.json) : null, updated_at: r ? r.updated_at : 0 });
    }
    if (path === '/api/data' && method === 'PUT') {
      const b = await readJson(request); const s = b && cleanData(b.data); if (!s) return bad('invalid_data');
      if (!(await limit(db, 'wr:' + user.id, 120, 3600))) return bad('too_many', 429);
      const t = now();
      await db.prepare('INSERT INTO user_data (user_id, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at').bind(user.id, s, t).run();
      return json({ ok: true, updated_at: t });
    }
    if (path === '/api/logout' && method === 'POST') {
      const raw = cookieOf(request, COOKIE); if (raw) await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha256(raw)).run();
      return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) });
    }
    if (path === '/api/account/delete' && method === 'POST') {
      const b = await readJson(request); if (!b || b.confirm !== 'SUPPRIMER') return bad('confirmation_required');
      await db.batch([
        db.prepare('DELETE FROM user_data WHERE user_id = ?').bind(user.id),
        db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
        db.prepare('DELETE FROM login_tokens WHERE user_id = ?').bind(user.id),
        db.prepare('DELETE FROM users WHERE id = ?').bind(user.id)
      ]);
      return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) });
    }
    return bad('not_found', 404);
  } catch (e) {
    return json({ error: 'server_error' }, 500);
  }
}
