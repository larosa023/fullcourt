/* ---------------- chat (its own panel, from the More menu or the button on a game) ----------------
   One room for everybody who uses Fullcourt; api/chat.mjs runs it and keeps a week's worth. Opened from a game, that
   game's big late plays show up between the messages so people can react to them, and only that game's messages show. */
const CT_EMO = ['🔥', '😤', '😂', '💀', '👏'];
const CT = { root: null, ws: null, you: '', list: new Map(), re: new Map(), n: 0, tries: 0, pick: '', d: null, sides: [], state: 'off', pics: [], sending: false, pend: new Map(), typing: new Map(), seen: 0, draft: '' };
const ctMe = () => { const v = LS_JSON('fc-chat') || {}; return /^[0-9a-f]{32}$/.test(v.k || '') ? v : { ...v, k: '' }; };
const ctSave = v => lsSet('fc-chat', JSON.stringify(v));
const ctHue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const ctClock = () => { const st = CT.d?.header?.competitions?.[0]?.status; return st?.type?.state === 'in' && st.period ? `${perLabel(st.period)} ${st.displayClock || ''}`.trim() : ''; };
const ctGame = () => CT.sides.length ? `${CT.sides[0].abbr} @ ${CT.sides[1].abbr}` : '';
const ctTeam = () => (favId && S.teams[favId]?.abbr) || '';
const ctWhen = at => { const t = fmtTime(new Date(at).toISOString()); return Date.now() - at < 12 * 36e5 ? t : `${new Date(at).toLocaleDateString('en-US', { weekday: 'short' })} ${t}`; };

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
const ctMuted = () => new Set(ctMe().mute || []);
// opened from a game, the chat shows only what was said about that game: messages tagged with the same matchup,
// sent from 6 hours before tip-off to 8 hours after (so a rematch later in the week, or the same letters in another
// league, stay out). Opened from the More menu it shows everything
function ctHere(m) {
  if (!CT.sides.length) return true; if (m.g !== ctGame()) return false;
  const tip = Date.parse(CT.d?.header?.competitions?.[0]?.date || '');
  return !tip || (m.at > tip - 6 * 36e5 && m.at < tip + 8 * 36e5);
}
function ctChips(id, always) {
  const t = CT.re.get(id), list = CT_EMO.map((e, i) => [e, t?.get(e)?.size || 0, !!t?.get(e)?.has(CT.you), i]).filter(([, n, , i]) => n || CT.pick === id || (always && i < 2));
  return list.length ? `<div class="ct-rx">${list.map(([e, n, mine]) => `<button data-ctre="${esc(id)}|${e}" class="${mine ? 'me' : ''}" aria-pressed="${mine}">${e}${n ? ` ${n}` : ''}</button>`).join('')}</div>` : '';
}
// what's on screen, top to bottom: { k: its key, h: its html }. Messages one person sends in a row share one name line
const ctDay = at => { const d = ms => dfmt('en-CA', { timeZone: UTZ }, new Date(ms)), k = d(at); return k === d(Date.now()) ? 'Today' : k === d(Date.now() - 864e5) ? 'Yesterday' : new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: UTZ }); };
function ctItems() {
  const mute = ctMuted(), msgs = [...CT.list.values()].filter(m => !mute.has(m.u) && ctHere(m)), out = [];
  const all = [...msgs.map(m => ({ at: m.at, m })), ...ctPlays().map(p => ({ at: p.at, p })), ...[...CT.pend.values()].map(m => ({ at: m.at, m }))].sort((a, b) => a.at - b.at);
  let day = '', was = null, marked = false;
  for (const x of all) {
    const d = ctDay(x.at); if (d !== day) { out.push({ k: 'd' + d, h: `<div class="ct-day"><span>${esc(d)}</span></div>` }); day = d; was = null; }
    if (x.p) { out.push({ k: x.p.id, h: ctPlay(x.p, ctChips) }); was = null; continue; }
    const m = x.m;
    if (!marked && CT.seen && m.id > CT.seen && m.u !== CT.you) { marked = true; was = null; out.push({ k: 'new', h: '<div class="ct-mark"><span>New</span></div>' }); }
    const more = was && was.u === m.u && was.n === m.n && was.g === m.g && m.at - was.at < 5 * 60e3;
    out.push({ k: m.q ? 'q' + m.q : 'm' + m.id, h: ctMsg(m, more) }); was = m;
  }
  if (!msgs.length && !CT.pend.size && CT.state === 'on') out.push({ k: 'none', h: `<p class="ct-none">${CT.sides.length ? 'Nobody has said anything about this game yet' : 'Nobody has said anything this week'}. Go first.</p>` });
  return out;
}
function ctPlay({ id, p, tie, ahead }, rx) {
  const s = CT.sides.find(s => String(s.id) === String(p.team?.id)), sc = `${CT.sides[0].abbr} ${p.awayScore}, ${CT.sides[1].abbr} ${p.homeScore}`;
  return `<div class="ct-play">${s ? logo(s.abbr, 56) : ''}<div><b>${esc((p.text || '').replace(/\s*\([^)]*\)\s*$/, ''))}</b><small>${sc} · ${esc(perLabel(p.period?.number || 0))} ${esc(p.clock?.displayValue || '')}${tie ? ' · Tied' : ahead ? ' · Takes the lead' : ''}</small></div>${rx(id, true)}</div>`;
}
// a picture in a message: its space is held before it loads, so the chat doesn't jump
const ctSrc = id => `${FC_API}/api/chat/pic/${id}`;
function ctPic(m) {
  const p = /^([0-9a-f]{24})\|(\d+)\|(\d+)$/.exec(m.p || ''); if (!p) return '';
  const w = Math.max(1, +p[2]), h = Math.max(1, +p[3]), k = Math.min(1, 280 / w, 300 / h);
  return `<button class="ct-pic" data-ctpic="${p[1]}" style="width:${Math.max(60, Math.round(w * k))}px;aspect-ratio:${w}/${h}" aria-label="Open ${esc(m.n)}'s picture"><img src="${esc(ctSrc(p[1]))}" alt="Picture from ${esc(m.n)}" loading="lazy" decoding="async" draggable="false"></button>`;
}
function ctView(id) {
  const v = document.createElement('dialog'); v.className = 'ct-view'; v.innerHTML = `<img src="${esc(ctSrc(id))}" alt="Picture, full size"><button class="icon-btn" aria-label="Close picture">${ICON.close}</button>`;
  v.addEventListener('click', () => v.close()); v.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation(); }); v.addEventListener('close', () => v.remove()); document.body.append(v); v.showModal();
}
/* sending pictures: shrunk on this device first, which also drops what a photo says about where it was taken */
async function ctShrink(file) {
  if (file.type === 'image/gif' && file.size < 1.5e6) { const b = await createImageBitmap(file); return { blob: file, w: b.width, h: b.height }; } // kept as it is, so it still moves
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error("That picture can't be opened here"); }
  for (let max = 1600, q = .84; ; max *= .75, q -= .08) {
    const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const x = c.getContext('2d'), to = t => new Promise(r => c.toBlob(r, t, Math.max(.5, q))); x.drawImage(b, 0, 0, c.width, c.height);
    let blob = await to('image/webp'); if (blob?.type !== 'image/webp') { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); blob = await to('image/jpeg'); }
    if (!blob) throw new Error("That picture can't be opened here"); if (blob.size < 1.5e6 || max < 500) return { blob, w: c.width, h: c.height };
  }
}
function ctAdd(files) {
  const f = $('.ct-in', CT.root), pics = [...files].filter(x => /^image\//.test(x.type) || /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(x.name || '')); if (!f || !pics.length) return false;
  if (CT.pics.length + pics.length > 4) toast('Up to 4 pictures at a time');
  CT.pics.push(...pics.slice(0, 4 - CT.pics.length).map(file => ({ file, url: URL.createObjectURL(file) }))); ctTray(); f.x.focus({ preventScroll: true }); return true;
}
function ctTray() {
  const t = CT.root && $('.ct-tray', CT.root); if (!t) return; const box = ctBox(), low = box.scrollHeight - box.scrollTop - box.clientHeight < 60; t.hidden = !CT.pics.length;
  t.innerHTML = CT.pics.map((p, i) => `<span><img src="${esc(p.url)}" alt="Picture ${i + 1} to send"><button type="button" data-ctdrop="${i}" aria-label="Remove picture ${i + 1}">${ICON.close}</button></span>`).join('');
  if (low) box.scrollTop = box.scrollHeight;
}
const ctClear = () => { CT.pics.forEach(p => URL.revokeObjectURL(p.url)); CT.pics = []; ctTray(); };
// on screen straight away, marked as sent once it comes back from the chat
function ctSay(o, q = Math.random().toString(36).slice(2, 12)) {
  const m = { q, u: CT.you, at: Date.now(), ...o }; CT.pend.set(q, m); ctDraw(true);
  const fail = () => { if (CT.pend.get(q) === m) { m.bad = true; ctDraw(); } };
  if (CT.ws?.readyState === 1) { CT.ws.send(JSON.stringify({ ...o, q })); setTimeout(fail, 8000); } else fail();
}
async function ctPost(f) {
  const x = f.x.value.trim(), pics = CT.pics; if ((!x && !pics.length) || CT.sending) return;
  const say = (x, p = '') => ctSay({ t: 'say', n: ctMe().name, f: ctTeam(), x, c: ctClock(), g: ctGame(), p }); ctTold = 0;
  if (!pics.length) { say(x); CT.last = x; f.x.value = CT.draft = ''; return; }
  const b = $('button.btn', f); CT.sending = true; b.disabled = true; b.textContent = 'Sending…';
  try {
    for (let first = true; CT.pics.length; first = false) {
      const { blob, w, h } = await ctShrink(CT.pics[0].file), r = await fetch(`${FC_API}/api/chat/pic?k=${ctMe().k}`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob }).then(r => r.json());
      if (!r.ok) throw new Error(r.error); say(first ? x : '', `${r.id}|${w}|${h}`);
      if (first) { CT.last = x; f.x.value = ''; } URL.revokeObjectURL(CT.pics.shift().url); ctTray();
    }
  } catch (e) { toast(e instanceof TypeError ? "Couldn't send the picture. Check your connection" : e.message); }
  CT.sending = false; b.disabled = false; b.textContent = 'Send';
}
function ctMsg(m, more) {
  const mine = m.u === CT.you || !m.id, id = 'm' + m.id, open = !!m.id && CT.pick === id;
 const big = !m.p && /^(?:\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]*(?:\u200D\p{Extended_Pictographic}\uFE0F?)*\s*){1,4}$/u.test(m.x);
  return `<div class="ct-m${mine ? ' mine' : ''}${more ? ' more' : ''}${big ? ' big' : ''}${m.id ? '' : m.bad ? ' bad' : ' wait'}"><i class="ct-av" style="--h:${ctHue(m.u)}">${esc([...m.n][0]?.toUpperCase() || '?')}</i><div class="ct-b"><div class="ct-n"><b>${esc(m.n)}</b>${m.f ? `<em>${esc(m.f)}</em>` : ''}<small>${esc(ctWhen(m.at))}${m.g ? ` · ${esc(m.g)}${m.c ? ' ' + esc(m.c) : ''}` : ''}</small></div>${ctPic(m)}${m.x ? `<button class="ct-x" data-ctpick="${id}" aria-expanded="${open}" title="React, mute or report">${esc(m.x)}</button>` : `<button class="ct-mo" data-ctpick="${id}" aria-expanded="${open}">React or more</button>`}${m.id ? ctChips(id) : ''}${m.bad ? `<button class="ct-again" data-ctagain="${m.q}">Didn't send. Tap to try again</button>` : ''}${open ? `<div class="ct-act">${mine ? `<button data-ctdel="${m.id}">Delete</button>` : `<button data-ctmute="${esc(m.u)}|${esc(m.n)}">Mute ${esc(m.n)}</button><button data-ctrep="${m.id}">Report</button>`}</div>` : ''}</div></div>`;
}
const ctBox = () => CT.root && $('.ct-list', CT.root);
// draws once per frame however many messages arrive, and touches only the ones that changed
let ctJump = false, ctFrame = 0;
function ctDraw(jump) {
  ctJump = ctJump || !!jump; if (ctFrame) return;
  ctFrame = document.hidden ? setTimeout(ctPaint, 50) : requestAnimationFrame(ctPaint);
}
function ctPaint() {
  ctFrame = 0; const jump = ctJump; ctJump = false; const box = ctBox(); if (!box?.isConnected) return;
  const low = jump || box.scrollHeight - box.scrollTop - box.clientHeight < 60, items = ctItems(), had = box._has || (box._has = new Map()), first = !had.size, keep = new Set(items.map(x => x.k)), fresh = [];
  for (const [k, x] of had) if (!keep.has(k)) { x.el.remove(); had.delete(k); }
  let at = box.firstElementChild;
  for (const { k, h } of items) {
    let x = had.get(k);
    if (!x || x.h !== h) {
      const t = document.createElement('template'); t.innerHTML = h; const n = t.content.firstElementChild;
      if (x) { x.el.className = n.className; morphDom(x.el, n); x.h = h; } else { x = { h, el: n }; had.set(k, x); fresh.push(n); }
    }
    if (x.el === at) at = at.nextElementSibling; else box.insertBefore(x.el, at);
  }
  if (!first && fresh.length < 6 && canMove()) fresh.forEach(x => x.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }));
  const mark = jump && $('.ct-mark', box);
  if (mark && box.scrollHeight - mark.offsetTop > box.clientHeight) box.scrollTop = mark.offsetTop - 12; else if (low) box.scrollTop = box.scrollHeight;
  const pill = $('.ct-down', CT.root); if (pill) pill.hidden = box.scrollHeight - box.scrollTop - box.clientHeight < 60 || !(fresh.length || mark || !pill.hidden);
  ctHead(); ctSeen();
}
function ctHead() {
  const n = CT.root && $('.ct-here', CT.root); if (!n) return;
  const t = CT.state === 'on' ? `${CT.n} here now` : navigator.onLine === false ? 'No connection' : 'Connecting…'; if (n.textContent !== t) n.textContent = t;
}
// what you've read on this device, for the New line and the unread count (only the whole chat counts: a game's shows part of it)
function ctSeen() {
  const box = ctBox(); if (!box?.isConnected || !CT.ws || CT.state !== 'on' || CT.sides.length || document.hidden || box.scrollHeight - box.scrollTop - box.clientHeight > 80) return;
  const top = Math.max(0, ...CT.list.keys()); if (top > +(lsGet('fc-chat-seen') || 0)) { lsSet('fc-chat-seen', String(top)); chatUnread(0); }
}
// the last messages are kept here, so the chat opens with them already there
const ctKeep = () => { if (CT.you && CT.list.size) lsSet('fc-chat-last', JSON.stringify({ you: CT.you, l: [...CT.list.values()].slice(-60) })); };
// "Slayer is typing": told at most every 3 seconds, and forgotten after 5
function ctTypes() {
  const el = CT.root && $('.ct-ty', CT.root); if (!el) return; const now = Date.now(); for (const [u, x] of CT.typing) if (now - x.at > 5000) CT.typing.delete(u);
  const mute = ctMuted(), l = [...CT.typing].filter(([u, x]) => !mute.has(u) && (!CT.sides.length || x.g === ctGame())).map(([, x]) => x.n), t = l.length > 2 ? 'Several people are typing' : l.length ? `${l.join(' and ')} ${l.length > 1 ? 'are' : 'is'} typing` : '';
  if (el.textContent !== t) { el.textContent = t; el.classList.toggle('on', !!t); }
  clearTimeout(CT.tyT); if (l.length) CT.tyT = setTimeout(ctTypes, 1200);
}
let ctTold = 0;
const ctTell = () => { if (Date.now() - ctTold < 3000 || CT.ws?.readyState !== 1) return; ctTold = Date.now(); CT.ws.send(JSON.stringify({ t: 'ty', n: ctMe().name, g: ctGame() })); };
// an emoji floats up over the chat, on everyone's screen at once
function ctBurst(e) {
  if (!CT.root || !CT_EMO.includes(e) || !canMove()) return; const w = $('.ct-list', CT.root)?.parentElement; if (!w || $$('.ct-fl', w).length > 24) return;
  for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.className = 'ct-fl'; s.textContent = e; s.style.right = 14 + Math.random() * 70 + 'px'; w.append(s); const x = (Math.random() - .5) * 60; s.animate([{ opacity: 0, transform: 'translateY(0) scale(.6)' }, { opacity: 1, offset: .15 }, { opacity: 0, transform: `translate(${x}px, -${180 + Math.random() * 120}px) scale(1.15)` }], { duration: 1500 + Math.random() * 500, delay: i * 110, easing: 'ease-out', fill: 'both' }).onfinish = () => s.remove(); }
}

/* the line to the room */
const ctGone = () => !CT.root?.isConnected;
function ctReact(to, e, u, on) { const t = CT.re.get(to) || CT.re.set(to, new Map()).get(to), s = t.get(e) || t.set(e, new Set()).get(e); on ? s.add(u) : s.delete(u); }
function ctOpen() {
  const me = ctMe(), root = CT.root; if (!me.name || !me.k) return;
  CT.state = 'wait'; ctDraw();
  const ws = CT.ws = new WebSocket(`${FC_API.replace(/^http/, 'ws')}/api/chat?k=${me.k}`);
  const beat = setInterval(() => { if (ctGone() || CT.ws !== ws) ws.close(); else if (ws.readyState === 1) ws.send('ping'); }, 20e3);
  ws.onmessage = e => {
    if (e.data === 'pong' || CT.ws !== ws) return; const m = JSON.parse(e.data);
    if (m.t === 'all') { const first = !CT.you, was = CT.fresh; Object.assign(CT, { tries: 0, you: m.you, n: m.n, state: 'on', list: new Map(m.list.map(x => [x.id, x])), re: new Map() }); m.re.forEach(r => ctReact(...r, true)); if (first && !CT.seen) CT.seen = +(lsGet('fc-chat-seen') || 0); CT.fresh = false; ctDraw(first || was); ctKeep(); }
    else if (m.t === 'say') { CT.list.set(m.id, m); if (CT.list.size > 420) CT.list.delete(CT.list.keys().next().value); if (m.q) CT.pend.delete(m.q); CT.typing.delete(m.u); ctTypes(); ctDraw(); }
    else if (m.t === 'ty') { CT.typing.set(m.u, { n: m.n, g: m.g, at: Date.now() }); ctTypes(); }
    else if (m.t === 're') { ctReact(m.to, m.e, m.u, m.on); ctDraw(); }
    else if (m.t === 'gone') { CT.list.delete(m.id); ctDraw(); }
    else if (m.t === 'n') { CT.n = m.n; ctHead(); }
    else if (m.t === 'b') ctBurst(m.e);
    else if (m.t === 'no') { toast(m.why); if (m.q) CT.pend.delete(m.q); ctDraw(); const f = $('.ct-in', root); if (f && !f.x.value && CT.last) f.x.value = CT.last; if (/name/.test(m.why)) ctSetup(root); }
  };
  ws.onclose = () => { clearInterval(beat); if (CT.ws !== ws) return; CT.ws = null; if (ctGone()) return; CT.state = 'wait'; ctDraw(); CT.tries++; setTimeout(() => { if (!CT.ws && !ctGone() && CT.root === root) ctOpen(); }, Math.min(30e3, 800 * 2 ** CT.tries)); };
}
const ctHang = () => { ctKeep(); const o = CT.ws; CT.ws = null; o?.close(); };
function ctSend(o) { if (CT.ws?.readyState !== 1) { toast('Not connected yet. Try again in a second'); return false; } CT.ws.send(JSON.stringify(o)); return true; }

function ctSetup(root) {
  const me = ctMe();
  root.innerHTML = `<form class="ct-set"><h4>${me.name ? 'Change your name' : 'Join the chat'}</h4><p>${me.name ? 'New messages use the new name.' : 'One chat for everyone on Fullcourt. Anyone can read what you post, so leave out anything private.'}</p>
    <label>Your name<input name="n" maxlength="20" autocomplete="nickname" value="${esc(me.name || '')}" placeholder="What people will see"></label>
    <div class="ct-go"><button class="btn sm">${me.name ? 'Save' : 'Join'}</button>${me.name && me.k ? '<button class="link-btn" type="button" data-ctback>Cancel</button>' : ''}</div></form>`;
}
function ctRoom(root) {
  const me = ctMe();
  root.innerHTML = `<div class="ct-top"><span class="ct-here">Connecting…</span><details class="ct-more"><summary aria-label="Chat options">•••</summary><div><button data-ctname>Change your name</button><button data-ctunmute>Unmute everyone</button></div></details></div>
    <div class="ct-wrap"><div class="ct-list" role="log" aria-live="polite"></div><button class="ct-down" data-ctdown hidden>New messages ↓</button></div><div class="ct-ty" aria-live="polite"></div>
    <div class="ct-tray" hidden></div>
    <form class="ct-in"><label class="ct-add" title="Add a picture"><input type="file" name="f" accept="image/*" multiple aria-label="Add a picture"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 5 4"/></svg></label><div class="ct-q">${CT_EMO.slice(0, 3).map(e => `<button type="button" data-ctq="${e}" aria-label="Send ${e} to everyone">${e}</button>`).join('')}</div><input name="x" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="Say something as ${esc(me.name)}…" aria-label="Message"><button class="btn sm">Send</button></form>`;
  CT.you = ''; CT.seen = 0; CT.fresh = false; const c = LS_JSON('fc-chat-last');
  if (c?.l?.length) { CT.you = c.you; CT.fresh = true; CT.seen = +(lsGet('fc-chat-seen') || 0); CT.list = new Map(c.l.filter(m => m.at > Date.now() - 7 * 864e5).map(m => [m.id, m])); }
  const f = $('.ct-in', root); if (CT.draft) f.x.value = CT.draft; f.x.addEventListener('input', () => { CT.draft = f.x.value; if (f.x.value.trim()) ctTell(); });
  $('.ct-list', root).addEventListener('scroll', () => { const b = ctBox(); if (b && b.scrollHeight - b.scrollTop - b.clientHeight < 60) { const d = $('.ct-down', root); if (d) d.hidden = true; ctSeen(); } }, { passive: true });
  ctTray(); ctDraw(true); ctOpen();
}
// d and sides: the game it was opened from, if any
function drawChat(pane, d, sides) {
  CT.d = d || null; CT.sides = sides || [];
  if (CT.root && CT.root.parentElement === pane) { ctDraw(); return; } // a live refresh: new plays only
  ctHang(); ctClear(); Object.assign(CT, { list: new Map(), re: new Map(), pend: new Map(), typing: new Map(), n: 0, tries: 0, pick: '', state: 'wait' });
  const root = CT.root = document.createElement('div'); root.className = 'ct'; pane.replaceChildren(root);
  const me = ctMe(); if (me.name && me.k) ctRoom(root); else ctSetup(root);
  root.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target;
    if (f.matches('.ct-in')) { ctPost(f); return; }
    const name = f.n.value.trim(), me = ctMe(); if (!name) { toast('Add your name first'); f.n.focus(); return; }
    ctSave({ name, k: me.k || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), mute: me.mute || [] });
    ctHang(); ctRoom(root);
  });
  root.addEventListener('change', e => { if (e.target.name === 'f') { ctAdd(e.target.files); e.target.value = ''; } });
  // paste anywhere in the chat, or drag pictures onto it
  const sheet = pane.closest('.sheet');
  sheet.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length && ctAdd(f)) e.preventDefault(); });
  sheet.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); root.classList.add('over'); } });
  sheet.addEventListener('dragleave', e => { if (!sheet.contains(e.relatedTarget)) root.classList.remove('over'); });
  sheet.addEventListener('drop', e => { root.classList.remove('over'); if (e.dataTransfer?.files?.length) { e.preventDefault(); if (!ctAdd(e.dataTransfer.files)) toast('Only pictures can be sent'); } });
  root.addEventListener('click', e => {
    const on = q => e.target.closest(`[${q}]`); let b;
    if ((b = on('data-ctq'))) { if (ctSend({ t: 'b', e: b.dataset.ctq })) ctBurst(b.dataset.ctq); springIn(b); }
    else if ((b = on('data-ctre'))) { const [to, em] = b.dataset.ctre.split('|'), add = !b.classList.contains('me'); CT.pick = ''; if (ctSend({ t: 're', to, e: em, on: add }) && add) ctBurst(em); ctDraw(); }
    else if ((b = on('data-ctpick'))) { CT.pick = CT.pick === b.dataset.ctpick ? '' : b.dataset.ctpick; ctDraw(); }
    else if ((b = on('data-ctpic'))) ctView(b.dataset.ctpic);
    else if ((b = on('data-ctdrop'))) { if (!CT.sending) { URL.revokeObjectURL(CT.pics.splice(+b.dataset.ctdrop, 1)[0].url); ctTray(); } }
    else if ((b = on('data-ctagain'))) { const m = CT.pend.get(b.dataset.ctagain); if (m) { CT.pend.delete(m.q); const { q, u, at, bad, ...o } = m; ctSay(o, q); } }
    else if (on('data-ctdown')) { const l = ctBox(); on('data-ctdown').hidden = true; l.scrollTo({ top: l.scrollHeight, behavior: canMove() ? 'smooth' : 'auto' }); }
    else if ((b = on('data-ctdel'))) ctSend({ t: 'del', id: +b.dataset.ctdel });
    else if ((b = on('data-ctrep'))) { if (ctSend({ t: 'rep', id: +b.dataset.ctrep })) { CT.list.delete(+b.dataset.ctrep); ctDraw(); toast('Reported, and hidden for you'); } }
    else if ((b = on('data-ctmute'))) { const [u, n] = [b.dataset.ctmute.slice(0, 12), b.dataset.ctmute.slice(13)], me = ctMe(); ctSave({ ...me, mute: [...new Set([...(me.mute || []), u])].slice(-200) }); CT.pick = ''; ctDraw(); toast(`${n} is muted`); }
    else if (on('data-ctunmute')) { ctSave({ ...ctMe(), mute: [] }); $('.ct-more', root).open = false; ctDraw(); toast('Nobody is muted'); }
    else if (on('data-ctname')) { ctHang(); ctSetup(root); }
    else if (on('data-ctback')) ctRoom(root);
  });
}
