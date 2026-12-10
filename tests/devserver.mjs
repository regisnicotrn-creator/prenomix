// Serveur local de test : sert dist/ et branche l'API /api/* sur une base SQLite qui imite D1.
import { DatabaseSync } from 'node:sqlite';
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve('dist'), port = +(process.argv[2] || 8788);
const sqlite = new DatabaseSync(':memory:'); sqlite.exec(readFileSync('functions/schema.sql', 'utf8'));
const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), run: async () => { sqlite.prepare(sql).run(...a); return {}; }, first: async () => sqlite.prepare(sql).get(...a) || null, all: async () => ({ results: sqlite.prepare(sql).all(...a) }) });
const DB = { prepare: (s) => stmt(s), batch: async (l) => { for (const s of l) await s.run(); } };
const { onRequest } = await import('../functions/api/[[route]].js');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost:' + port);
  if (u.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const request = new Request('http://localhost:' + port + req.url, { method: req.method, headers: { ...req.headers, 'cf-connecting-ip': '9.9.9.9' }, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const r = await onRequest({ request, env: { DB, DEV_ECHO_LINK: '1', GOOGLE_CLIENT_ID: '' } });
    const h = {}; r.headers.forEach((v, k) => h[k] = v); const sc = r.headers.get('set-cookie'); if (sc) h['set-cookie'] = sc.replace('__Host-', '__Host-');
    res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = path.join(root, decodeURIComponent(u.pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); res.end('404'); return; }
  const csp = (readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/) || [])[1] || '';
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'content-security-policy': csp.replace('; upgrade-insecure-requests', '') }); res.end(readFileSync(p));
}).listen(port, () => console.log('http://localhost:' + port));
