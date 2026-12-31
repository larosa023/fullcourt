// Sync between your devices, the storage side. A device sends its saved things (tracked bets, stars, picks, settings)
// already encrypted: the sync code that unlocks them never leaves the devices, so this only ever holds an id and
// unreadable text. Two devices saving at once can't overwrite each other: a save names the version it was built on,
// and if someone got there first it's turned away with the newer copy, which the device merges and sends again.
export const MAX = 1.5e6, ROOM = 300; // letters in one copy; how many people's copies are kept at most
const ID = /^[0-9a-f]{64}$/, DATA = /^[A-Za-z0-9+/=.]+$/;
const bad = (error, status = 400) => ({ status, body: { ok: false, error } });
export async function handle(store, b) {
  if (!b || !ID.test(String(b.id || ''))) return bad('Which copy?');
  const key = `s/${b.id}`;
  const read = async () => { const r = await store.getWithMetadata(key, { type: 'json' }); return r?.data ? { ...r.data, etag: r.etag } : null; };
  const now = await read();
  if (b.op === 'get') {
    if (!now) return { status: 200, body: { ok: true, v: 0 } };
    return { status: 200, body: now.gone ? { ok: true, v: now.v, gone: true } : b.v === now.v ? { ok: true, v: now.v, same: true } : { ok: true, v: now.v, data: now.data, at: now.at } };
  }
  // switched off everywhere: the data goes, and a marker stays so the other devices stop instead of sending it back
  if (b.op === 'del') { await store.setJSON(key, { v: (now?.v || 0) + 1, at: Date.now(), gone: true }); return { status: 200, body: { ok: true } }; }
  if (b.op !== 'put') return bad('Not found', 404);
  const data = String(b.data || '');
  if (!data || data.length > MAX || !DATA.test(data)) return bad('That is too much to sync.', 413);
  const newer = n => ({ status: 409, body: { ok: false, v: n?.v || 0, data: n?.data, at: n?.at, gone: n?.gone } });
  if (now?.gone || (now?.v || 0) !== (+b.base || 0)) return newer(now);
  if (!now) { const { blobs } = await store.list({ prefix: 's/' }); if (blobs.length >= ROOM) return bad('Sync is full right now.', 503); }
  const next = { v: (now?.v || 0) + 1, at: Date.now(), data };
  const r = await store.setJSON(key, next, now ? { onlyIfMatch: now.etag } : { onlyIfNew: true });
  if (r && r.modified === false) return newer(await read());
  return { status: 200, body: { ok: true, v: next.v, at: next.at } };
}
