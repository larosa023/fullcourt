// The Fullcourt service (Cloudflare Workers): the few things a website on GitHub Pages can't do by itself.
//   /api/push/key|status|subscribe|unsubscribe|test   phone alerts with Fullcourt closed (api/push/)
//   /api/sync                                         sync between your devices (api/sync.mjs)
//   /api/chat                                         the chat, one room for everybody (WebSocket, api/chat.mjs)
//   /api/scores, /api/game                            small JSON scoreboards for the Mantel widget
// Each kind of data lives in its own Durable Object: one for the alerts, one per sync code, one for the chat.
import { DurableObject } from 'cloudflare:workers';
import { vapid, cleanSub, saveSub, subKey, sendTest, status, check } from './push/service.mjs';
import { handle, MAX } from './sync.mjs';
import { join, message, bye, tidy, picture, last } from './chat.mjs';
import scores from './scores.mjs';
import game from './game.mjs';

// who may use sync, alerts and chat from a browser: Fullcourt's own pages and the Windows app
const HOME = /^(https:\/\/larosa023\.github\.io|https:\/\/fullcourt-46z\.pages\.dev|https?:\/\/tauri\.localhost|tauri:\/\/localhost)$/;
let DEV = ''; // a test page's address, only ever set when trying the service out locally
const ours = o => HOME.test(o) || (!!DEV && o === DEV);
const cors = req => { const o = req.headers.get('origin') || ''; return { 'Access-Control-Allow-Origin': ours(o) ? o : 'https://larosa023.github.io', 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' }; };
const json = (data, status = 200, cache = 'no-store') => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });
const one = (ns, name) => ns.get(ns.idFromName(name));

// the object's storage, with the few calls the alert and sync code use
const storeOf = st => ({
  get: k => st.get(k), setJSON: (k, v) => st.put(k, v), delete: k => st.delete(k),
  list: async ({ prefix }) => ({ blobs: [...(await st.list({ prefix })).keys()].map(key => ({ key })) }),
});

export class Alerts extends DurableObject {
  async fetch(req) {
    const store = storeOf(this.ctx.storage), what = new URL(req.url).pathname.split('/').pop();
    if (what === 'check') { // from the clock below; a slow round isn't started twice
      if (this.busy) return json({ slept: true }); this.busy = true;
      try { return json(await check(store)); } finally { this.busy = false; }
    }
    if (req.method === 'GET' && what === 'key') return json({ ok: true, key: (await vapid(store)).publicKey }, 200, 'public, max-age=3600');
    if (req.method === 'GET' && what === 'status') return json(await status(store));
    if (req.method !== 'POST') return json({ ok: false, error: 'Not found' }, 404);
    const body = await req.json().catch(() => null);
    if (what === 'subscribe') {
      const { sub, error } = cleanSub(body); if (error) return json({ ok: false, error }, 400);
      return (await saveSub(store, sub)) ? json({ ok: true }) : json({ ok: false, error: 'Alerts are full right now.' }, 503);
    }
    const endpoint = String(body?.endpoint || ''); if (!endpoint) return json({ ok: false, error: 'Which phone?' }, 400);
    if (what === 'unsubscribe') { await store.delete(subKey(endpoint)); return json({ ok: true }); }
    if (what === 'test') { const r = await sendTest(store, endpoint); return json(r, r.ok ? 200 : 400); }
    return json({ ok: false, error: 'Not found' }, 404);
  }
}

export class Sync extends DurableObject {
  async fetch(req) { const r = await handle(this.ctx.storage, await req.json()); return json(r.body, r.status); }
}

export class Room extends DurableObject {
  async fetch(req) { const p = new URL(req.url).pathname; return p.startsWith('/api/chat/pic') ? picture(this.ctx, req) : p === '/api/chat/last' ? last(this.ctx, req) : join(this.ctx, req); }
  async webSocketMessage(ws, text) { message(this.ctx, ws, text); }
  async webSocketClose(ws) { bye(this.ctx, ws); }
  async webSocketError(ws) { bye(this.ctx, ws); }
  async alarm() { return tidy(this.ctx); }
}

// the scoreboards, held for as long as their own headers say so many widgets cost one read
const held = new Map();
async function hold(req, fn) {
  const k = req.url, h = held.get(k); if (h && h.until > Date.now()) return h.r.clone();
  const r = await fn(req), s = +(/s-maxage=(\d+)/.exec(r.headers.get('cdn-cache-control') || '')?.[1] || 0);
  if (s) { if (held.size > 200) held.clear(); held.set(k, { until: Date.now() + s * 1000, r: r.clone() }); }
  return r;
}

async function route(req, env) {
  const url = new URL(req.url), p = url.pathname;
  if (p === '/' || p === '/api') return json({ ok: true, service: 'fullcourt' });
  if (p === '/api/scores') return hold(req, scores);
  if (p === '/api/game') return hold(req, game);
  const origin = req.headers.get('origin'); if (origin && !ours(origin)) return json({ ok: false, error: 'Not from here.' }, 403);
  if (p.startsWith('/api/push/')) return p.endsWith('/check') ? json({ ok: false, error: 'Not found' }, 404) : one(env.ALERTS, 'all').fetch(req);
  if (p === '/api/sync') {
    if (req.method !== 'POST') return json({ ok: true, service: 'sync' });
    const text = await req.text(); if (text.length > MAX + 1000) return json({ ok: false, error: 'That is too much to sync.' }, 413);
    let b = null; try { b = JSON.parse(text); } catch (e) {}
    if (!/^[0-9a-f]{64}$/.test(String(b?.id || ''))) return json({ ok: false, error: 'Which copy?' }, 400);
    return one(env.SYNC, b.id).fetch(new Request(req.url, { method: 'POST', body: text }));
  }
  // a picture is read by an <img>, which doesn't say where it's from; posting one does
  if (/^\/api\/chat\/pic\/[0-9a-f]{24}$/.test(p) && req.method === 'GET') return one(env.ROOM, 'everyone').fetch(req);
  if (p === '/api/chat/pic' && origin) return +req.headers.get('content-length') > 1.7e6 ? json({ ok: false, error: 'That picture is too big' }, 413) : one(env.ROOM, 'everyone').fetch(req);
  if (p === '/api/chat' || (p === '/api/chat/last' && req.method === 'GET')) return !origin ? json({ ok: false, error: 'Not from here.' }, 403) : one(env.ROOM, 'everyone').fetch(req);
  return json({ ok: false, error: 'Not found' }, 404);
}

export default {
  async fetch(req, env) {
    DEV = env.DEV_ORIGIN || '';
    const open = /^\/api\/(scores|game)$/.test(new URL(req.url).pathname);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: open ? { 'Access-Control-Allow-Origin': '*' } : cors(req) });
    let r; try { r = await route(req, env); } catch (e) { console.log('failed', new URL(req.url).pathname, e?.message); r = json({ ok: false, error: 'That is unavailable right now.' }, 500); }
    if (r.status === 101 || open) return r;
    r = new Response(r.body, r); for (const [k, v] of Object.entries(cors(req))) r.headers.set(k, v);
    return r;
  },
  // every minute: has anything happened that someone asked to hear about? Between games it only reads one record
  async scheduled(event, env, ctx) { ctx.waitUntil(one(env.ALERTS, 'all').fetch('https://alerts/check').then(r => r.json()).then(o => { if (!o.slept) console.log('push check', JSON.stringify(o)); })); },
};
