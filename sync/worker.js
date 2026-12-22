// ClauserGo trip storage: a Cloudflare Worker with one D1 table (schema.sql), bound as DB.
// It only ever sees scrambled data. The trip's key stays in the part of the link after "#", which browsers don't send.
//   GET    /v1/t/:id?rev=N         -> 200 {rev,blob}, or 204 when N is still current
//   PUT    /v1/t/:id {rev,blob}    -> 200 {rev}. rev is the version the change was based on (0 = new). 409 if someone saved first
//   DELETE /v1/t/:id               -> 200. The link stops working for everyone and the data is erased
// Every call carries "Authorization: Bearer <token>", worked out from the link. Only a hash of it is stored.
const ORIGINS = ['https://jclauser.github.io'];
const MAX_BLOB = 700000; // characters; D1 rows stop at 2 MB
const MAX_NEW_PER_DAY = 100;
const MAX_TRIPS = 2000;
const DAY = 864e5;

// Makes the table the first time the service runs, so setting up needs no database commands. Same as schema.sql.
let ready;
const table = db => ready ||= db.prepare('CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY, auth TEXT NOT NULL, rev INTEGER NOT NULL, blob TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL)').run().catch(e => { ready = null; throw e; });

const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin');
    const allowed = env.ORIGINS ? env.ORIGINS.split(',') : ORIGINS;
    const head = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0], Vary: 'Origin', 'Cache-Control': 'no-store' };
    const send = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: { ...head, ...(body ? { 'Content-Type': 'application/json' } : {}) } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
    if (origin && !allowed.includes(origin)) return send(403, { error: 'origin' });

    const url = new URL(req.url);
    // Opening the address in a browser says whether setup worked.
    if (url.pathname === '/' && req.method === 'GET') {
      try { await table(env.DB); await env.DB.prepare('SELECT id FROM trips LIMIT 1').first(); return new Response('ClauserGo trip storage is ready.', { headers: head }); }
      catch { return new Response('Almost there: the database is not connected yet. Add a D1 binding named DB.', { status: 503, headers: head }); }
    }
    const id = /^\/v1\/t\/([0-9a-f]{32})$/.exec(url.pathname)?.[1];
    const token = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '')?.[1];
    if (!id || !token) return send(404, { error: 'not found' });
    try {
      await table(env.DB);
      const auth = await hash(token);
      const now = Date.now();
      const row = await env.DB.prepare('SELECT auth, rev, blob IS NULL AS ended FROM trips WHERE id = ?').bind(id).first();
      if (row && row.auth !== auth) return send(403, { error: 'wrong key' });
      if (row?.ended) return send(410, { error: 'turned off' });

      if (req.method === 'GET') {
        if (!row) return send(404, { error: 'not found' });
        if (url.searchParams.get('rev') === String(row.rev)) return send(204);
        const cur = await env.DB.prepare('SELECT rev, blob FROM trips WHERE id = ? AND blob IS NOT NULL').bind(id).first();
        return cur ? send(200, cur) : send(410, { error: 'turned off' });
      }

      if (req.method === 'PUT') {
        const text = await req.text();
        if (text.length > MAX_BLOB + 100) return send(413, { error: 'too big' });
        let body;
        try { body = JSON.parse(text); } catch { return send(400, { error: 'bad request' }); }
        const { rev, blob } = body || {};
        if (!Number.isSafeInteger(rev) || rev < 0 || typeof blob !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(blob)) return send(400, { error: 'bad request' });
        if (!row) {
          if (rev !== 0) return send(404, { error: 'not found' });
          const n = await env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(created > ?), 0) AS today FROM trips').bind(now - DAY).first();
          if (n.total >= MAX_TRIPS || n.today >= MAX_NEW_PER_DAY) return send(429, { error: 'full' });
          const made = await env.DB.prepare('INSERT INTO trips (id, auth, rev, blob, created, updated) VALUES (?, ?, 1, ?, ?, ?) ON CONFLICT (id) DO NOTHING').bind(id, auth, blob, now, now).run();
          return made.meta.changes ? send(200, { rev: 1 }) : send(409, { error: 'changed' });
        }
        // The rev test is part of the update itself, so two saves at once can't both win.
        const saved = await env.DB.prepare('UPDATE trips SET rev = rev + 1, blob = ?, updated = ? WHERE id = ? AND rev = ? AND blob IS NOT NULL').bind(blob, now, id, rev).run();
        return saved.meta.changes ? send(200, { rev: rev + 1 }) : send(409, { error: 'changed' });
      }

      if (req.method === 'DELETE') {
        if (!row) return send(404, { error: 'not found' });
        await env.DB.prepare('UPDATE trips SET blob = NULL, updated = ? WHERE id = ?').bind(now, id).run();
        return send(200, { ok: true });
      }
      return send(405, { error: 'method' });
    } catch (e) {
      console.error(e);
      return send(503, { error: 'storage' });
    }
  },
};
