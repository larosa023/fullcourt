// The chat: one room for everybody who uses Fullcourt. Keeps the last week, at most 400 messages.
//   connect  /api/chat?k=<this person's own secret>; the name others see for them is made from it, so nobody can post
//            or delete as someone else
//   pictures are posted to /api/chat/pic first; a message then names the picture it carries (p: 'id|width|height')
//   /api/chat/last?s=<id> says how many messages are newer than that one (for the unread count)
//   in:   say { n, f, x, c, g, p, q } (q: the sender's own mark, handed back so it can match it up)  ty { n, g }  re { to, e, on }  b { e }  del { id }  rep { id }
//   out:  ty { u, n, g }  all { you, n, list, re }  say {...}  re { to, e, u, on }  b { e }  gone { id }  n { n }  no { why }
const KEEP = 400, DAYS = 7, PEOPLE = 1000, SAME = 6, REPORTS = 2, BIG = 1.6e6, EMO = ['🔥', '😤', '😂', '💀', '👏'];
const all = (ctx, q, ...a) => ctx.storage.sql.exec(q, ...a).toArray();
const tables = ctx => ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS say (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, u TEXT NOT NULL, n TEXT NOT NULL, f TEXT NOT NULL, x TEXT NOT NULL, c TEXT NOT NULL, g TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS re (t TEXT NOT NULL, e TEXT NOT NULL, u TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (t, e, u)); CREATE TABLE IF NOT EXISTS rep (id INTEGER NOT NULL, u TEXT NOT NULL, ip TEXT NOT NULL, PRIMARY KEY (id, ip)); CREATE TABLE IF NOT EXISTS pic (id TEXT PRIMARY KEY, at INTEGER NOT NULL, u TEXT NOT NULL, kind TEXT NOT NULL, d BLOB NOT NULL)`);
let grown = false; // the chat's first day had no pictures: give its table the column
const grow = ctx => { if (grown) return; if (!all(ctx, 'PRAGMA table_info(say)').some(c => c.name === 'p')) ctx.storage.sql.exec("ALTER TABLE say ADD COLUMN p TEXT NOT NULL DEFAULT ''"); grown = true; };
const people = ctx => new Set(ctx.getWebSockets().filter(w => w.readyState === 1).map(w => w.deserializeAttachment()?.u)).size;
const tell = (ctx, o, but) => { const s = JSON.stringify(o); for (const w of ctx.getWebSockets()) if (w !== but && w.readyState === 1) try { w.send(s); } catch (e) {} };
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
const clean = (s, n) => String(s ?? '').normalize('NFKC').replace(/[\p{C}\u115f\u3164]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim().slice(0, n);
export const link = s => /https?:|www\.|\b[\w-]+\.(com|net|org|io|gg|xyz|ru|ly)\b/i.test(s);

// what a file really is, whatever it says it is; anything else is turned away
const kind = b => { const h = [...b.subarray(0, 12)], s = String.fromCharCode(...h); return h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff ? 'image/jpeg' : s.startsWith('\x89PNG\r\n\x1a\n') ? 'image/png' : /^GIF8[79]a/.test(s) ? 'image/gif' : /^RIFF[^]{4}WEBP/.test(s) ? 'image/webp' : ''; };
export async function picture(ctx, req) {
  const url = new URL(req.url), say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  tables(ctx); grow(ctx);
  if (req.method === 'GET') {
    const r = all(ctx, 'SELECT kind, d FROM pic WHERE id = ?', url.pathname.split('/').pop())[0]; if (!r) return new Response('Gone', { status: 404 });
    return new Response(r.d, { headers: { 'content-type': r.kind, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'cross-origin' } });
  }
  const k = url.searchParams.get('k') || ''; if (req.method !== 'POST' || !/^[0-9a-f]{32}$/.test(k)) return say({ ok: false, error: 'Not found' }, 404);
  if (slow(await hash('from ' + (req.headers.get('cf-connecting-ip') || '')), 'p', 20)) return say({ ok: false, error: 'Too many pictures at once. Give it a few seconds' }, 429);
  const b = new Uint8Array(await req.arrayBuffer()), t = kind(b);
  if (b.length > BIG) return say({ ok: false, error: 'That picture is too big' }, 413);
  if (!t) return say({ ok: false, error: 'Only pictures can be sent (JPG, PNG, GIF or WebP)' }, 415);
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  ctx.storage.sql.exec('INSERT INTO pic (id, at, u, kind, d) VALUES (?, ?, ?, ?, ?)', id, Date.now(), await hash('person ' + k), t, b.buffer);
  return say({ ok: true, id });
}

export function last(ctx, req) {
  tables(ctx); const s = Math.max(0, parseInt(new URL(req.url).searchParams.get('s') || '0', 10) || 0), r = all(ctx, 'SELECT COUNT(*) AS n, MAX(id) AS id FROM say WHERE id > ?', s)[0];
  return new Response(JSON.stringify({ ok: true, n: r.n, id: r.id || s }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
export async function join(ctx, req) {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (req.headers.get('upgrade') !== 'websocket' || !/^[0-9a-f]{32}$/.test(k)) return new Response('Not found', { status: 404 });
  const u = await hash('person ' + k), ip = await hash('from ' + (req.headers.get('cf-connecting-ip') || ''));
  if (ctx.getWebSockets().length >= PEOPLE || ctx.getWebSockets(ip).length >= SAME) return new Response('The chat is full', { status: 503 });
  tables(ctx); grow(ctx);
  const { 0: theirs, 1: mine } = new WebSocketPair();
  ctx.acceptWebSocket(mine, [ip]); mine.serializeAttachment({ u, ip });
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // keeps a quiet line open without waking the room
  const n = people(ctx);
  mine.send(JSON.stringify({ t: 'all', you: u, n, list: all(ctx, 'SELECT * FROM say ORDER BY id DESC LIMIT ?', KEEP).reverse(), re: all(ctx, 'SELECT t, e, u FROM re').map(r => [r.t, r.e, r.u]) }));
  tell(ctx, { t: 'n', n }, mine);
  return new Response(null, { status: 101, webSocket: theirs });
}
// post as fast as you like; this ceiling (100 messages in 10 seconds) only stops a script using up the service's free day
const pace = new Map(), sent = new Map();
function slow(ip, what, max) { const k = ip + what, now = Date.now(), p = pace.get(k); if (!p || now - p.at > 10e3) { if (pace.size > 5000) pace.clear(); pace.set(k, { at: now, n: 1 }); return false; } return ++p.n > max; }
export function message(ctx, ws, text) {
  if (typeof text !== 'string' || text.length > 2000) return;
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  const { u, ip } = ws.deserializeAttachment(), now = Date.now(), q = /^[a-z0-9]{1,12}$/.test(m?.q || '') ? m.q : undefined, no = why => ws.send(JSON.stringify({ t: 'no', why, q }));
  tables(ctx); grow(ctx);
  if (m?.t === 'say') {
    const x = clean(m.x, 300), n = clean(m.n, 20), pic = /^([0-9a-f]{24})\|\d{1,4}\|\d{1,4}$/.exec(m.p || '');
    if (pic && !all(ctx, 'SELECT 1 FROM pic WHERE id = ? AND u = ?', pic[1], u).length) return no('That picture didn\'t arrive. Try it again');
    if ((!x && !pic) || !n) return;
    // the same message again (a retry after the line dropped): hand back the one that's already there
    if (q && sent.has(u + q)) { const r = all(ctx, 'SELECT * FROM say WHERE id = ?', sent.get(u + q))[0]; if (r) ws.send(JSON.stringify({ t: 'say', ...r, q })); return; }
    if (slow(ip, 's', 100)) return no('Slow down a little');
    if (link(x) || link(n)) return no('Links can\'t be posted here');
    if (/^(admin|administrator|moderator|mod|fullcourt|official|you)$/i.test(n.replace(/[^\p{L}]/gu, ''))) return no('Pick a different name');
    const r = { u, n, f: /^[A-Z]{2,5}$/.test(m.f || '') ? m.f : '', x, c: clean(m.c, 12), g: clean(m.g, 16), p: pic ? m.p : '' };
    const { id } = all(ctx, 'INSERT INTO say (at, u, n, f, x, c, g, p) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', now, r.u, r.n, r.f, r.x, r.c, r.g, r.p)[0];
    if (id % 25 === 0) { ctx.storage.sql.exec('DELETE FROM say WHERE id <= ?', id - KEEP); sweep(ctx); }
    if (q) { if (sent.size > 500) sent.clear(); sent.set(u + q, id); }
    tell(ctx, { t: 'say', id, at: now, ...r, q }); ctx.storage.getAlarm().then(a => a || ctx.storage.setAlarm(now + 864e5)); return;
  }
  if (slow(ip, 't', 200)) return no('Slow down a little');
  if (m?.t === 'ty') { const n = clean(m.n, 20); if (n) tell(ctx, { t: 'ty', u, n, g: clean(m.g, 16) }, ws); return; }
  if (m?.t === 'b' && EMO.includes(m.e)) return tell(ctx, { t: 'b', e: m.e }, ws);
  if (m?.t === 're' && EMO.includes(m.e) && /^[mp]\d{1,20}$/.test(m.to)) {
    if (m.on) ctx.storage.sql.exec('INSERT OR IGNORE INTO re (t, e, u, at) VALUES (?, ?, ?, ?)', m.to, m.e, u, now); else ctx.storage.sql.exec('DELETE FROM re WHERE t = ? AND e = ? AND u = ?', m.to, m.e, u);
    return tell(ctx, { t: 're', to: m.to, e: m.e, u, on: !!m.on });
  }
  const id = +m?.id; if (!Number.isInteger(id)) return;
  const pic = all(ctx, 'SELECT p FROM say WHERE id = ?', id)[0]?.p?.split('|')[0];
  const gone = () => { if (pic) ctx.storage.sql.exec('DELETE FROM pic WHERE id = ?', pic); ctx.storage.sql.exec('DELETE FROM say WHERE id = ?', id); ctx.storage.sql.exec('DELETE FROM re WHERE t = ?', 'm' + id); tell(ctx, { t: 'gone', id }); };
  if (m.t === 'del' && all(ctx, 'SELECT 1 FROM say WHERE id = ? AND u = ?', id, u).length) return gone();
  // reports from two different places take a message down for everyone; for a picture, one is enough
  if (m.t === 'rep' && all(ctx, 'SELECT 1 FROM say WHERE id = ?', id).length) { ctx.storage.sql.exec('INSERT OR IGNORE INTO rep (id, u, ip) VALUES (?, ?, ?)', id, u, ip); if (all(ctx, 'SELECT ip FROM rep WHERE id = ?', id).length >= (pic ? 1 : REPORTS)) gone(); }
}
export function bye(ctx, ws) { try { ws.close(); } catch (e) {} tell(ctx, { t: 'n', n: people(ctx) }, ws); }
// pictures nothing points to any more (an hour's grace, for one that was just uploaded)
const sweep = ctx => ctx.storage.sql.exec("DELETE FROM pic WHERE at < ? AND id NOT IN (SELECT substr(p, 1, 24) FROM say WHERE p != '')", Date.now() - 36e5);
// once a day while there's anything to clear: what's older than a week goes
export async function tidy(ctx) {
  tables(ctx); grow(ctx); const old = Date.now() - DAYS * 864e5; ctx.storage.sql.exec('DELETE FROM say WHERE at < ?', old); ctx.storage.sql.exec('DELETE FROM re WHERE at < ?', old); ctx.storage.sql.exec('DELETE FROM rep WHERE id NOT IN (SELECT id FROM say)'); sweep(ctx);
  if (all(ctx, 'SELECT 1 FROM say LIMIT 1').length) await ctx.storage.setAlarm(Date.now() + 864e5);
}
