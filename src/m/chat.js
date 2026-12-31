/* ---------------- chat (its own panel, from a button on live and finished games) ----------------
   A private room for you and your friends: one code, shared by whoever you like, and a thread for every game. Messages
   are locked with a key made from the code before they leave (api/chat.mjs passes them on and keeps a week's worth).
   Big late plays show up between the messages so everyone can react to them. */
const CT_EMO = ['🔥', '😤', '😂', '💀', '👏'];
const CT = { root: null, ws: null, gid: '', msgs: new Map(), n: 0, tries: 0, pick: '', d: null, sides: [], key: null, state: 'off' };
const ctMe = () => LS_JSON('fc-chat');
const ctSave = v => lsSet('fc-chat', v ? JSON.stringify(v) : null);
const ctHue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const ctClock = () => { const st = CT.d?.header?.competitions?.[0]?.status; return st?.type?.state === 'in' && st.period ? `${perLabel(st.period)} ${st.displayClock || ''}`.trim() : ''; };
const ctTeam = () => { const s = CT.sides.find(s => String(s.id) === String(favId)); return s ? s.abbr : ''; };

// threes, go-ahead and tying baskets from the 4th quarter on
function ctPlays() {
  const out = []; let lead = 0;
  for (const p of CT.d?.plays || []) {
    if (!p.scoringPlay) continue; const now = Math.sign((+p.homeScore || 0) - (+p.awayScore || 0)), per = p.period?.number || 0;
    const swing = now !== lead, three = p.scoreValue === 3 || /three point/i.test(p.text || ''); lead = now;
    const at = Date.parse(p.wallclock || ''); if (per >= REG_PERIODS && (swing || three) && at) out.push({ id: 'p' + p.id, at, p, tie: swing && now === 0, ahead: swing && now !== 0 });
  }
  return out.slice(-8);
}
// reactions are messages too: the last word from each person on each emoji counts
function ctReacts() {
  const m = new Map(), me = ctMe()?.me;
  for (const { o } of [...CT.msgs.values()].sort((a, b) => a.id - b.id)) if (o?.k === 're') { const t = m.get(o.to) || m.set(o.to, new Map()).get(o.to), e = t.get(o.e) || t.set(o.e, new Set()).get(o.e); o.on ? e.add(o.u) : e.delete(o.u); }
  return (id, always) => { const t = m.get(id), list = CT_EMO.map(e => [e, t?.get(e)?.size || 0, !!t?.get(e)?.has(me)]).filter(([e, n]) => n || CT.pick === id || (always && e !== '😂' && e !== '💀' && e !== '👏'));
    return list.length ? `<div class="ct-rx">${list.map(([e, n, mine]) => `<button data-ctre="${esc(id)}|${e}" class="${mine ? 'me' : ''}" aria-pressed="${mine}">${e}${n ? ` ${n}` : ''}</button>`).join('')}</div>` : ''; };
}
function ctList() {
  const me = ctMe()?.me, rx = ctReacts();
  const items = [...[...CT.msgs.values()].filter(m => m.o?.k === 'say').map(m => ({ at: m.at, m })), ...ctPlays().map(p => ({ at: p.at, p }))].sort((a, b) => a.at - b.at);
  if (!items.some(x => x.m) && items.length < 2) return `${items.map(x => ctPlay(x.p, rx)).join('')}<p class="ct-none">Nobody has said anything about this game yet.</p>`;
  return items.map(x => x.p ? ctPlay(x.p, rx) : ctMsg(x.m, me, rx)).join('');
}
function ctPlay({ id, p, tie, ahead }, rx) {
  const s = CT.sides.find(s => String(s.id) === String(p.team?.id)), sc = `${CT.sides[0].abbr} ${p.awayScore}, ${CT.sides[1].abbr} ${p.homeScore}`;
  return `<div class="ct-play" data-k="${esc(id)}">${s ? logo(s.abbr, 56) : ''}<div><b>${esc((p.text || '').replace(/\s*\([^)]*\)\s*$/, ''))}</b><small>${sc} · ${esc(perLabel(p.period?.number || 0))} ${esc(p.clock?.displayValue || '')}${tie ? ' · Tied' : ahead ? ' · Takes the lead' : ''}</small></div>${rx(id, true)}</div>`;
}
function ctMsg(m, me, rx) {
  const o = m.o, mine = o.u === me, t = o.t && S.teams && Object.values(S.teams).find(x => x.abbr === o.t);
  return `<div class="ct-m${mine ? ' mine' : ''}" data-k="m${m.id}"><i class="ct-av" style="--h:${ctHue(o.u)}">${esc((o.n || '?').trim()[0]?.toUpperCase() || '?')}</i><div class="ct-b"><div class="ct-n"><b>${mine ? 'You' : esc(o.n)}</b>${t ? `<em>${esc(o.t)}</em>` : ''}<small>${esc(o.c || fmtTime(new Date(m.at).toISOString()))}</small></div><button class="ct-x" data-ctpick="m${m.id}" title="React">${esc(o.x)}</button>${rx('m' + m.id)}</div></div>`;
}
const ctBox = () => CT.root && $('.ct-list', CT.root);
function ctDraw(jump) {
  const box = ctBox(); if (!box) return;
  const low = jump || box.scrollHeight - box.scrollTop - box.clientHeight < 60, had = new Set($$('[data-k]', box).map(x => x.dataset.k));
  const h = ctList(); if (box._html !== h) { box._html = h; if (box.children.length) { const t = box.cloneNode(false); t.innerHTML = h; morphDom(box, t); } else box.innerHTML = h; }
  const fresh = $$('[data-k]', box).filter(x => !had.has(x.dataset.k));
  if (had.size && fresh.length < 6 && canMove()) fresh.forEach(x => x.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }));
  if (low) box.scrollTop = box.scrollHeight;
  const pill = $('.ct-down', CT.root); if (pill) pill.hidden = low || !(fresh.length || !pill.hidden);
  const n = $('.ct-here', CT.root); if (n) n.textContent = CT.state === 'on' ? `${CT.n} here` : CT.state === 'full' ? 'Room is full' : navigator.onLine === false ? 'No connection' : 'Connecting…';
}
// an emoji floats up over the chat, on everyone's screen at once
function ctBurst(e) {
  if (!CT.root || !CT_EMO.includes(e) || !canMove()) return; const w = $('.ct-list', CT.root)?.parentElement; if (!w || $$('.ct-fl', w).length > 24) return;
  for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.className = 'ct-fl'; s.textContent = e; s.style.right = 14 + Math.random() * 70 + 'px'; w.append(s); const x = (Math.random() - .5) * 60; s.animate([{ opacity: 0, transform: 'translateY(0) scale(.6)' }, { opacity: 1, offset: .15 }, { opacity: 0, transform: `translate(${x}px, -${180 + Math.random() * 120}px) scale(1.15)` }], { duration: 1500 + Math.random() * 500, delay: i * 110, easing: 'ease-out', fill: 'both' }).onfinish = () => s.remove(); }
}

/* the line to the room */
const ctGone = () => !CT.root?.isConnected;
async function ctOpen() {
  const me = ctMe(), root = CT.root, gid = CT.gid; if (!me?.code) return;
  const sy = await lazy('sync'), { id, key } = await sy.syKeysFor(me.code, 'fullcourt-chat-1'); if (ctGone() || CT.root !== root) return;
  CT.key = key; CT.state = 'wait'; ctDraw();
  const ws = CT.ws = new WebSocket(`${FC_API.replace(/^http/, 'ws')}/api/chat/${id}?g=${gid}`), read = async x => { let o = null; try { o = await sy.syOpen(key, x.d); } catch (e) {} return { id: x.id, at: x.at, o }; };
  const beat = setInterval(() => { if (ctGone() || CT.ws !== ws) ws.close(); else if (ws.readyState === 1) ws.send('ping'); }, 20e3);
  let got = false;
  ws.onmessage = async e => {
    if (e.data === 'pong' || CT.ws !== ws) return; const m = JSON.parse(e.data);
    if (m.t === 'all') { got = true; CT.tries = 0; const l = await Promise.all(m.list.map(read)); if (CT.ws !== ws) return; for (const x of l) CT.msgs.set(x.id, x); CT.n = m.n; CT.state = 'on'; ctDraw(!ctBox()?._seen); const b = ctBox(); if (b) b._seen = true; }
    else if (m.t === 'm') { const x = await read(m); if (CT.ws !== ws) return; CT.msgs.set(x.id, x); ctDraw(x.o?.u === me.me && x.o?.k === 'say'); }
    else if (m.t === 'n') { CT.n = m.n; ctDraw(); }
    else if (m.t === 'b') { const x = await read(m); ctBurst(x.o?.e); }
    else if (m.t === 'slow') toast('Slow down a little');
  };
  ws.onclose = () => { clearInterval(beat); if (CT.ws !== ws) return; CT.ws = null; if (ctGone()) return; CT.state = 'wait'; ctDraw(); CT.tries++; setTimeout(() => { if (!CT.ws && !ctGone() && CT.root === root) ctOpen(); }, Math.min(30e3, 800 * 2 ** CT.tries) * (got ? 1 : 1.5)); };
}
async function ctSend(o, t = 'm') {
  if (CT.ws?.readyState !== 1) { toast('Not connected yet. Try again in a second'); return false; }
  const sy = await lazy('sync'); CT.ws?.send(JSON.stringify({ t, d: await sy.syLock(CT.key, o) })); return true;
}

function ctSetup(root, why) {
  const me = ctMe() || {};
  root.innerHTML = `<form class="ct-set"><h4>${why === 'name' ? 'Change your name' : 'A chat for you and your friends'}</h4>${why === 'name' ? '' : '<p>Start a room, then send the code to whoever you want in it. Only people with the code can read it.</p>'}
    <label>Your name<input name="n" maxlength="20" autocomplete="nickname" value="${esc(me.name || '')}" placeholder="What friends call you"></label>
    ${why === 'name' ? '<div class="ct-go"><button class="btn sm">Save</button><button class="link-btn" type="button" data-ctback>Cancel</button></div>' : `<label>Room code, if a friend sent one<input name="c" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label>
    <div class="ct-go"><button class="btn sm">Start or join</button></div>`}</form>`;
}
function ctRoom(root) {
  const me = ctMe();
  root.innerHTML = `<div class="ct-top"><span class="ct-here">Connecting…</span><button class="link-btn" data-ctinv>Invite</button><details class="ct-more"><summary aria-label="Room options">•••</summary><div><button data-ctname>Change your name</button><button data-ctleave>Leave this room</button></div></details></div>
    <div class="ct-wrap"><div class="ct-list" role="log" aria-live="polite"></div><button class="ct-down" data-ctdown hidden>New messages ↓</button></div>
    <form class="ct-in"><div class="ct-q">${CT_EMO.slice(0, 3).map(e => `<button type="button" data-ctq="${e}" aria-label="Send ${e} to everyone">${e}</button>`).join('')}</div><input name="x" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="Say something as ${esc(me.name)}…" aria-label="Message"><button class="btn sm">Send</button></form>`;
  ctDraw(true); ctOpen();
}
function drawChat(pane, d, sides, id) {
  CT.d = d; CT.sides = sides;
  if (CT.root && CT.root.parentElement === pane && CT.gid === String(id)) { ctDraw(); return; } // a live refresh: new plays only
  const old = CT.ws; CT.ws = null; old?.close(); Object.assign(CT, { gid: String(id), msgs: new Map(), n: 0, tries: 0, pick: '', state: 'wait' });
  const root = CT.root = document.createElement('div'); root.className = 'ct'; pane.replaceChildren(root);
  if (ctMe()?.code) ctRoom(root); else ctSetup(root);
  root.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target;
    if (f.matches('.ct-in')) { const x = f.x.value.trim(); if (!x) return; f.x.value = ''; const me = ctMe(); if (!await ctSend({ k: 'say', u: me.me, n: me.name, t: ctTeam(), x, c: ctClock() })) f.x.value = x; return; }
    const name = f.n.value.trim(), me = ctMe() || {}; if (!name) { toast('Add your name first'); f.n.focus(); return; }
    const sy = await lazy('sync'); let code = me.code;
    if (f.c) { const typed = f.c.value.trim(); code = typed ? sy.syCode(typed) : [...crypto.getRandomValues(new Uint8Array(16))].map(x => sy.SY_ABC[x % 32]).join(''); if (!code) { toast('A room code is 16 letters and numbers'); return; } }
    const start = !me.code && !f.c?.value.trim();
    ctSave({ code, name, me: me.me || [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join('') });
    const o = CT.ws; CT.ws = null; o?.close(); ctRoom(root); if (start) toast('Room started. Tap Invite to send friends the code');
  });
  root.addEventListener('click', async e => {
    const on = q => e.target.closest(`[${q}]`); let b;
    if ((b = on('data-ctq'))) { ctBurst(b.dataset.ctq); ctSend({ e: b.dataset.ctq }, 'b'); springIn(b); }
    else if ((b = on('data-ctre'))) { const [to, em] = b.dataset.ctre.split('|'), me = ctMe(); CT.pick = ''; if (!b.classList.contains('me')) ctBurst(em); ctSend({ k: 're', u: me.me, to, e: em, on: !b.classList.contains('me') }); }
    else if ((b = on('data-ctpick'))) { CT.pick = CT.pick === b.dataset.ctpick ? '' : b.dataset.ctpick; ctDraw(); }
    else if (on('data-ctdown')) { const l = ctBox(); on('data-ctdown').hidden = true; l.scrollTo({ top: l.scrollHeight, behavior: canMove() ? 'smooth' : 'auto' }); }
    else if (on('data-ctinv')) {
      const code = (await lazy('sync')).syShow(ctMe().code), text = `Join my Fullcourt chat: open https://larosa023.github.io/fullcourt/, tap a live game, then the chat button at the top, and enter ${code}`;
      try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast(`Invite copied. The code is ${code}`); } } catch (x) { if (x?.name !== 'AbortError') toast(`Send friends this code: ${code}`); }
    }
    else if (on('data-ctname')) { const o = CT.ws; CT.ws = null; o?.close(); ctSetup(root, 'name'); }
    else if (on('data-ctback')) ctRoom(root);
    else if ((b = on('data-ctleave'))) { if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to leave'; return; } const me = ctMe(); ctSave({ name: me.name, me: me.me }); const o = CT.ws; CT.ws = null; o?.close(); CT.msgs.clear(); ctSetup(root); }
  });
}
