// Sync between your devices: POST /api/sync { op: 'get' | 'put' | 'del', id, v | base, data } (see netlify/sync/service.mjs)
// Any of the site's copies and the Windows app call it, so the answers allow other origins.
import { getStore } from '@netlify/blobs';
import { handle, MAX } from '../sync/service.mjs';

export const config = { path: '/api/sync' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });

export default async req => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ ok: true, service: 'sync' });
  try {
    const text = await req.text(); if (text.length > MAX + 1000) return json({ ok: false, error: 'That is too much to sync.' }, 413);
    let b = null; try { b = JSON.parse(text); } catch (e) {}
    const r = await handle(getStore({ name: 'sync', consistency: 'strong' }), b);
    return json(r.body, r.status);
  } catch (e) {
    console.log('sync failed', e?.message);
    return json({ ok: false, error: 'Sync is unavailable right now.' }, 500);
  }
};
