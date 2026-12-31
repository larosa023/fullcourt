// The private chat rooms. A room is a code friends share; the code never comes here, only a name made from it, and
// every message arrives already locked with a key made from the code. This passes them on and keeps the last week's.
//   in:   { t: 'm', d } a message or reaction to keep    { t: 'b', d } a passing burst, not kept
//   out:  { t: 'all', list, n } on joining    { t: 'm', id, at, d }    { t: 'b', d }    { t: 'n', n } people here
const KEEP = 400, DAYS = 7, PEOPLE = 40, LONG = 2400, D = /^[A-Za-z0-9+/=.]+$/;
const table = ctx => ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS msg (id INTEGER PRIMARY KEY AUTOINCREMENT, g TEXT NOT NULL, at INTEGER NOT NULL, d TEXT NOT NULL); CREATE INDEX IF NOT EXISTS msg_g ON msg (g, id)');
const here = (ctx, g) => ctx.getWebSockets(g).filter(w => w.readyState === 1);
const tell = (ctx, g, o, but) => { const s = JSON.stringify(o); for (const w of here(ctx, g)) if (w !== but) try { w.send(s); } catch (e) {} };

export function join(ctx, req) {
  const g = new URL(req.url).searchParams.get('g') || '';
  if (req.headers.get('upgrade') !== 'websocket' || !/^\d{4,15}$/.test(g)) return new Response('Not found', { status: 404 });
  if (ctx.getWebSockets().length >= PEOPLE) return new Response('This room is full', { status: 503 });
  table(ctx);
  const { 0: theirs, 1: mine } = new WebSocketPair();
  ctx.acceptWebSocket(mine, [g]); mine.serializeAttachment({ g, n: 0, at: 0 });
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // keeps a quiet line open without waking the room
  mine.send(JSON.stringify({ t: 'all', n: here(ctx, g).length, list: ctx.storage.sql.exec('SELECT id, at, d FROM msg WHERE g = ? ORDER BY id DESC LIMIT ?', g, KEEP).toArray().reverse() }));
  tell(ctx, g, { t: 'n', n: here(ctx, g).length }, mine);
  return new Response(null, { status: 101, webSocket: theirs });
}
export function message(ctx, ws, text) {
  let m; try { m = JSON.parse(text); } catch (e) { return; }
  const a = ws.deserializeAttachment(), now = Date.now(), d = m?.d;
  if (typeof d !== 'string' || !d || d.length > LONG || !D.test(d)) return;
  // at most 20 in any 10 seconds from one person
  if (now - a.at > 10e3) { a.at = now; a.n = 0; } a.n++; ws.serializeAttachment(a);
  if (a.n > 20) { ws.send(JSON.stringify({ t: 'slow' })); return; }
  if (m.t === 'b') { tell(ctx, a.g, { t: 'b', d }, ws); return; }
  if (m.t !== 'm') return;
  table(ctx);
  const { id } = ctx.storage.sql.exec('INSERT INTO msg (g, at, d) VALUES (?, ?, ?) RETURNING id', a.g, now, d).one();
  if (id % 50 === 0) ctx.storage.sql.exec('DELETE FROM msg WHERE g = ?1 AND id <= (SELECT id FROM msg WHERE g = ?1 ORDER BY id DESC LIMIT 1 OFFSET ?2)', a.g, KEEP);
  tell(ctx, a.g, { t: 'm', id, at: now, d });
  ctx.storage.getAlarm().then(x => x || ctx.storage.setAlarm(now + 864e5));
}
export function bye(ctx, ws) { const a = ws.deserializeAttachment(); try { ws.close(); } catch (e) {} if (a) tell(ctx, a.g, { t: 'n', n: here(ctx, a.g).filter(w => w !== ws).length }, ws); }
// once a day while there's anything to clear: messages older than a week go
export async function tidy(ctx) {
  table(ctx); ctx.storage.sql.exec('DELETE FROM msg WHERE at < ?', Date.now() - DAYS * 864e5);
  if (ctx.storage.sql.exec('SELECT 1 FROM msg LIMIT 1').toArray().length) await ctx.storage.setAlarm(Date.now() + 864e5);
}
