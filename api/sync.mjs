// Sync between your devices, the storage side. A device sends its saved things (tracked bets, stars, picks, settings)
// already encrypted: the sync code that unlocks them never leaves the devices, so this only ever holds unreadable text.
// Two devices saving at once can't overwrite each other: a save names the version it was built on, and if someone got
// there first it's turned away with the newer copy, which the device merges and sends again.
export const MAX = 1.5e6; // letters in one copy
const DATA = /^[A-Za-z0-9+/=.]+$/;
const say = (body, status = 200) => ({ status, body });
export async function handle(st, b) {
  const now = await st.get('copy');
  if (b.op === 'get') {
    if (!now) return say({ ok: true, v: 0 });
    return say(now.gone ? { ok: true, v: now.v, gone: true } : b.v === now.v ? { ok: true, v: now.v, same: true } : { ok: true, v: now.v, data: now.data, at: now.at });
  }
  // switched off everywhere: the data goes, and a marker stays so the other devices stop instead of sending it back
  if (b.op === 'del') { await st.put('copy', { v: (now?.v || 0) + 1, at: Date.now(), gone: true }); return say({ ok: true }); }
  if (b.op !== 'put') return say({ ok: false, error: 'Not found' }, 404);
  const data = String(b.data || '');
  if (!data || data.length > MAX || !DATA.test(data)) return say({ ok: false, error: 'That is too much to sync.' }, 413);
  if (now?.gone || (now?.v || 0) !== (+b.base || 0)) return say({ ok: false, v: now?.v || 0, data: now?.data, at: now?.at, gone: now?.gone }, 409);
  const next = { v: (now?.v || 0) + 1, at: Date.now(), data };
  await st.put('copy', next);
  return say({ ok: true, v: next.v, at: next.at });
}
