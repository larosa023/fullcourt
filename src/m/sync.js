/* ---------------- sync between your devices ----------------
   Off until it's switched on in Settings, which makes a 16-letter code. Every device with that code keeps the same
   tracked bets, stars, teams, picks, saved filters, mock drafts, trades and Scores page layout. What's sent is
   encrypted here with a key made from the code, and the code itself is never sent (netlify/sync/service.mjs keeps the
   result). Look and feel (theme, text size) and alerts stay with each device. */
const SYNC_URL = `${FC_API}/api/sync`;
const SY_KEY = /^fc-(?:(?:bets|watch|fav|picks|bd-saved)(?:-(?:wnba|ncaam|ncaaw))?|bd-stars|chat|trades|mock:.+|prefs|home|perf|book-state)$/;
const SY_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const syState = () => LS_JSON('fc-sync');
const sySave = st => lsSet('fc-sync', st ? JSON.stringify(st) : null);
const syCode = s => { const c = String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 16 && [...c].every(x => SY_ABC.includes(x)) ? c : null; };
const syShow = c => c.match(/.{4}/g).join('-');

// everything that syncs, as it stands on this device (empty lists count as nothing saved)
const syEmpty = v => v == null || (typeof v === 'object' && !Object.keys(v).length);
function sySnap() {
  const o = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SY_KEY.test(k)) continue; const raw = localStorage.getItem(k); let v; try { v = JSON.parse(raw); if (typeof v !== 'object') v = { $: raw }; } catch (e) { v = { $: raw }; } if (!syEmpty(v)) o[k] = v; } } catch (e) {}
  return o;
}
const syCanon = v => Array.isArray(v) ? `[${v.map(syCanon).join()}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + syCanon(v[k])).join()}}` : JSON.stringify(v) ?? 'null';
const syEq = (a, b) => a === b || (a !== undefined && b !== undefined && syCanon(a) === syCanon(b));
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const syId = x => isObj(x) ? (x.id != null ? 'i' + x.id : x.at != null ? 'a' + x.at : null) : 'v' + JSON.stringify(x);
/* Three-way merge: b is what both devices last agreed on, l is this device, r the other. Only one side changed: take
   it. Both changed: go inside, item by item. Something removed on one side stays removed. */
function syMerge(b, l, r) {
  if (syEq(l, r)) return l; if (syEq(l, b)) return r; if (syEq(r, b)) return l;
  if (l === undefined || r === undefined) return b === undefined ? l ?? r : undefined;
  if (Array.isArray(l) && Array.isArray(r) && [...l, ...r].every(x => syId(x) != null)) {
    const map = a => new Map((Array.isArray(a) ? a : []).map(x => [syId(x), x])), B = map(b), L = map(l), R = map(r);
    const added = [...L.keys()].filter(k => !R.has(k) && !B.has(k)), front = added.length && syId(l[0]) === added[0] && l.length > added.length;
    const order = front ? [...added, ...R.keys()] : [...R.keys(), ...added];
    return order.map(k => syMerge(B.get(k), L.get(k), R.get(k))).filter(x => x !== undefined);
  }
  if (isObj(l) && isObj(r) && !('$' in l) && !('$' in r)) {
    const o = {}; for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = syMerge(b?.[k], l[k], r[k]); if (v !== undefined) o[k] = v; }
    return o;
  }
  return r;
}
function syMergeAll(b, l, r) {
  const o = {};
  for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
    const some = l[k] ?? r[k], none = Array.isArray(some) ? [] : '$' in some ? undefined : {};
    const v = syMerge(b ? b[k] ?? none : undefined, l[k] ?? (b ? none : undefined), r[k] ?? (b ? none : undefined));
    if (!syEmpty(v)) o[k] = v;
  }
  return o;
}

/* the code makes two things: the name the copy is kept under, and the key it's locked with */
// (the chat makes its own pair the same way, from its room's code)
const syKeys = new Map();
async function syKeysFor(code, salt = 'fullcourt-sync-1') {
  const had = syKeys.get(salt + code); if (had) return had;
  const te = new TextEncoder(), root = await crypto.subtle.importKey('raw', te.encode(code), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const how = info => ({ name: 'HKDF', hash: 'SHA-256', salt: te.encode(salt), info: te.encode(info) });
  const id = [...new Uint8Array(await crypto.subtle.deriveBits(how('id'), root, 256))].map(x => x.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.deriveKey(how('key'), root, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const made = { code, id, key }; syKeys.set(salt + code, made); return made;
}
const syB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const syUn64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function syLock(key, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return `${syB64(iv)}.${syB64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o)))))}`; }
async function syOpen(key, s) { const [iv, d] = s.split('.'); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: syUn64(iv) }, key, syUn64(d)))); }
async function syAsk(body) {
  const text = JSON.stringify(body), r = await fetch(SYNC_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: text, keepalive: text.length < 60000 });
  const j = await r.json(); if (!r.ok && r.status !== 409) throw new Error(j?.error || 'Sync is unavailable right now.');
  return j;
}

// put a merged copy in place; returns the names of what changed on this device
function syPut(now, next) {
  const hit = [];
  for (const k of new Set([...Object.keys(now), ...Object.keys(next)])) if (!syEq(now[k], next[k])) { lsSet(k, next[k] === undefined ? null : '$' in next[k] ? next[k].$ : JSON.stringify(next[k])); hit.push(k); }
  return hit;
}
const SY = { busy: null, again: false, raw: '', err: '', timer: 0 };
const syRaw = () => syCanon(sySnap());
/* One round: get the other devices' copy if it's newer, merge, send ours if it adds anything. One page at a time. */
async function syRound() {
  let st = syState(); if (!st?.code) return 'off';
  if (st.home !== FC_API) st = { ...st, v: 0, home: FC_API }; // the service moved: its version numbers start over
  const { id, key } = await syKeysFor(st.code);
  let got = await syAsk({ op: 'get', id, v: st.v || 0 });
  for (let n = 0; n < 5; n++) {
    if (got.gone) { sySave(null); lsSet('fc-sync-base', null); return 'gone'; }
    let base = LS_JSON('fc-sync-base');
    // the copy is missing (never sent, or lost): this device's data stands
    const theirs = got.same ? base : got.data ? await syOpen(key, got.data) : null;
    if (got.same && !base) { got = await syAsk({ op: 'get', id, v: -1 }); continue; }
    if (!theirs) base = null;
    const mine = sySnap(), next = syMergeAll(base, mine, theirs || {});
    let v = got.v;
    if (!theirs || !syEq(next, theirs)) {
      const r = await syAsk({ op: 'put', id, base: got.v, data: await syLock(key, next) });
      if (!r.ok) { got = r; continue; } // someone else saved first: take theirs and go again
      v = r.v;
    }
    if (syState()?.code !== st.code) return 'off'; // switched off meanwhile
    const now = sySnap(), last = syEq(now, mine) ? next : syMergeAll(mine, now, next); // changed here while that was on its way
    const hit = syPut(now, last);
    lsSet('fc-sync-base', JSON.stringify(next)); sySave({ ...st, v, at: Date.now() });
    if (hit.length) savedChanged(hit);
    if (last === next) SY.raw = syRaw(); else syncSoon();
    return 'ok';
  }
  throw new Error('Another device keeps saving. It will try again.');
}
function syncNow() {
  if (SY.busy) { SY.again = true; return SY.busy; }
  const run = () => syRound();
  SY.busy = (navigator.locks ? navigator.locks.request('fc-sync', run) : run()).then(r => { SY.err = ''; return r; }, e => { SY.err = navigator.onLine === false ? 'No connection' : e?.name === 'OperationError' ? "The copy couldn't be read" : String(e?.message || 'Try again'); return 'err'; })
    .then(r => { SY.busy = null; if (r === 'gone') toast('Sync was turned off on another device'); if (SY.again) { SY.again = false; syncSoon(); } document.dispatchEvent(new Event('fc-sync')); return r; });
  return SY.busy;
}
const syncSoon = () => { clearTimeout(SY.timer); SY.timer = setTimeout(syncNow, 1200); };
// started by core.js when sync is on: right away, on coming back to the page, every 2 minutes while it's open, and
// a moment after anything you saved changes
let syOn = false;
function startSync() {
  if (syOn || IS_MINI) return; syOn = true;
  syncNow();
  setInterval(() => { if (document.hidden || SY.busy || !syState()) return; if (syRaw() !== SY.raw) { SY.raw = syRaw(); syncSoon(); } }, 4000);
  setInterval(() => { if (!document.hidden && syState()) syncNow(); }, 120e3);
  document.addEventListener('visibilitychange', () => { if (!syState()) return; if (!document.hidden || syRaw() !== SY.raw) syncNow(); });
  addEventListener('online', () => { if (syState()) syncNow(); });
}

/* Settings → Sync */
const syAgo = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
function drawSync(box, open) {
  const st = syState();
  const what = 'Tracked bets, stars, your teams and players, Pick\'em, saved filters, mock drafts, trades and your Scores page';
  box.innerHTML = `<h3 class="set-h">Sync between devices</h3><div class="set-list">${st ? `
      <div class="set-row hl-sum ${SY.err ? 'warn' : 'good'}"><span><b>${SY.busy ? 'Syncing…' : SY.err ? "Couldn't sync" : 'Sync is on'}</b><small>${SY.err ? esc(SY.err) : st.at ? `Last synced ${syAgo(st.at)}` : 'Getting started'}</small></span><i class="hl-dot"></i></div>
      <button class="set-row" data-sycopy><span><b class="sy-code">${syShow(st.code)}</b><small>On your other device, open Settings, tap Enter a code and type this in. Anyone with it can see your saved data</small></span><em class="set-val">Copy</em></button>
      <button class="set-row" data-synow><span><b>Sync now</b><small>It also syncs by itself while Fullcourt is open</small></span><em class="set-val">Sync</em></button>
      <button class="set-row" data-syoff><span><b>Turn off on this device</b><small>Everything saved here stays here</small></span><em class="set-val danger">Turn off</em></button>
      <button class="set-row" data-sydel><span><b>Turn off everywhere</b><small>Deletes the synced copy. Each device keeps what it has</small></span><em class="set-val danger">Delete</em></button>` : `
      <button class="set-row" data-syon><span><b>Turn on sync</b><small>${what} stay the same on your PC and phone</small></span><em class="set-val">Turn on</em></button>
      ${open ? `<form class="set-row sy-in"><input name="c" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Sync code"><button class="btn sm">Connect</button></form>` : `<button class="set-row" data-syenter><span><b>Enter a code</b><small>If sync is already on, on another device</small></span><em class="set-val">Enter</em></button>`}`}
    </div><p class="set-note">${st ? `${what} sync. Theme, text size and alerts stay separate on each device.` : 'No account needed. Your data is locked on your device before it\'s sent, and only your code opens it.'}</p>`;
  if (open) $('input', box)?.focus({ preventScroll: true });
}
function wireSync(sheet) {
  const box = () => $('#setSync', sheet.body), again = () => { if (!sheet.alive) document.removeEventListener('fc-sync', again); else if (box() && !$('.sy-in', box())) drawSync(box()); };
  document.addEventListener('fc-sync', again);
  const begin = async (code, joining) => {
    // joining checks the code first, so a typing mistake doesn't quietly start a second copy
    if (joining) { try { const r = await syAsk({ op: 'get', id: (await syKeysFor(code)).id, v: -1 }); if (!r.data) { toast('No synced data under that code. Check it and try again'); return; } } catch (e) { toast("Couldn't reach sync. Try again in a minute"); return; } }
    lsSet('fc-sync-base', null); sySave({ code, v: 0 });
    const go = syncNow(); drawSync(box()); const r = await go;
    if (r === 'ok') { toast(joining ? 'Connected. This device is in sync' : 'Sync is on. Enter the code on your other device'); startSync(); }
    else if (r === 'err' && !joining) { sySave(null); toast("Couldn't turn sync on. Try again in a minute"); SY.err = ''; drawSync(box()); }
    else startSync();
  };
  sheet.body.addEventListener('submit', e => { const f = e.target.closest('.sy-in'); if (!f) return; e.preventDefault(); const c = syCode(f.c.value); if (c) begin(c, true); else toast('A code is 16 letters and numbers'); });
  sheet.body.addEventListener('click', async e => {
    const on = q => e.target.closest(`[${q}]`);
    if (on('data-syon')) { const r = crypto.getRandomValues(new Uint8Array(16)); begin([...r].map(x => SY_ABC[x % 32]).join('')); }
    else if (on('data-syenter')) drawSync(box(), true);
    else if (on('data-synow')) { syncNow(); drawSync(box()); }
    else if (on('data-sycopy')) { try { await navigator.clipboard.writeText(syShow(syState().code)); toast('Code copied'); } catch (x) { toast("Couldn't copy here. Type it in instead"); } }
    else if (on('data-syoff')) { sySave(null); lsSet('fc-sync-base', null); drawSync(box()); toast('Sync is off on this device'); }
    else if (on('data-sydel')) {
      const b = on('data-sydel'); if (!b.dataset.armed) { b.dataset.armed = '1'; $('.set-val', b).textContent = 'Tap again'; return; }
      try { await syAsk({ op: 'del', id: (await syKeysFor(syState().code)).id }); sySave(null); lsSet('fc-sync-base', null); drawSync(box()); toast('Sync is off and the copy is deleted'); } catch (x) { toast("Couldn't delete it. Try again in a minute"); }
    }
  });
}
