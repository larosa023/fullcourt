// The chat: one room for everybody who uses Fullcourt. Keeps the last week, at most 400 messages.
//   connect  /api/chat?k=<this person's own secret>; the name others see for them is made from it, so nobody can post
//            or delete as someone else
//   in:   say { n, f, x, c, g }  re { to, e, on }  b { e }  del { id }  rep { id }
//   out:  all { you, n, list, re }  say {...}  re { to, e, u, on }  b { e }  gone { id }  n { n }  no { why }
import { WORDS, mark } from './words.mjs';
const KEEP = 400, DAYS = 7, PEOPLE = 1000, SAME = 6, REPORTS = 2, EMO = ['🔥', '😤', '😂', '💀', '👏'], FINE = new Set(['johnson', 'wang', 'dick', 'willie', 'peters', 'jerk']);
const all = (ctx, q, ...a) => ctx.storage.sql.exec(q, ...a).toArray();
const tables = ctx => ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS say (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, u TEXT NOT NULL, n TEXT NOT NULL, f TEXT NOT NULL, x TEXT NOT NULL, c TEXT NOT NULL, g TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS re (t TEXT NOT NULL, e TEXT NOT NULL, u TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (t, e, u)); CREATE TABLE IF NOT EXISTS rep (id INTEGER NOT NULL, u TEXT NOT NULL, ip TEXT NOT NULL, PRIMARY KEY (id, ip))`);
const people = ctx => new Set(ctx.getWebSockets().filter(w => w.readyState === 1).map(w => w.deserializeAttachment()?.u)).size;
const tell = (ctx, o, but) => { const s = JSON.stringify(o); for (const w of ctx.getWebSockets()) if (w !== but && w.readyState === 1) try { w.send(s); } catch (e) {} };
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
const clean = (s, n) => String(s ?? '').normalize('NFKC').replace(/[\p{C}\u115f\u3164]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim().slice(0, n);
// stars out swears and slurs, also when they're spelled with numbers or stretched out
const plain = w => w.toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/[^a-z]/g, '');
const hit = w => { const p = plain(w); return p.length > 2 && !FINE.has(p) && [p, p.replace(/(.)\1{2,}/g, '$1$1'), p.replace(/(.)\1+/g, '$1'), p.replace(/(s|es|ed|er|ers|ing)$/, '')].some(v => v.length > 2 && WORDS.has(mark(v))); };
export const mask = s => s.replace(/[\p{L}\p{N}@$!|*]+/gu, w => /[a-z@$]/i.test(w) && hit(w) ? w[0] + '*'.repeat(Math.max(2, w.length - 1)) : w);
export const link = s => /https?:|www\.|\b[\w-]+\.(com|net|org|io|gg|xyz|ru|ly)\b/i.test(s);

export async function join(ctx, req) {
  const k = new URL(req.url).searchParams.get('k') || '';
  if (req.headers.get('upgrade') !== 'websocket' || !/^[0-9a-f]{32}$/.test(k)) return new Response('Not found', { status: 404 });
  const u = await hash('person ' + k), ip = await hash('from ' + (req.headers.get('cf-connecting-ip') || ''));
  if (ctx.getWebSockets().length >= PEOPLE || ctx.getWebSockets(ip).length >= SAME) return new Response('The chat is full', { status: 503 });
  tables(ctx);
  const { 0: theirs, 1: mine } = new WebSocketPair();
  ctx.acceptWebSocket(mine, [ip]); mine.serializeAttachment({ u, ip });
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // keeps a quiet line open without waking the room
  const n = people(ctx);
  mine.send(JSON.stringify({ t: 'all', you: u, n, list: all(ctx, 'SELECT * FROM say ORDER BY id DESC LIMIT ?', KEEP).reverse(), re: all(ctx, 'SELECT t, e, u FROM re').map(r => [r.t, r.e, r.u]) }));
  tell(ctx, { t: 'n', n }, mine);
  return new Response(null, { status: 101, webSocket: theirs });
}
// how much one connection's address may do: 5 messages in 10 seconds, 30 taps
const pace = new Map();
function slow(ip, what, max) { const k = ip + what, now = Date.now(), p = pace.get(k); if (!p || now - p.at > 10e3) { if (pace.size > 5000) pace.clear(); pace.set(k, { at: now, n: 1 }); return false; } return ++p.n > max; }
export function message(ctx, ws, text) {
  if (typeof text !== 'string' || text.length > 2000) return;
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  const { u, ip } = ws.deserializeAttachment(), now = Date.now(), no = why => ws.send(JSON.stringify({ t: 'no', why }));
  tables(ctx);
  if (m?.t === 'say') {
    const x = clean(m.x, 300), n = mask(clean(m.n, 20)); if (!x || !n) return;
    if (slow(ip, 's', 5)) return no('Slow down a little');
    if (link(x) || link(n)) return no('Links can\'t be posted here');
    if (/^(admin|administrator|moderator|mod|fullcourt|official|you)$/i.test(n.replace(/[^\p{L}]/gu, ''))) return no('Pick a different name');
    if (all(ctx, 'SELECT x FROM say WHERE u = ? AND at > ? ORDER BY id DESC LIMIT 2', u, now - 60e3).filter(r => r.x === mask(x)).length > 1) return no('You just said that');
    const r = { u, n, f: /^[A-Z]{2,5}$/.test(m.f || '') ? m.f : '', x: mask(x), c: clean(m.c, 12), g: clean(m.g, 16) };
    const { id } = all(ctx, 'INSERT INTO say (at, u, n, f, x, c, g) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id', now, r.u, r.n, r.f, r.x, r.c, r.g)[0];
    if (id % 25 === 0) ctx.storage.sql.exec('DELETE FROM say WHERE id <= ?', id - KEEP);
    tell(ctx, { t: 'say', id, at: now, ...r }); ctx.storage.getAlarm().then(a => a || ctx.storage.setAlarm(now + 864e5)); return;
  }
  if (slow(ip, 't', 30)) return no('Slow down a little');
  if (m?.t === 'b' && EMO.includes(m.e)) return tell(ctx, { t: 'b', e: m.e }, ws);
  if (m?.t === 're' && EMO.includes(m.e) && /^[mp]\d{1,20}$/.test(m.to)) {
    if (m.on) ctx.storage.sql.exec('INSERT OR IGNORE INTO re (t, e, u, at) VALUES (?, ?, ?, ?)', m.to, m.e, u, now); else ctx.storage.sql.exec('DELETE FROM re WHERE t = ? AND e = ? AND u = ?', m.to, m.e, u);
    return tell(ctx, { t: 're', to: m.to, e: m.e, u, on: !!m.on });
  }
  const id = +m?.id; if (!Number.isInteger(id)) return;
  const gone = () => { ctx.storage.sql.exec('DELETE FROM say WHERE id = ?', id); ctx.storage.sql.exec('DELETE FROM re WHERE t = ?', 'm' + id); tell(ctx, { t: 'gone', id }); };
  if (m.t === 'del' && all(ctx, 'SELECT 1 FROM say WHERE id = ? AND u = ?', id, u).length) return gone();
  // reports from two different places take a message down for everyone
  if (m.t === 'rep' && all(ctx, 'SELECT 1 FROM say WHERE id = ?', id).length) { ctx.storage.sql.exec('INSERT OR IGNORE INTO rep (id, u, ip) VALUES (?, ?, ?)', id, u, ip); if (all(ctx, 'SELECT ip FROM rep WHERE id = ?', id).length >= REPORTS) gone(); }
}
export function bye(ctx, ws) { try { ws.close(); } catch (e) {} tell(ctx, { t: 'n', n: people(ctx) }, ws); }
// once a day while there's anything to clear: what's older than a week goes
export async function tidy(ctx) {
  tables(ctx); const old = Date.now() - DAYS * 864e5; ctx.storage.sql.exec('DELETE FROM say WHERE at < ?', old); ctx.storage.sql.exec('DELETE FROM re WHERE at < ?', old); ctx.storage.sql.exec('DELETE FROM rep WHERE id NOT IN (SELECT id FROM say)');
  if (all(ctx, 'SELECT 1 FROM say LIMIT 1').length) await ctx.storage.setAlarm(Date.now() + 864e5);
}
