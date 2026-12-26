/* Mock Draft (NBA and WNBA). draft.json is built daily on GitHub (tools/draft.mjs, branch draft-data): the draft
   order from the standings, each team's needs, and the prospect board (Fullcourt's, from college stats, until ESPN
   publishes its own). Fullcourt fills every pick (best player available, nudged toward what the team needs); any pick
   you change stays yours, and the picks after it re-flow around it. Your picks and lottery result are kept per browser. */

const DRAFT_URL = 'https://raw.githubusercontent.com/larosa023/fullcourt/draft-data/draft.json';
const DRAFT_LS = 'fc-draftdata';
let draftP = null;
function loadDraft() {
  if (draftP) return draftP;
  let c = null; try { c = JSON.parse(localStorage.getItem(DRAFT_LS) || 'null'); } catch (e) {}
  const fresh = () => fetch(`${DRAFT_URL}?t=${Math.floor(Date.now() / 3600e3)}`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(d => { try { localStorage.setItem(DRAFT_LS, JSON.stringify({ at: Date.now(), d })); } catch (e) {} return d; });
  if (c?.d && Date.now() - c.at < 6 * 3600e3) draftP = Promise.resolve(c.d);
  else draftP = fresh().catch(e => { draftP = null; if (c?.d) return c.d; throw e; });
  draftP = draftP.then(d => { if (d.nba) dNorm('nba', d.nba); if (d.wnba) dNorm('wnba', d.wnba); return d; });
  return draftP;
}
const DCOL = { nba: 'mens-college-basketball', wnba: 'womens-college-basketball' };
const DWEB = lg => `https://site.web.api.espn.com/apis/common/v3/sports/basketball/${DCOL[lg]}`;
const dHead = (lg, id, w = 200) => { const own = ownHead(id, DCOL[lg]); if (own) return own; const px = hsW(w), b = px <= 120 ? 96 : px <= 200 ? 200 : 400; return CDN(`/i/headshots/${DCOL[lg]}/players/full/${id}.png`, b, Math.round(b * 254 / 350)); };
const dSchool = (tid, s = 40) => tid ? `<img class="dr-sch" src="${CDN(`/i/teamlogos/ncaa/500/${tid}.png`, imgBucket(s), imgBucket(s))}" alt="" loading="lazy" draggable="false" onerror="this.remove()">` : '';
function dFace(lg, p, cls, w) {
  const mono = `<div class="${cls} dr-mono"${p.color ? ` style="--mc:#${p.color}"` : ''}><span>${esc(initials(p.name))}</span></div>`;
  if (!p.head) return mono;
  return `<img class="${cls}" src="${dHead(lg, p.id, w)}" alt="${esc(p.name)}" loading="lazy" draggable="false" onerror="this.outerHTML=this.dataset.fb" data-fb="${mono.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`;
}
// "Projected" order (NBA): the standings at the end of the season as Playoff Odds sees them (m/sim.js, thousands of
// simulated seasons), instead of today's. Same rules: the 14 teams outside each conference's top 8 make the lottery.
let DPROJ = (() => { try { return localStorage.getItem('fc-draftproj') === '1'; } catch (e) { return false; } })();
const projCache = {};
async function dGet(lg) {
  const D = await loadDraft(), L = D[lg]; if (!L || lg !== 'nba' || !DPROJ) return { D, L };
  if (!projCache[D.updated]) projCache[D.updated] = lazy('sim').then(m => m.projectedRecords('nba')).then(P => dProject(L, P)).catch(() => null);
  return { D, L: (await projCache[D.updated]) || L };
}
function dProject(L, P) {
  const all = Object.keys(L.teams).filter(a => P[a]); if (all.length < 30) return null;
  const by = (a, b) => P[a].w - P[b].w;
  const lottery = [0, 1].flatMap(c => all.filter(a => P[a].conf === c).sort((a, b) => P[b].w - P[a].w).slice(8)).sort(by);
  const r1 = [...lottery, ...all.filter(a => !lottery.includes(a)).sort(by)], worst = all.slice().sort(by);
  let i1 = 0, i2 = 0; const order = L.order.map(x => ({ ...x, team: x.round === 1 ? r1[i1++] : worst[i2++ % worst.length] }));
  const teams = Object.fromEntries(Object.entries(L.teams).map(([a, t]) => { const w = Math.round(P[a]?.w ?? t.w); return [a, { ...t, pw: w, pl: Math.round(P[a] ? P[a].w + P[a].l : t.w + t.l) - w }]; }));
  return { ...L, order, lottery, teams, proj: true, _k: 'nba-proj', _n: true };
}
const dRec = (L, t) => L.proj && t.pw != null ? `${t.pw}-${t.pl} proj.` : `${t.w}-${t.l}`;
const dPct = v => v == null ? '–' : (v * 100).toFixed(0) + '%';
const d1 = v => v == null ? '–' : (+v).toFixed(1);
const TAG_NAME = { shooter: 'Shooter', playmaker: 'Playmaker', rebounder: 'Rebounder', rim: 'Rim protector', defender: 'Disruptor' };
const NEED_TAG = { Shooting: 'shooter', Rebounding: 'rebounder', Playmaking: 'playmaker', 'Rim protection': 'rim', Defense: 'defender', 'Ball security': 'playmaker' };
const NEED_POS = { 'Guard depth': 'G', 'Wing depth': 'F', 'Big depth': 'C' };
const fits = (need, p) => NEED_TAG[need] ? (p.tags || []).includes(NEED_TAG[need]) : NEED_POS[need] ? String(p.pos || '').includes(NEED_POS[need]) : false;
const DS = { round: 1, q: '', pos: 'all' };
const dKey = (lg, y) => `fc-mock:${lg}:${y}`;
function dSaved(lg, y) { try { return JSON.parse(localStorage.getItem(dKey(lg, y)) || 'null') || { locks: {}, lot: null }; } catch (e) { return { locks: {}, lot: null }; } }
function dSave(lg, y, st) { try { localStorage.setItem(dKey(lg, y), JSON.stringify(st)); } catch (e) {} }

// the order after the lottery (if one's been run): the drawn teams take picks 1-4, the rest of the lottery keeps its order
const lg0 = L => L.rounds === 2 ? 'nba' : 'wnba';
// the WNBA's real 2027 lottery (WNBA.com): seven teams by two-season record (expansion teams: one season), two picks drawn,
// picks 3-7 by record. Its round 1 replaces the order built from last season's standings alone.
const OFFICIAL = { wnba: { 2027: { lottery: ['CON', 'TOR', 'CHI', 'SEA', 'POR', 'LA', 'PHX'], odds: [329, 329, 161, 93, 52, 24, 12], draws: 2, src: 'WNBA.com' } } };
function dNorm(lg, L) {
  if (L._n) return L; L._n = true; L.draws = 4;
  const O = OFFICIAL[lg]?.[L.year]; if (!O || !O.lottery.every(a => L.teams[a])) return L;
  const r1 = L.order.filter(x => x.round === 1), rest = r1.map(x => x.team).filter(a => !O.lottery.includes(a));
  [...O.lottery, ...rest].forEach((a, i) => { r1[i].team = a; });
  Object.assign(L, { lottery: O.lottery.slice(), odds: O.odds.slice(), draws: O.draws, official: O.src });
  return L;
}
function dOrder(L, lot) {
  const o = L.order.map(x => ({ ...x }));
  if (!lot) return o;
  const lotSet = new Set(L.lottery), r1 = o.filter(x => x.round === 1);
  const rest = L.lottery.filter(a => !lot.includes(a));
  [...lot, ...rest].forEach((a, i) => { r1[i].team = a; });
  void lotSet; return o;
}
/* who actually owns each 2027 NBA first-round pick: trades, protections and swaps, by hand from RealGM's
   future-picks list (checked Nov 7, 2026). "Favorable" = the earlier pick. Round 2 isn't tracked. */
const PICKS = { wnba: { 2027: { src: 'WNBA.com', rules: [{ to: 'CHI', owner: 'WSH' }, { to: 'PHX', owner: 'LA' }] } }, nba: { 2027: {
  src: 'RealGM, Nov 7, 2026',
  rules: [
    { to: 'NY', owner: 'BKN' }, { to: 'PHX', owner: 'HOU' },
    { prot: 'DAL', keep: 2, owner: 'CHA' }, { prot: 'LAL', keep: 4, owner: 'MEM' }, { prot: 'MIA', keep: 14, owner: 'CHA' },
    { ranges: 'SA', bands: [[16, 'SAC'], [30, 'OKC']] },
    { rank: ['CLE', 'MIN', 'UTAH'], give: ['MEM', 'UTAH', 'PHX'] },
    { rank: ['MIL', 'NO'], give: ['NO', 'ATL'], atl: 5 }, // ATL gets the worse of the two only if it lands 5-30
    { to: 'ATL', owner: 'SA' },
    { rank: ['OKC', 'DEN', 'LAC'], give: ['OKC', 'OKC', 'LAC'], denKeep: 5 }, // DEN keeps a top-5 pick, then it's OKC/LAC only
    { rank: ['HOU', 'BKN'], give: ['HOU', 'BKN'] },
  ] } } };
function dOwners(lg, L, order) {
  const P = PICKS[lg]?.[L.year]; if (!P) return order;
  const r1 = order.filter(x => x.round === 1), at = {}; r1.forEach(x => { x.orig = x.team; at[x.team] = x; });
  const set = (orig, owner, how) => { const x = at[orig]; if (x && owner && owner !== orig) { x.team = owner; x.how = how; } };
  for (const r of P.rules) {
    if (r.to) set(r.to, r.owner, 'traded');
    else if (r.prot) { const x = at[r.prot]; if (x && x.pick > r.keep) set(r.prot, r.owner, `top-${r.keep} protected`); }
    else if (r.ranges) { const x = at[r.ranges]; if (x) set(r.ranges, r.bands.find(([m]) => x.pick <= m)?.[1], 'protected'); }
    else if (r.rank) {
      let teams = r.rank.filter(t => at[t]), give = r.give.slice();
      if (r.denKeep && at.DEN && at.DEN.pick <= r.denKeep) { teams = teams.filter(t => t !== 'DEN'); give = ['OKC', 'LAC']; }
      teams.sort((a, b) => at[a].pick - at[b].pick);
      const owners = teams.map((t, i) => give[i]);
      if (r.atl) { const worse = teams[1]; if (worse && at[worse].pick < r.atl) owners[1] = 'NO'; }
      // reassign: each pick in the group goes to its owner by rank (a swap: the picks themselves stay put)
      teams.forEach((t, i) => set(t, owners[i], teams.length > 2 ? 'pick group' : 'swap'));
    }
  }
  return order;
}
// fill every pick: yours first where you've set one, otherwise the best player left, nudged toward the team's needs
function dFill(L, st) {
  const order = dOwners(lg0(L), L, dOrder(L, st.lot)), taken = new Set(Object.values(st.locks)), byId = Object.fromEntries(L.prospects.map(p => [p.id, p]));
  let avail = L.prospects.filter(p => !taken.has(p.id));
  return order.map(x => {
    const lockId = st.locks[x.pick];
    if (lockId && byId[lockId]) return { ...x, p: byId[lockId], mine: true };
    const need = L.needs[x.team] || [];
    const cand = avail.slice(0, 6).map((p, i) => ({ p, v: p.score + need.filter(n => fits(n, p)).length * 1.1 - i * .2 }));
    const best = cand.sort((a, b) => b.v - a.v)[0]?.p;
    if (best) avail = avail.filter(p => p !== best);
    return { ...x, p: best || null, mine: false };
  });
}
function runLottery(L) {
  const teams = L.lottery.slice(), w = L.odds.slice(0, teams.length), drawn = [];
  for (let k = 0; k < Math.min(L.draws || 4, teams.length); k++) {
    const tot = teams.reduce((s, t, i) => s + (drawn.includes(t) ? 0 : w[i]), 0);
    let r = Math.random() * tot;
    for (let i = 0; i < teams.length; i++) { if (drawn.includes(teams[i])) continue; r -= w[i]; if (r <= 0) { drawn.push(teams[i]); break; } }
  }
  return drawn;
}

// the drawing: the lottery teams tumble in the drum, then the top picks come out one at a time, last one first. A tap
// skips to the result; with reduced motion there's no show at all.
function lotteryShow(L, s) {
  if (!canMove()) return Promise.resolve();
  const own = Object.fromEntries(dFill(L, s).filter(x => x.round === 1 && x.orig).map(x => [x.orig, x.team])), nm = a => L.teams[a]?.short || a;
  const el = document.createElement('div'); el.className = 'lot-show'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Draft lottery');
  const n = L.lottery.length, D = 250, B = 46, R = (D - B) / 2 - 7;
  el.innerHTML = `<div class="lot-in"><span class="eyebrow">${L.year} Draft lottery</span><div class="lot-drum">${L.lottery.map(a => `<i class="lot-ball" data-a="${esc(a)}">${logo(a, 64)}</i>`).join('')}</div>
    <ol class="lot-out">${s.lot.map((a, i) => `<li style="--tc:${L.teams[own[a] || a]?.color ? '#' + L.teams[own[a] || a].color : teamColor(own[a] || a)}"><em>${i + 1}</em><span class="lot-slot">${logo(own[a] || a, 64)}<b>${esc(nm(own[a] || a))}</b>${own[a] && own[a] !== a ? `<small>via ${esc(nm(a))}</small>` : ''}</span></li>`).join('')}</ol><span class="lot-skip">Tap to skip</span></div>`;
  document.body.append(el);
  const spot = () => { const a = Math.random() * Math.PI * 2, r = R * Math.sqrt(Math.random()); return `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(${Math.random() * 360 - 180}deg)`; };
  const balls = Object.fromEntries($$('.lot-ball', el).map(b => [b.dataset.a, b]));
  const spins = Object.values(balls).map(b => { const p = Array.from({ length: 7 }, spot); return b.animate([...p, p[0]].map(transform => ({ transform })), { duration: 2300 + Math.random() * 900, iterations: Infinity, easing: 'linear' }); });
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  return new Promise(done => {
    let over = false; const timers = [];
    const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); removeEventListener('keydown', key); el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); setTimeout(() => { spins.forEach(x => x.cancel()); el.remove(); }, 220); done(); };
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); end(); } };
    addEventListener('keydown', key); el.addEventListener('click', end);
    const li = $$('.lot-out li', el), k = s.lot.length;
    s.lot.slice().reverse().forEach((a, j) => timers.push(setTimeout(() => {
      const i = k - 1 - j, b = balls[a], to = li[i], r = b.getBoundingClientRect(), t = $('.lot-slot', to).getBoundingClientRect(), z = pageZoom();
      const f = b.cloneNode(true); f.classList.add('fly'); f.style.left = r.left / z + 'px'; f.style.top = r.top / z + 'px'; el.append(f); b.style.visibility = 'hidden';
      const dx = (t.left - r.left) / z, dy = (t.top + t.height / 2 - r.top - r.height / 2) / z;
      f.animate([{ transform: 'none' }, { transform: 'translate(0, -26px) scale(1.5)', offset: .38 }, { transform: `translate(${dx}px, ${dy}px) scale(.75)` }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => { f.remove(); to.classList.add('in'); $('.lot-slot', to).animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' }); };
    }, 1100 + j * 850 + (i0(j, k) ? 350 : 0))));
    timers.push(setTimeout(end, 1100 + k * 850 + 350 + 1500));
  });
}
const i0 = (j, k) => j === k - 1; // a beat longer before the first pick

// the Draft tab has three modes: this year's mock draft, past classes (with how careers turned out), team draft history
DS.mode = (() => { try { return localStorage.getItem('fc-dr-mode') || 'mock'; } catch (e) { return 'mock'; } })();
const draftModes = () => `<div class="seg dr-mode" role="tablist" aria-label="Draft"><span class="knob"></span>${[['mock', 'Mock draft'], ['past', 'Past classes'], ['team', 'Team history']].map(([k, t]) => `<button data-drmode="${k}" aria-pressed="${DS.mode === k}">${t}</button>`).join('')}</div>`;
async function renderDraft() {
  const root = $('#draftBody'); if (!root) return;
  if (!root._wired) { root._wired = true; wireDraft(root); }
  { const v = $('#v-draft'), T = { mock: ['Mock Draft', 'Mock draft · lottery · big board'], past: ['Past Drafts', 'Every class since 2001 · where are they now · redraft'], team: ['Draft History', 'Every pick a team has made since 2001'] }[DS.mode] || [];
    if (v && T[0]) { $('.page-title', v).textContent = T[0]; $('.eyebrow', v).textContent = T[1]; } }
  if (DS.mode !== 'mock') { const m = await lazy('dclass'); return DS.mode === 'team' ? m.renderTeamDrafts(root, draftModes()) : m.renderPastDrafts(root, draftModes()); }
  const lg = LGK === 'wnba' ? 'wnba' : LGK === 'nba' ? 'nba' : null;
  if (!lg) { root.innerHTML = `${draftModes()}<div class="empty"><b>Mock drafts are for the NBA and WNBA</b><span>College players are the prospects. Pick a league to see its mock draft.</span><div class="dr-pick2"><button class="btn" data-lg="nba">NBA mock draft</button><button class="btn ghost" data-lg="wnba">WNBA mock draft</button></div></div>`; return; }
  if (!root.querySelector('.dr-wrap')) root.innerHTML = '<div class="sk" style="height:520px;border-radius:16px"></div>';
  let D, L; try { ({ D, L } = await dGet(lg)); } catch (e) { root.innerHTML = `<div class="empty"><b>The mock draft didn't load</b><button class="btn" data-dretry>Try again</button></div>`; return; } if (!L) { root.innerHTML = '<div class="empty"><b>No mock draft yet</b></div>'; return; }
  const st = dSaved(L._k || lg, L.year), picks = dFill(L, st);
  const rounds = [...new Set(L.order.map(x => x.round))], round = Math.min(DS.round, rounds.length);
  const tn = a => L.teams[a] || { short: a, name: a, w: 0, l: 0 };
  const lotIdx = a => L.lottery.indexOf(a);
  const pickOf = Object.fromEntries(picks.filter(x => x.p).map(x => [x.p.id, x]));
  const mine = Object.keys(st.locks).length;
  const srcNote = L.source === 'espn' ? 'Prospect rankings: ESPN\'s big board' : `Prospect rankings: Fullcourt's board from college stats${lg === 'wnba' ? ' (seniors and grad students, the draft-eligible)' : ''}. Early in the season it moves a lot; it switches to ESPN's big board once ESPN publishes one.`;
  const orderNote = lg === 'nba' ? `Order from ${L.proj ? 'projected final standings (Playoff Odds\' simulations; ' : 'this season\'s standings ('}${L.lottery.length} lottery teams). First-round trades, protections and swaps are applied (${PICKS.nba[L.year]?.src || 'not tracked yet'}); round 2 shows original owners.` : `${L.official ? `Round 1 follows the WNBA's lottery setup (${L.official}): seven teams by two-season record, two picks drawn, picks 3-7 by record; Chicago's pick belongs to Washington and Phoenix's to Los Angeles.` : `Order from the ${L.standingsSeason} final standings.`} Rounds 2 and 3 go by ${L.standingsSeason} record, original owners.`;
  const lotNote = st.lot ? (() => { const moves = st.lot.map((a, i) => ({ a, from: lotIdx(a) + 1, to: i + 1 })).filter(m => m.from !== m.to); const own = Object.fromEntries(picks.filter(x => x.round === 1 && x.orig).map(x => [x.orig, x.team])); return `<div class="dr-lot"><b>Lottery result</b>${moves.length ? moves.map(m => `<span>${logo(own[m.a] || m.a, 40)}${esc(tn(own[m.a] || m.a).short)}${own[m.a] && own[m.a] !== m.a ? ` <small>(via ${esc(tn(m.a).short)})</small>` : ''} <em class="${m.to < m.from ? 'up' : 'dn'}">${m.from} → ${m.to}</em></span>`).join('') : `<span>Chalk: the top ${(L.draws || 4) === 2 ? 'two' : 'four'} held their spots.</span>`}<button class="link-btn" data-dlot="undo">Back to standings order</button></div>`; })() : '';
  const row = x => {
    const t = tn(x.team), p = x.p, need = L.needs[x.team] || [], li = lotIdx(x.orig || x.team), via = x.orig && x.orig !== x.team ? tn(x.orig) : null;
    const od = x.round === 1 && li >= 0 && L.odds[li] && !st.lot ? `<span class="dr-odds" title="Chance at the #1 pick">${(L.odds[li] / 10).toFixed(1)}% at #1</span>` : '';
    return `<div class="dr-row${x.mine ? ' mine' : ''}" style="--tc:${t.color ? '#' + t.color : teamColor(x.team)}">
      <span class="dr-no">${x.pick}</span>
      <div class="dr-tm">${logo(x.team, 64)}<span><b>${esc(t.short || t.name)}</b><small>${via ? `<span class="dr-via" title="${esc(x.how || '')}">via ${esc(via.short || x.orig)} (${dRec(L, via)})</span>` : dRec(L, t)}${od ? ' · ' : ''}${od}</small><span class="dr-needs">${need.map(n => `<i class="${p && fits(n, p) ? 'hit' : ''}">${esc(n)}</i>`).join('')}</span></span></div>
      ${p ? `<button class="dr-pl" data-dpro="${esc(p.id)}">${dFace(lg, p, 'dr-pf', 96)}<span><b>${esc(p.name)}</b><small>${esc([p.pos, p.ht, p.cls].filter(Boolean).join(' · '))}</small><small class="dr-schl">${dSchool(p.tid, 32)}${esc(p.school || '')}</small></span><span class="dr-ln"><span><strong>${d1(p.pts)}</strong>PTS</span><span><strong>${d1(p.reb)}</strong>REB</span><span><strong>${d1(p.ast)}</strong>AST</span><span><strong>${p.tpa >= .5 ? dPct(p.tp) : '–'}</strong>3P</span></span></button>` : '<span class="dr-pl empty">–</span>'}
      <div class="dr-act">${x.mine ? `<span class="dr-mine">Your pick</span><button class="icon-btn dr-unl" data-dunlock="${x.pick}" aria-label="Let Fullcourt pick" title="Let Fullcourt pick">${ICON.close}</button>` : ''}<button class="btn ghost dr-chg" data-dchange="${x.pick}">Change</button></div>
    </div>`;
  };
  const board = L.prospects.filter(p => (DS.pos === 'all' || String(p.pos).includes(DS.pos)) && (!DS.q || p.name.toLowerCase().includes(DS.q.toLowerCase()) || String(p.school).toLowerCase().includes(DS.q.toLowerCase())));
  // picks that changed (a lottery run, or a pick you swapped and the ones after it re-flowing) are dealt in like cards
  const dealKey = `${lg}|${round}`, dealt = DS.dealKey === dealKey ? $$('.dr-list > *', root).map(r => r.textContent) : null; DS.dealKey = dealKey;
  root.innerHTML = `${draftModes()}<div class="dr-wrap">
    <div class="dr-head">
      <div class="seg dr-lg"><span class="knob"></span><button data-lg="nba" aria-pressed="${lg === 'nba'}">NBA</button><button data-lg="wnba" aria-pressed="${lg === 'wnba'}">WNBA</button></div>
      ${lg === 'nba' ? `<div class="seg dr-pj" title="Draft order"><span class="knob"></span><button data-dproj="0" aria-pressed="${!L.proj}">Today</button><button data-dproj="1" aria-pressed="${!!L.proj}">Projected</button></div>` : ''}
      <div class="dr-acts">
        <button class="btn" data-dlot="run">${st.lot ? 'Run the lottery again' : 'Run the lottery'}</button>
        ${mine || st.lot ? `<button class="btn ghost" data-dreset>Reset${mine ? ` (${mine} pick${mine === 1 ? '' : 's'})` : ''}</button>` : ''}
        <button class="btn ghost dr-share" data-dshare aria-label="Share as an image">${SHARE_ICON}Share</button>
      </div>
    </div>
    <p class="dr-meta">${esc(L.year)} ${lg.toUpperCase()} Draft · ${esc(orderNote)} Updated ${esc(new Date(D.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))}.</p>
    ${lotNote}
    <div class="dr-grid">
      <section class="dr-board">
        <div class="seg dr-rd"><span class="knob"></span>${rounds.map(r => `<button data-dround="${r}" aria-pressed="${r === round}">Round ${r}</button>`).join('')}</div>
        <div class="dr-list">${picks.filter(x => x.round === round).map(row).join('')}</div>
        <p class="hy-src dr-src">${esc(srcNote)} Fullcourt takes the best player left, leaning toward what each team needs. Change any pick and the rest re-flow around it.</p>
      </section>
      <aside class="dr-big">
        <div class="dr-bh"><h3>Big board</h3><span>${L.source === 'espn' ? 'ESPN' : 'Fullcourt'}</span></div>
        <input class="hy-q dr-q" type="search" data-dq placeholder="Search prospects or schools" value="${esc(DS.q)}" aria-label="Search prospects">
        <div class="chips dr-pos">${[['all', 'All'], ['G', 'Guards'], ['F', 'Forwards'], ['C', 'Centers']].map(([k, t]) => `<button class="chip" data-dpos="${k}" aria-pressed="${DS.pos === k}">${t}</button>`).join('')}</div>
        <ol class="dr-bl">${board.map(p => { const pk = pickOf[p.id]; return `<li><button class="dr-bi${pk ? ' gone' : ''}" data-dpro="${esc(p.id)}"><span class="dr-rk">${p.rk}</span>${dFace(lg, p, 'dr-bf', 80)}<span class="dr-bn"><b>${esc(p.name)}</b><small>${esc([p.pos, p.school].filter(Boolean).join(' · '))}</small></span>${pk ? `<em>#${pk.pick} ${esc(pk.team)}</em>` : ''}</button></li>`; }).join('') || '<li class="hy-note">No prospects match.</li>'}</ol>
      </aside>
    </div></div>`;
  if (dealt && canMove()) { let n = 0; $$('.dr-list > *', root).forEach((r, i) => { if (dealt[i] != null && dealt[i] !== r.textContent && n < 30) r.animate([{ opacity: 0, transform: 'perspective(700px) rotateY(75deg) translateX(30px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: n++ * 45, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }); }); }
  requestAnimationFrame(() => placeKnobs($$('.seg', root)));
}

function dPicker(lg, L, pickNo) {
  const st = dSaved(L._k || lg, L.year), picks = dFill(L, st), x = picks.find(y => y.pick === pickNo), t = L.teams[x.team] || {};
  const taken = new Map(picks.filter(y => y.p && y.pick < pickNo).map(y => [y.p.id, y.pick]));
  const need = L.needs[x.team] || [];
  const sheet = openSheet(`Pick ${pickNo}: ${t.short || x.team}`); sheet.el.classList.add('dr-sheet');
  const draw = q => {
    const list = L.prospects.filter(p => !taken.has(p.id) && (!q || p.name.toLowerCase().includes(q) || String(p.school).toLowerCase().includes(q)));
    $('.dr-plist', sheet.body).innerHTML = list.slice(0, 80).map(p => { const hit = need.filter(n => fits(n, p)); return `<button class="dr-opt${x.p?.id === p.id ? ' cur' : ''}" data-dset="${esc(p.id)}"><span class="dr-rk">${p.rk}</span>${dFace(lg, p, 'dr-bf', 80)}<span class="dr-bn"><b>${esc(p.name)}</b><small>${esc([p.pos, p.ht, p.cls, p.school].filter(Boolean).join(' · '))}</small>${hit.length ? `<span class="dr-needs">${hit.map(n => `<i class="hit">${esc(n)}</i>`).join('')}</span>` : ''}</span><span class="dr-ln"><span><strong>${d1(p.pts)}</strong>PTS</span><span><strong>${d1(p.reb)}</strong>REB</span><span><strong>${d1(p.ast)}</strong>AST</span></span></button>`; }).join('') || '<p class="hy-note">No one left matches.</p>';
  };
  sheet.body.innerHTML = `<p class="dr-meta">${logo(x.team, 40)} ${esc(t.name || x.team)}${need.length ? ` need${need.length === 1 ? 's' : ''}: <b>${esc(need.join(', '))}</b>` : ''}. Players already taken before this pick aren't listed.</p>
    <input class="hy-q dr-q" type="search" placeholder="Search prospects or schools" aria-label="Search prospects"><div class="dr-plist"></div>`;
  draw('');
  $('.dr-q', sheet.body).addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
  sheet.body.addEventListener('click', e => {
    const b = e.target.closest('[data-dset]'); if (!b) return;
    const s = dSaved(L._k || lg, L.year);
    for (const [k, v] of Object.entries(s.locks)) if (v === b.dataset.dset) delete s.locks[k]; // a player can only go once
    s.locks[pickNo] = b.dataset.dset; dSave(L._k || lg, L.year, s);
    closeTop(); renderDraft();
  });
}

async function dProfile(lg, L, id) {
  const p = L.prospects.find(x => x.id === id) || { id, name: 'Prospect', tags: [] };
  const sheet = openSheet(p.name); sheet.el.classList.add('dr-sheet');
  sheet.body.innerHTML = '<div class="sk" style="height:420px;border-radius:16px"></div>';
  const [a, s] = await Promise.all([getJSON(`${DWEB(lg)}/athletes/${id}`).catch(() => null), getJSON(`${DWEB(lg)}/athletes/${id}/stats`).catch(() => null)]);
  const A = a?.athlete || {};
  const cat = s?.categories?.find(c => c.name === 'averages') || s?.categories?.[0], lab = cat?.labels || [];
  const col = k => lab.indexOf(k);
  const want = ['GP', 'MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'FG%', '3P%', 'FT%'].filter(k => col(k) >= 0);
  const pk = dFill(L, dSaved(L._k || lg, L.year)).find(x => x.p?.id === id);
  const tc = A.team?.color ? '#' + A.team.color : p.color ? '#' + p.color : 'var(--accent)';
  sheet.body.innerHTML = `<div class="hy-hero dr-hero" style="--tc:${tc}">${dFace(lg, { ...p, head: p.head ?? true }, 'hy-hf', 400)}<div>
      <span class="eyebrow">${esc([A.position?.displayName || p.pos, A.displayHeight || p.ht, A.displayWeight || p.wt].filter(Boolean).join(' · '))}</span>
      <h2>${esc(A.displayName || p.name)}</h2>
      <p class="dr-schl">${dSchool(p.tid || A.team?.id, 40)}${esc(A.team?.displayName || p.school || '')}${p.conf ? ` · ${esc(p.conf)}` : ''}</p>
      <p>${esc([A.displayExperience || p.cls, A.age ? `${A.age} years old` : '', A.displayBirthPlace ? `from ${A.displayBirthPlace}` : ''].filter(Boolean).join(' · '))}</p></div></div>
    <div class="hy-big">${[['PTS', p.pts], ['REB', p.reb], ['AST', p.ast], ['STL', p.stl], ['BLK', p.blk]].map(([l, v]) => `<div><b>${d1(v)}</b><span>${l}</span></div>`).join('')}<div><b>${dPct(p.ts)}</b><span>TS%</span></div></div>
    <div class="dr-chips">${p.rk ? `<span class="rk">#${p.rk} on the board</span>` : ''}${pk ? `<span class="pk">${logo(pk.team, 40)}#${pk.pick} to ${esc(L.teams[pk.team]?.short || pk.team)} in your mock</span>` : ''}${(p.tags || []).map(t => `<span>${esc(TAG_NAME[t] || t)}</span>`).join('')}</div>
    ${cat?.statistics?.length ? `<section class="hy-sec"><h3>College stats <span>per game</span></h3><div class="box-wrap drag-x" data-drag><table class="box hy-tbl hy-ptbl"><thead><tr><th>Season</th>${want.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${cat.statistics.map(r => `<tr><td>${esc(r.season?.displayName || '')}</td>${want.map(k => `<td>${esc(r.stats?.[col(k)] ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}
    <p class="hy-src">Stats from ESPN. The averages up top blend last season and this one, with this season's games counting a bit more.</p>`;
  wireDrag(sheet.body);
}

async function dShare(lg, L) {
  const st = dSaved(L._k || lg, L.year), picks = dFill(L, st).filter(x => x.round === 1);
  const sh = await lazy('share'), K = await sh.canvasKit(), { x, C, font, text, fit } = K;
  text('MOCK DRAFT', 72, 132, font(800, 92), C.ink);
  text(`${L.year} ${lg.toUpperCase()} · ROUND 1${st.lot ? ' · AFTER THE LOTTERY' : ''}`, 72, 176, font(500, 24, 'mono'), C.muted);
  const logos = await Promise.all(picks.map(p => sh.loadImg(logoSrc(p.team, 80))));
  const cols = picks.length > 16 ? 2 : 1, per = Math.ceil(picks.length / cols), top = 210, h = Math.min(66, (950 - top) / per), cw = (936 - (cols - 1) * 24) / cols;
  picks.forEach((p, i) => {
    const c = Math.floor(i / per), r = i % per, l = 72 + c * (cw + 24), y = top + r * h;
    if (r % 2 === 0) { x.fillStyle = C.surface; x.beginPath(); x.roundRect(l, y, cw, h - 4, 12); x.fill(); }
    text(String(p.pick), l + 34, y + h * .62, font(800, Math.min(30, h * .5)), C.accent, 'center');
    const ls = h * .62; if (logos[i]) x.drawImage(logos[i], l + 62, y + (h - 4 - ls) / 2, ls, ls);
    const nx = l + 62 + ls + 14, fs = Math.min(26, h * .4);
    text(fit(p.p?.name || '–', font(700, fs, 'body'), cw - (nx - l) - 12), nx, y + h * .45, font(700, fs, 'body'), C.ink);
    text(fit(`${p.p?.pos || ''} · ${p.p?.school || ''}`, font(500, fs * .7, 'mono'), cw - (nx - l) - 12), nx, y + h * .78, font(500, fs * .7, 'mono'), C.muted);
  });
  K.foot();
  return { canvas: K.c, name: `mock-draft-${lg}-${L.year}.png`, title: `${L.year} ${lg.toUpperCase()} mock draft` };
}

function wireDraft(root) {
  const ctx = async () => { const lg = LGK === 'wnba' ? 'wnba' : 'nba'; return { lg, L: (await dGet(lg)).L }; };
  root.addEventListener('click', async e => {
    const t = e.target;
    const md = t.closest('[data-drmode]'); if (md) { DS.mode = md.dataset.drmode; try { localStorage.setItem('fc-dr-mode', DS.mode); } catch (e2) {} renderDraft(); return; }
    const pj = t.closest('[data-dproj]'); if (pj) { DPROJ = pj.dataset.dproj === '1'; try { localStorage.setItem('fc-draftproj', DPROJ ? '1' : '0'); } catch (e2) {} renderDraft(); return; }
    if (t.closest('[data-dretry]')) { draftP = null; renderDraft(); return; }
    const rd = t.closest('[data-dround]'); if (rd) { DS.round = +rd.dataset.dround; renderDraft(); return; }
    const ps = t.closest('[data-dpos]'); if (ps) { DS.pos = ps.dataset.dpos; renderDraft(); return; }
    const lot = t.closest('[data-dlot]'); if (lot) { const { lg, L } = await ctx(); const s = dSaved(L._k || lg, L.year); s.lot = lot.dataset.dlot === 'run' ? runLottery(L) : null; dSave(L._k || lg, L.year, s); DS.round = 1; if (s.lot) await lotteryShow(L, s); renderDraft(); return; }
    if (t.closest('[data-dreset]')) { const { lg, L } = await ctx(); dSave(L._k || lg, L.year, { locks: {}, lot: null }); renderDraft(); return; }
    const ul = t.closest('[data-dunlock]'); if (ul) { const { lg, L } = await ctx(); const s = dSaved(L._k || lg, L.year); delete s.locks[ul.dataset.dunlock]; dSave(L._k || lg, L.year, s); renderDraft(); return; }
    const ch = t.closest('[data-dchange]'); if (ch) { const { lg, L } = await ctx(); dPicker(lg, L, +ch.dataset.dchange); return; }
    const sh = t.closest('[data-dshare]'); if (sh) { const { lg, L } = await ctx(); runShare(() => dShare(lg, L), sh); return; }
  });
  root.addEventListener('input', e => { if (!e.target.matches('[data-dq]')) return; DS.q = e.target.value; clearTimeout(root._qt); root._qt = setTimeout(async () => { const pos = e.target.selectionStart; await renderDraft(); const q = $('[data-dq]', root); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }, 200); });
}
// prospect profiles open from the board, the picks and the picker
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-dpro]'); if (!b) return;
  e.preventDefault(); const lg = LGK === 'wnba' ? 'wnba' : 'nba'; dProfile(lg, (await dGet(lg)).L, b.dataset.dpro);
});
