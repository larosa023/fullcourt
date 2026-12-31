// Sync between your devices: POST /api/sync { op: 'get' | 'put' | 'del', id, v | base, data } (see api/sync.mjs)
// Any of the site's copies and the Windows app call it, so the answers allow other origins.
import { getStore } from '@netlify/blobs';
import { handle, MAX } from '../../api/sync.mjs';

export const config = { path: '/api/sync' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });

export default async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ ok: true, service: 'sync' });
  try {
    const text = await req.text(); if (text.length > MAX + 1000) return json({ ok: false, error: 'That is too much to sync.' }, 413);
    let b = null; try { b = JSON.parse(text); } catch (e) {}
    if (!/^[0-9a-f]{64}$/.test(String(b?.id || ''))) return json({ ok: false, error: 'Which copy?' }, 400);
    const store = getStore({ name: 'sync', consistency: 'strong' }), key = `s/${b.id}`, cur = await store.getWithMetadata(key, { type: 'json' });
    let lost = false; const st = { get: async () => cur?.data || undefined, put: async (k, v) => { lost = (await store.setJSON(key, v, b.op === 'del' ? undefined : cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true }))?.modified === false; } };
    const r = await handle(st, b);
    if (lost) { const n = (await store.get(key, { type: 'json' })) || {}; return json({ ok: false, v: n.v || 0, data: n.data, at: n.at, gone: n.gone }, 409); }
    return json(r.body, r.status);
  } catch (e) {
    console.log('sync failed', e?.message);
    return json({ ok: false, error: 'Sync is unavailable right now.' }, 500);
  }
};
