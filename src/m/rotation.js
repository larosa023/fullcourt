/* ---------------- game page: Rotation and Assists ----------------
   Rotation: who was on the floor and when, per team, from the play-by-play's substitutions. Lineup changes between
   periods aren't always logged, so each period's starting five is worked out from who gets subbed out (or shows up in
   a play) before ever being subbed in, filled from the lineup that ended the period before.
   Assists: who assisted whom, from each assisted basket's scorer and passer. */
const RT_REG = LGK === 'ncaam' ? 2 : 4, RT_LEN = LGK === 'ncaam' ? 20 : LGK === 'nba' ? 12 : 10, RT_OT = 5;
const rtPerLen = p => (p <= RT_REG ? RT_LEN : RT_OT) * 60;
const rtPerStart = p => (p <= RT_REG ? (p - 1) * RT_LEN : RT_REG * RT_LEN + (p - RT_REG - 1) * RT_OT) * 60;
const rtClock = pl => { const v = pl.clock?.value; if (Number.isFinite(+v) && v !== '') return +v; const m = String(pl.clock?.displayValue || '0').match(/^(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : +String(pl.clock?.displayValue || 0) || 0; };
const rtTime = pl => { const p = +pl.period?.number || 1; return rtPerStart(p) + rtPerLen(p) - rtClock(pl); };
const rtFmt = t => { let p = 1; while (rtPerStart(p + 1) <= t && p < 12) p++; const left = rtPerLen(p) - (t - rtPerStart(p)); const lab = p <= RT_REG ? (RT_REG === 2 ? `H${p}` : `Q${p}`) : `OT${p - RT_REG > 1 ? p - RT_REG : ''}`; return `${lab} ${Math.floor(left / 60)}:${String(Math.round(left % 60)).padStart(2, '0')}`; };

function rtPlayers(d) {
  const teams = {};
  for (const t of d.boxscore?.players || []) {
    const tid = String(t.team?.id), sec = t.statistics?.[0], mi = (sec?.labels || []).indexOf('MIN');
    teams[tid] = (sec?.athletes || []).filter(a => a.athlete?.id).map((a, i) => ({ id: String(a.athlete.id), short: a.athlete.shortName || a.athlete.displayName, name: a.athlete.displayName, starter: !!a.starter, order: i, min: +a.stats?.[mi] || 0 }));
  }
  return teams;
}
// a play's substitution: { in, out } (NBA: "A enters the game for B"; college: "A subbing in/out")
function rtSub(pl) {
  const ty = pl.type?.text || '', tx = pl.text || '', ps = (pl.participants || []).map(x => String(x.athlete?.id || ''));
  if (!/substitution/i.test(ty) && !/subbing (in|out)|enters the game/i.test(tx)) return null;
  if (/enters the game/i.test(tx)) return { in: ps[0], out: ps[1] };
  if (/subbing in/i.test(tx)) return { in: ps[0] };
  if (/subbing out/i.test(tx)) return { out: ps[0] };
  return ps.length === 2 ? { in: ps[0], out: ps[1] } : null;
}
function rtStints(d) {
  const roster = rtPlayers(d), teamOf = {};
  for (const [tid, ps] of Object.entries(roster)) for (const p of ps) teamOf[p.id] = tid;
  const plays = (d.plays || []).filter(pl => pl.period?.number).map(pl => ({ pl, t: rtTime(pl), p: +pl.period.number, sub: rtSub(pl) }));
  if (!plays.length) return null;
  const lastP = Math.max(...plays.map(x => x.p));
  const done = d.header?.competitions?.[0]?.status?.type?.completed;
  const endT = done ? rtPerStart(lastP) + rtPerLen(lastP) : Math.max(...plays.map(x => x.t));
  const stints = {}; // player → [[from, to]]
  const out = {};
  for (const tid of Object.keys(roster)) {
    let prevEnd = roster[tid].filter(p => p.starter).map(p => p.id);
    for (let per = 1; per <= lastP; per++) {
      const ev = plays.filter(x => x.p === per);
      const first = new Map();
      for (const x of ev) {
        if (x.sub) { for (const [k, v] of [['out', x.sub.out], ['in', x.sub.in]]) if (v && teamOf[v] === tid && !first.has(v)) first.set(v, k); }
        else for (const q of x.pl.participants || []) { const v = String(q.athlete?.id || ''); if (teamOf[v] === tid && !first.has(v)) first.set(v, 'act'); }
      }
      let start = per === 1 && prevEnd.length === 5 ? [...prevEnd] : [...first].filter(([, k]) => k !== 'in').map(([v]) => v);
      if (start.length < 5) for (const v of prevEnd) { if (start.length >= 5) break; if (!start.includes(v) && first.get(v) !== 'in') start.push(v); }
      start = start.slice(0, 5);
      const pStart = rtPerStart(per), pEnd = per === lastP ? endT : pStart + rtPerLen(per);
      const on = new Map(start.map(v => [v, pStart]));
      const close = (v, t) => { if (!on.has(v)) return; const s = on.get(v); if (t > s) (stints[v] = stints[v] || []).push([s, t]); on.delete(v); };
      for (const x of ev) {
        if (x.sub) {
          if (x.sub.out && teamOf[x.sub.out] === tid) close(x.sub.out, x.t);
          if (x.sub.in && teamOf[x.sub.in] === tid && !on.has(x.sub.in)) on.set(x.sub.in, x.t);
        } else for (const q of x.pl.participants || []) { const v = String(q.athlete?.id || ''); if (teamOf[v] === tid && !on.has(v)) on.set(v, Math.max(pStart, x.t - 1)); }
      }
      prevEnd = [...on.keys()];
      for (const v of prevEnd) close(v, pEnd);
    }
    out[tid] = roster[tid];
  }
  // join back-to-back stretches (on the floor across a period break, or a sub out and straight back in)
  for (const v of Object.keys(stints)) stints[v] = stints[v].sort((a, b) => a[0] - b[0]).reduce((acc, st) => { const l = acc.at(-1); if (l && st[0] - l[1] <= 1) l[1] = Math.max(l[1], st[1]); else acc.push([...st]); return acc; }, []);
  return { roster: out, stints, endT, lastP, total: Math.max(endT, rtPerStart(Math.max(lastP, RT_REG)) + rtPerLen(Math.max(lastP, RT_REG))) };
}

// five-man units: every stretch where the same five were on the floor together, with the score over that stretch.
// → { [teamId]: [{ ids: [5 ids], secs, pf, pa, op, dp }] } (biggest minutes first; op/dp = own and opponent possessions)
function rtLineups(d, R = rtStints(d)) {
  if (!R) return null;
  const comp = d.header?.competitions?.[0]?.competitors || [], homeId = String(comp.find(c => c.homeAway === 'home')?.team?.id || '');
  const sc = (d.plays || []).filter(pl => pl.period?.number && pl.homeScore != null).map(pl => [rtTime(pl), +pl.homeScore || 0, +pl.awayScore || 0]).sort((a, b) => a[0] - b[0]);
  // the score once everything at time t has happened (free throws after a sub count to the unit that took the floor)
  const at = t => { let lo = 0, hi = sc.length - 1, r = [0, 0, 0]; while (lo <= hi) { const m = (lo + hi) >> 1; if (sc[m][0] <= t) { r = sc[m]; lo = m + 1; } else hi = m - 1; } return r; };
  // possessions, estimated the usual way from the play-by-play: shots + 0.44 × free throws + turnovers − offensive
  // rebounds (a team rebound or a technical's free throw doesn't count). Kept as a running total per team.
  const pv = pl => { const ty = pl.type?.text || '', tx = pl.text || ''; if (/free throw/i.test(ty)) return /technical|flagrant/i.test(ty) ? 0 : 0.44; if (pl.shootingPlay) return 1; if (/turnover/i.test(ty + ' ' + tx)) return 1; if (/offensive rebound/i.test(ty) && !/team rebound/i.test(tx)) return -1; return 0; };
  const PS = {};
  for (const pl of d.plays || []) { if (!pl.period?.number) continue; const v = pv(pl), tm = String(pl.team?.id || ''); if (v && tm) (PS[tm] = PS[tm] || []).push([rtTime(pl), v]); }
  for (const tm of Object.keys(PS)) { PS[tm].sort((a, b) => a[0] - b[0]); let c = 0; for (const x of PS[tm]) { c += x[1]; x[1] = c; } }
  const posAt = (tm, t) => { const A = PS[tm] || []; let lo = 0, hi = A.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (A[m][0] <= t) { r = A[m][1]; lo = m + 1; } else hi = m - 1; } return r; };
  const out = {};
  for (const [tid, ps] of Object.entries(R.roster)) {
    const mine = ps.filter(p => R.stints[p.id]?.length), home = tid === homeId, opp = Object.keys(R.roster).find(x => x !== tid) || '';
    const cuts = [...new Set(mine.flatMap(p => R.stints[p.id].flat()))].sort((a, b) => a - b), units = new Map();
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1]; if (b - a < 1) continue;
      const on = mine.filter(p => R.stints[p.id].some(([x, y]) => x <= a && y >= b)).map(p => p.id);
      if (on.length !== 5) continue;
      const k = on.sort().join('-'), s0 = at(a), s1 = at(b), u = units.get(k) || { ids: on, secs: 0, pf: 0, pa: 0, op: 0, dp: 0 };
      u.secs += b - a; u.pf += (home ? s1[1] - s0[1] : s1[2] - s0[2]); u.pa += (home ? s1[2] - s0[2] : s1[1] - s0[1]);
      u.op += posAt(tid, b) - posAt(tid, a); u.dp += posAt(opp, b) - posAt(opp, a);
      units.set(k, u);
    }
    out[tid] = [...units.values()].sort((x, y) => y.secs - x.secs);
  }
  return out;
}
const rtMS = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
// a lineup table: the five as short names, time together, points for and against, plus/minus
function lineupTable(units, nameOf, { max = 8, games = 0 } = {}) {
  if (!units?.length) return '<p class="lu-none">Not enough play-by-play to piece lineups together yet.</p>';
  const top = units.slice(0, max), most = Math.max(...top.map(u => u.secs));
  return `<div class="lu-t" role="table">
    <div class="lu-r lu-hd" role="row"><span role="columnheader">Lineup</span><span role="columnheader">Min</span>${games ? '<span role="columnheader">GP</span>' : ''}<span role="columnheader" title="Points scored and allowed while these five were on the floor">Pts</span><span role="columnheader" title="Plus/minus together">+/−</span></div>
    ${top.map(u => { const pm = u.pf - u.pa; return `<div class="lu-r" role="row"><span class="lu-n" role="cell">${u.ids.map(id => `<button data-player="${esc(id)}">${esc(nameOf(id))}</button>`).join('<i>·</i>')}</span>
      <span class="lu-m" role="cell"><b>${rtMS(u.secs)}</b><s style="width:${(u.secs / most * 100).toFixed(1)}%"></s></span>${games ? `<span role="cell">${u.games}</span>` : ''}<span class="lu-p" role="cell">${u.pf}–${u.pa}</span><span class="lu-pm ${pm > 0 ? 'up' : pm < 0 ? 'dn' : ''}" role="cell">${pm > 0 ? '+' : ''}${pm}</span></div>`; }).join('')}
  </div>`;
}

function drawRotation(pane, d, sides) {
  const R = rtStints(d);
  if (!R || !Object.keys(R.stints).length) { pane.innerHTML = '<div class="empty" style="border:0"><b>No rotation yet</b>It shows up once the play-by-play has substitutions.</div>'; return; }
  const T = R.total, pc = t => (t / T * 100).toFixed(2);
  const lines = []; for (let p = 2; p <= Math.max(R.lastP, RT_REG); p++) lines.push(rtPerStart(p));
  const labs = []; for (let p = 1; p <= Math.max(R.lastP, RT_REG); p++) labs.push([p, rtPerStart(p), rtPerLen(p)]);
  const lab = p => p <= RT_REG ? (RT_REG === 2 ? `${p === 1 ? '1st' : '2nd'} half` : `Q${p}`) : `OT${p - RT_REG > 1 ? p - RT_REG : ''}`;
  const team = s => {
    const tid = String(s.id), ps = (R.roster[tid] || []).filter(p => R.stints[p.id]?.length);
    if (!ps.length) return '';
    const firstIn = p => R.stints[p.id][0][0];
    ps.sort((a, b) => (b.starter - a.starter) || (a.starter ? a.order - b.order : firstIn(a) - firstIn(b)));
    return `<div class="rot-team" style="${barVars(tid)}">
      <div class="rot-h">${logo(s.abbr, 40)}<b>${esc(s.name || s.abbr)}</b></div>
      <div class="rot-grid">
        <div class="rot-row rot-axis"><span></span><span class="rot-track">${labs.map(([p, st, ln]) => `<em style="left:${pc(st)}%;width:${pc(ln)}%">${lab(p)}</em>`).join('')}</span><span class="rot-m">MIN</span></div>
        ${ps.map(p => `<button class="rot-row" data-player="${esc(p.id)}" title="${esc(p.name)}">
          <span class="rot-n">${p.starter ? '<i></i>' : ''}${esc(p.short)}</span>
          <span class="rot-track">${lines.map(t => `<s style="left:${pc(t)}%"></s>`).join('')}${R.stints[p.id].map(([a, b]) => `<u style="left:${pc(a)}%;width:${pc(b - a)}%" title="${esc(rtFmt(a))} to ${esc(rtFmt(b))}"></u>`).join('')}</span>
          <span class="rot-m">${p.min || Math.round(R.stints[p.id].reduce((x, [a, b]) => x + b - a, 0) / 60)}</span></button>`).join('')}
      </div></div>`;
  };
  // the units each team used most, under the bars
  const LU = rtLineups(d, R), nameOf = id => { for (const ps of Object.values(R.roster)) { const p = ps.find(x => x.id === id); if (p) return (p.short || p.name || '').replace(/^\w+\. /, ''); } return '?'; };
  const luTeam = s => LU?.[String(s.id)]?.length ? `<div class="lu-team" style="${barVars(String(s.id))}"><div class="rot-h">${logo(s.abbr, 40)}<b>${esc(s.abbr)} lineups</b></div>${lineupTable(LU[String(s.id)], nameOf, { max: 6 })}</div>` : '';
  pane.innerHTML = `<div class="rot">${sides.map(team).join('')}</div>
    <p class="rot-note">Bars show when each player was on the floor, from the play-by-play's substitutions. Starters are marked with a dot.</p>
    ${LU ? `<div class="lu-wrap">${sides.map(luTeam).join('')}</div><p class="rot-note">Each team's most-used five-man units: how long they played together and the score while they were out there.</p>` : ''}`;
  const gid = String(d?.header?.id || ''); if (pane._rotIn !== gid) { pane._rotIn = gid; rotIn(pane); }
}
// the first time a game's rotation opens, each player's bars draw left to right through the game, stint by stint, as if
// the clock were running, and the minutes count up beside them. A live refresh just adds the new minutes.
function rotIn(pane) {
  if (!canMove()) return;
  const D = 1600;
  $$('.rot-track u', pane).forEach(u => { const a = parseFloat(u.style.left) / 100, w = parseFloat(u.style.width) / 100; u.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: Math.max(120, w * D), delay: 100 + a * D, easing: 'linear', fill: 'backwards' }); });
  countUp($$('.rot-row:not(.rot-axis) .rot-m', pane));
}

/* ---------------- Assists ---------------- */
let astSide = 0;
function drawAssists(pane, d, sides) {
  const roster = rtPlayers(d), teamOf = {}, who = {};
  for (const [tid, ps] of Object.entries(roster)) for (const p of ps) { teamOf[p.id] = tid; who[p.id] = p; }
  const pairs = {}; // tid → Map("a>s" → { a, s, n, pts })
  for (const pl of d.plays || []) {
    if (!pl.scoringPlay || !/assist/i.test(pl.text || '')) continue;
    const ps = (pl.participants || []).map(x => String(x.athlete?.id || ''));
    const [sc, as] = ps; if (!sc || !as || teamOf[sc] !== teamOf[as]) continue;
    const tid = teamOf[sc], k = `${as}>${sc}`, M = pairs[tid] = pairs[tid] || new Map();
    const e = M.get(k) || { a: as, s: sc, n: 0, pts: 0 }; e.n++; e.pts += +pl.scoreValue || 0; M.set(k, e);
  }
  if (!Object.keys(pairs).length) { pane.innerHTML = '<div class="empty" style="border:0"><b>No assists yet</b>They show up once the play-by-play has assisted baskets.</div>'; return; }
  const s = sides[astSide] || sides[0], tid = String(s.id), M = [...(pairs[tid] || new Map()).values()];
  const total = M.reduce((x, e) => x + e.n, 0);
  // players around a circle: passers first, by assists
  const given = {}, got = {}; for (const e of M) { given[e.a] = (given[e.a] || 0) + e.n; got[e.s] = (got[e.s] || 0) + e.n; }
  const ids = [...new Set([...M.map(e => e.a), ...M.map(e => e.s)])].sort((a, b) => (given[b] || 0) - (given[a] || 0) || (got[b] || 0) - (got[a] || 0));
  const W = 360, C = W / 2, Rr = 118, pos = {};
  ids.forEach((v, i) => { const ang = -Math.PI / 2 + i / ids.length * Math.PI * 2; pos[v] = [C + Rr * Math.cos(ang), C + Rr * Math.sin(ang), ang]; });
  const maxN = Math.max(1, ...M.map(e => e.n)), maxG = Math.max(1, ...Object.values(given));
  const edge = e => {
    const [x1, y1] = pos[e.a], [x2, y2] = pos[e.s];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, cx = mx + (C - mx) * 0.35, cy = my + (C - my) * 0.35; // bow toward the middle
    const w = 1.5 + e.n / maxN * 6;
    return `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" stroke-width="${w.toFixed(1)}" marker-end="url(#ast-arr)"><title>${esc(who[e.a]?.short || '')} → ${esc(who[e.s]?.short || '')}: ${plural(e.n, 'assist')}, ${e.pts} pts</title></path>`;
  };
  const node = v => {
    const [x, y, ang] = pos[v], r = 7 + (given[v] || 0) / maxG * 9;
    const lx = C + (Rr + r + 10) * Math.cos(ang), ly = C + (Rr + r + 10) * Math.sin(ang);
    const anchor = Math.cos(ang) > 0.3 ? 'start' : Math.cos(ang) < -0.3 ? 'end' : 'middle';
    return `<g class="ast-node" data-player="${esc(v)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}">${esc(who[v]?.short || '')}${given[v] ? ` · ${given[v]}` : ''}</text></g>`;
  };
  const top = [...M].sort((a, b) => b.n - a.n || b.pts - a.pts).slice(0, 6);
  pane.innerHTML = `<div class="ast">
    <div class="seg" style="margin-bottom:10px"><span class="knob"></span>${sides.map((x, i) => `<button data-astside="${i}" aria-pressed="${i === astSide}">${logo(x.abbr, 32)}${esc(x.abbr)}</button>`).join('')}</div>
    ${M.length ? `<div class="ast-wrap">
      <svg class="ast-svg" viewBox="-40 -10 ${W + 80} ${W + 20}" role="img" aria-label="Assist map for ${esc(s.name || s.abbr)}" style="${barVars(tid)}">
        <defs><marker id="ast-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>
        <g class="ast-edges">${M.map(edge).join('')}</g>${ids.map(node).join('')}
      </svg>
      <div class="ast-list"><p class="ast-sum"><b>${total}</b> assisted baskets</p>
        ${top.map(e => `<div class="ast-pair"><span><button data-player="${esc(e.a)}">${esc(who[e.a]?.short || '')}</button> → <button data-player="${esc(e.s)}">${esc(who[e.s]?.short || '')}</button></span><b>${e.n}</b><small>${e.pts} pts</small></div>`).join('')}
      </div></div>
      <p class="rot-note">Arrows go from the passer to the scorer; thicker means more assists. Bigger dots made more assists.</p>` : `<div class="empty" style="border:0"><b>No assists for ${esc(s.abbr)} yet</b></div>`}
  </div>`;
  const seg = $('.seg', pane); if (seg) requestAnimationFrame(() => placeKnob(seg));
  pane.onclick = e => { const b = e.target.closest('[data-astside]'); if (b) { astSide = +b.dataset.astside; drawAssists(pane, d, sides); } };
}

/* ---------------- team page: lineups (five-man units, on/off, minutes) over the last 5 or 10 games or the season ----------------
   Each game's full feed is read once and boiled down to both teams' minutes and five-man units (with the score and the
   estimated possessions while each five played); only that small summary is kept. A finished game's summary is also
   kept in the browser between visits, so the season view reads a feed only for games it hasn't seen before. */
const LU_GAMES = new Map(), LU_KEEP = 'fc-lu2';
const luR2 = v => Math.round(v * 100) / 100;
function luBoil(d) {
  const R = rtStints(d), L = R ? rtLineups(d, R) : null, all = {};
  for (const [tid, ps] of Object.entries(R?.roster || rtPlayers(d))) {
    // seconds on the floor in each period, from the stints (cut at the period breaks)
    const per = R ? Math.max(R.lastP, RT_REG) : 0, q = {};
    if (R) for (const p of ps) { const st = R.stints[p.id]; if (!st?.length) continue; q[p.id] = Array.from({ length: per }, (_, i) => { const a0 = rtPerStart(i + 1), b0 = a0 + rtPerLen(i + 1); return Math.round(st.reduce((t, [a, b]) => t + Math.max(0, Math.min(b, b0) - Math.max(a, a0)), 0)); }); }
    all[tid] = { q, mins: Object.fromEntries(ps.filter(p => p.min > 0).map(p => [p.id, p.min])), names: Object.fromEntries(ps.map(p => [p.id, p.short || p.name])),
      units: (L?.[tid] || []).map(({ ids, secs, pf, pa, op, dp }) => ({ ids, secs: Math.round(secs), pf, pa, op: luR2(op), dp: luR2(dp) })) };
  }
  return { all, keep: !!(R && d.header?.competitions?.[0]?.status?.type?.completed) };
}
function luGameAll(gid) {
  if (LU_GAMES.has(gid)) return LU_GAMES.get(gid);
  const key = `${LU_KEEP}:${LG}:${gid}`;
  const p = glStoreGet(key).then(async c => {
    if (c?.d) return c.d;
    const { all, keep } = luBoil(await getJSON(`${API}/summary?event=${gid}`, { timeout: 15000 }));
    if (keep) glStorePut(key, { t: Date.now(), d: all });
    return all;
  });
  p.catch(() => LU_GAMES.delete(gid));
  LU_GAMES.set(gid, p); if (LU_GAMES.size > 120) LU_GAMES.delete(LU_GAMES.keys().next().value);
  return p;
}
const luGame = async (gid, tid) => (await luGameAll(gid))[tid] || null;
// read a list of games three at a time; a game that won't load comes back as null
async function luMany(ids, one) {
  const got = new Array(ids.length); let i = 0;
  await Promise.all([0, 1, 2].map(async () => { while (i < ids.length) { const j = i++; try { got[j] = await one(ids[j]); } catch (e) { got[j] = null; } } }));
  return got;
}

// per 100 possessions (nothing under one possession, where a rate means nothing)
const luRt = (pts, poss) => poss >= 1 ? pts / poss * 100 : null;
const luNet = s => { const o = luRt(s.pf, s.op), d = luRt(s.pa, s.dp); return o == null || d == null ? null : o - d; };
const luAdd = (a, u) => { a.secs += u.secs; a.pf += u.pf; a.pa += u.pa; a.op += u.op || 0; a.dp += u.dp || 0; return a; };
const luZero = () => ({ secs: 0, pf: 0, pa: 0, op: 0, dp: 0 });
const luSgn = (v, dp = 1) => v == null ? '–' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(dp)}`;
// the same, with the sign apart from the number so the number can count up
const luSgnH = v => v == null ? '–' : `<i>${v >= 0.05 ? '+' : v <= -0.05 ? '−' : ''}</i>${Math.abs(v).toFixed(1)}`;
const luCls = v => v == null ? '' : v >= 0.05 ? 'up' : v <= -0.05 ? 'dn' : '';
// every five-man unit across the games, with its ratings
function luUnits(vs) {
  const U = new Map();
  for (const v of vs) for (const u of v.units) { const k = [...u.ids].sort().join('-'), a = U.get(k) || Object.assign(luZero(), { ids: u.ids, games: 0 }); luAdd(a, u); a.games++; U.set(k, a); }
  return [...U.values()].map(u => Object.assign(u, { off: luRt(u.pf, u.op), def: luRt(u.pa, u.dp), net: luNet(u) })).sort((a, b) => b.secs - a.secs);
}
// each player's on/off: the team with him on the floor against the team with him on the bench, in the games he played
function luOnOff(vs) {
  const P = {};
  for (const v of vs) {
    const T = luZero(), on = {};
    for (const u of v.units) { luAdd(T, u); for (const id of u.ids) luAdd(on[id] = on[id] || luZero(), u); }
    for (const [id, o] of Object.entries(on)) {
      const x = P[id] = P[id] || { id, on: luZero(), off: luZero(), gp: 0 };
      luAdd(x.on, o); luAdd(x.off, { secs: T.secs - o.secs, pf: T.pf - o.pf, pa: T.pa - o.pa, op: T.op - o.op, dp: T.dp - o.dp }); x.gp++;
    }
  }
  return Object.values(P).map(x => { const a = luNet(x.on), b = luNet(x.off); return Object.assign(x, { netOn: a, netOff: b, swing: a == null || b == null ? null : a - b }); });
}
// enough time to take a rating seriously: a unit needs a few minutes a game, a player's swing needs real time both ways
const luUnitQ = games => Math.max(8, Math.round(games * 1.2)) * 60;
const luSwingOk = x => x.on.secs >= Math.max(30, x.gp * 8) * 60 && x.off.secs >= Math.max(20, x.gp * 4) * 60;
// a bar that grows out from the middle: right and green for a plus, left and red for a minus
const luBar = (v, cap) => v == null ? '<span class="lu-nb"></span>' : `<span class="lu-nb"><i class="${luCls(v)}" style="${v >= 0 ? 'left' : 'right'}:50%;width:${(Math.min(Math.abs(v), cap) / cap * 50).toFixed(1)}%"></i></span>`;
const luFive = (ids, nameOf) => ids.map(id => `<button data-player="${esc(id)}">${esc(nameOf(id))}</button>`).join('<i>·</i>');

async function fillLineups(box, tid, evs, sheet) {
  const done = evs.filter(e => e.state === 'post');
  if (!done.length) { box.hidden = true; return; }
  const ranges = [5, ...(done.length > 5 ? [10] : []), ...(done.length > 10 ? ['season'] : [])];
  let n = { 10: 10, season: 'season' }[lsGet('fc-lu-n')] || 5, drawN = 0;
  if (!ranges.includes(n)) n = ranges.at(-1);
  let tab = ['units', 'onoff', 'min'].includes(lsGet('fc-lu-tab')) ? lsGet('fc-lu-tab') : 'units';
  const sort = { units: lsGet('fc-lu-su') === 'net' ? 'net' : 'min', onoff: lsGet('fc-lu-so') === 'swing' ? 'swing' : 'min' };
  const knobs = () => $$('.seg', box).forEach(placeKnob);
  const rangeLab = k => k === 'season' ? 'Season' : `Last ${k}`;
  const head = () => `<div class="card-h"><h4>Lineups</h4>${ranges.length > 1 ? `<div class="seg lu-seg" data-luseg><span class="knob"></span>${ranges.map(k => `<button data-lun="${k}" aria-pressed="${n === k}">${rangeLab(k)}</button>`).join('')}</div>` : `<span class="eyebrow">Last ${plural(done.length, 'game')}</span>`}</div>`;
  const teamName = S.teams[tid]?.short || S.teams[tid]?.name || 'The team';

  // the five-man units view
  const unitsView = L => {
    const q = luUnitQ(L.G.length), by = sort.units;
    const list = by === 'net' ? L.units.filter(u => u.secs >= q && u.net != null).sort((a, b) => b.net - a.net) : L.units;
    const top = list.slice(0, 10), cap = Math.max(10, ...top.map(u => Math.abs(u.net || 0)));
    if (!top.length) return `<p class="lu-none">${by === 'net' ? `No five has played ${Math.round(q / 60)} minutes together yet. Sort by minutes to see them all.` : 'Not enough play-by-play to piece lineups together yet.'}</p>`;
    return `<div class="lu2 lu2-u" role="table" aria-label="Five-man units">
      <div class="lu2-r lu2-hd" role="row"><span role="columnheader">Lineup</span><span role="columnheader">Min</span><span role="columnheader" title="Games these five played together">GP</span><span role="columnheader" title="Points scored per 100 possessions">Off</span><span role="columnheader" title="Points allowed per 100 possessions">Def</span><span role="columnheader" title="Points scored minus allowed, per 100 possessions">Net rating</span><span role="columnheader" title="Plus/minus together">+/−</span></div>
      ${top.map(u => { const pm = u.pf - u.pa; return `<div class="lu2-r" role="row"><span class="lu-n" role="cell">${luFive(u.ids, L.nameOf)}</span>
        <span role="cell" data-l="Min">${rtMS(u.secs)}</span><span role="cell" data-l="GP" class="lu2-m">${u.games}</span>
        <span role="cell" data-l="Off">${u.off == null ? '–' : u.off.toFixed(1)}</span><span role="cell" data-l="Def">${u.def == null ? '–' : u.def.toFixed(1)}</span>
        <span role="cell" data-l="Net" class="lu2-net">${luBar(u.net, cap)}<b class="${luCls(u.net)}">${luSgn(u.net)}</b></span>
        <span role="cell" data-l="+/−" class="lu-pm ${pm > 0 ? 'up' : pm < 0 ? 'dn' : ''}">${pm > 0 ? '+' : pm < 0 ? '−' : ''}${Math.abs(pm)}</span></div>`; }).join('')}
    </div>${by === 'net' ? `<p class="rot-note">Units with ${Math.round(q / 60)}+ minutes together, best net rating first.</p>` : ''}`;
  };
  // the on/off view
  const onoffView = L => {
    const by = sort.onoff, rows = [...L.oo].filter(x => x.on.secs >= 60);
    rows.sort(by === 'swing' ? (a, b) => (luSwingOk(b) - luSwingOk(a)) || ((b.swing ?? -1e9) - (a.swing ?? -1e9)) : (a, b) => b.on.secs - a.on.secs);
    const cap = Math.max(10, ...rows.map(x => Math.abs(x.swing || 0)));
    if (!rows.length) return '<p class="lu-none">Not enough play-by-play to work out on/off yet.</p>';
    return `<div class="lu2 lu2-o" role="table" aria-label="On/off">
      <div class="lu2-r lu2-hd" role="row"><span role="columnheader">Player</span><span role="columnheader" title="Minutes on the floor">Min on</span><span role="columnheader" title="Net rating with him on the floor">Net on</span><span role="columnheader" title="Net rating with him on the bench, in games he played">Net off</span><span role="columnheader" title="Net on minus net off">Swing</span></div>
      ${rows.map(x => `<div class="lu2-r${luSwingOk(x) ? '' : ' thin'}" role="row"><span class="lu-n" role="cell"><button data-player="${esc(x.id)}">${esc(L.nameOf(x.id))}</button></span>
        <span role="cell" data-l="Min on">${Math.round(x.on.secs / 60)}</span>
        <span role="cell" data-l="Net on" class="${luCls(x.netOn)}">${luSgn(x.netOn)}</span><span role="cell" data-l="Net off" class="${luCls(x.netOff)}">${luSgn(x.netOff)}</span>
        <span role="cell" data-l="Swing" class="lu2-net">${luBar(x.swing, cap)}<b class="${luCls(x.swing)}">${luSgn(x.swing)}</b></span></div>`).join('')}
    </div><p class="rot-note">How the ${esc(teamName)} did with each player on the floor and on the bench, in the games he played. Dimmed rows haven't played enough both ways to lean on.</p>`;
  };
  // the minutes view: minutes by game (hover or tap for the quarter split) and role changes
  const minView = L => {
    const { G, nameOf } = L;
    const ids = [...new Set(G.flatMap(x => Object.keys(x.v.mins)))];
    const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
    const rows = ids.map(id => {
      const m = G.map(x => x.v.mins[id] || 0), played = m.filter(v => v > 0);
      // games he sat out don't count as 0 minutes (an injury isn't a role change)
      const late = m.slice(-3).filter(v => v > 0), early = m.slice(0, -3).filter(v => v > 0), d = G.length >= 5 && early.length && late.length ? avg(late) - avg(early) : 0;
      return { id, m, avg: avg(played), tot: m.reduce((s, v) => s + v, 0), gp: played.length, d };
    }).sort((a, b) => b.tot - a.tot);
    const cell = (v, j, id) => { const qs = G[j].v.q?.[id]; return `<td class="lu-c" style="--h:${Math.min(1, v / 40).toFixed(2)}"${v ? ` tabindex="0" data-luq="${esc(id)}|${j}"` : ''}${qs ? '' : v ? ' data-noq' : ''}>${v || '<i>–</i>'}</td>`; };
    const tag = r => Math.abs(r.d) >= 5 ? `<em class="lu-tr ${r.d > 0 ? 'up' : 'dn'}" title="Minutes a game over his last 3, against the ${G.length - 3} before (games he played)">${r.d > 0 ? '▲' : '▼'} ${Math.abs(r.d).toFixed(0)} min</em>` : '';
    const shifts = rows.filter(r => Math.abs(r.d) >= 5);
    return `<p class="lu-sub">${shifts.length ? `Role changes: ${shifts.slice(0, 3).map(r => `<b>${esc(nameOf(r.id))}</b> ${r.d > 0 ? 'up' : 'down'} ${Math.abs(r.d).toFixed(0)} min a game`).join(', ')} over the last 3.` : G.length < 5 ? `Role changes show once there are 5 games to compare.` : 'No big minutes swings over the last 3 games.'}</p>
      <div class="lu-mw drag-x" data-drag><table class="lu-mt"><thead><tr><th class="lu-pn">Player</th>${G.map(x => `<th title="${esc(fmtShortDate(x.e.date))}"><button data-game="${esc(x.e.id)}">${x.e.home ? '' : '@'}${esc(x.e.op.abbreviation)}</button></th>`).join('')}<th>Avg</th><th class="lu-trh">Role</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th class="lu-pn"><button data-player="${esc(r.id)}">${esc(nameOf(r.id))}</button></th>${r.m.map((v, j) => cell(v, j, r.id)).join('')}<td class="lu-avg">${r.avg.toFixed(1)}</td><td class="lu-trc">${tag(r)}</td></tr>`).join('')}</tbody></table></div>`;
  };
  // three tiles up top: the best unit, the biggest on/off swing, and the unit that's struggling
  const tiles = L => {
    const q = luUnitQ(L.G.length), ok = L.units.filter(u => u.secs >= q && u.net != null).sort((a, b) => b.net - a.net);
    const best = ok[0], worst = ok.length > 1 && ok.at(-1).net < 0 ? ok.at(-1) : null;
    const sw = L.oo.filter(x => luSwingOk(x) && x.swing != null).sort((a, b) => b.swing - a.swing)[0];
    const t = (lab, v, sub) => `<div class="lu2-tile"><span>${lab}</span><b class="${luCls(v)}">${luSgnH(v)}</b><small>${sub}</small></div>`;
    const five = u => u.ids.map(id => esc(L.nameOf(id))).join(' · ');
    const out = [
      best && t(`Best lineup (${Math.round(q / 60)}+ min)`, best.net, `${five(best)}, ${Math.round(best.secs / 60)} min`),
      sw && t('Biggest on/off swing', sw.swing, `${esc(L.nameOf(sw.id))}: ${luSgn(sw.netOn)} with him, ${luSgn(sw.netOff)} without`),
      worst && t('Struggling unit', worst.net, `${five(worst)}, ${Math.round(worst.secs / 60)} min`),
    ].filter(Boolean);
    return out.length ? `<div class="lu2-tiles">${out.join('')}</div>` : '';
  };
  const tabs = [['units', 'Five-man units'], ['onoff', 'On/off'], ['min', 'Minutes']];
  const sorts = { units: [['min', 'Minutes'], ['net', 'Net rating']], onoff: [['min', 'Minutes'], ['swing', 'Swing']] };
  const lede = { units: 'Every five-man group that played together, with how they scored and defended per 100 possessions.', onoff: `How the ${esc(teamName)} do with each player on the floor and on the bench. Net rating is points scored minus allowed per 100 possessions.`, min: '' };
  const bodyHTML = L => `<div class="lu2-bar"><div class="lu2-tabs" role="tablist" aria-label="Lineup views">${tabs.map(([k, l]) => `<button role="tab" data-lutab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
      ${sorts[tab] ? `<div class="lu2-sort"><span>Sort</span><div class="seg sm" data-lusortseg><span class="knob"></span>${sorts[tab].map(([k, l]) => `<button data-lusort="${k}" aria-pressed="${sort[tab] === k}">${l}</button>`).join('')}</div></div>` : ''}</div>
    <div class="lu2-view" data-luview="${tab}">${lede[tab] ? `<p class="lu-sub">${lede[tab]}</p>` : ''}${{ units: unitsView, onoff: onoffView, min: minView }[tab](L)}</div>`;
  const render = (grow = true) => {
    const L = box._lu; if (!L) return;
    const v = $('.lu2-body', box); if (!v) return;
    v.innerHTML = bodyHTML(L); knobs(); wireDrag(box);
    if (grow && canMove()) $$('.lu-nb i', v).forEach((b, i) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 520, delay: 60 + i * 35, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  };
  const draw = async () => {
    const my = ++drawN, list = n === 'season' ? done : done.slice(-n);
    box.innerHTML = head() + '<div class="sk" style="height:220px;border-radius:12px"></div>'; knobs();
    const got = await luMany(list.map(e => e.id), gid => luGame(gid, tid));
    if (my !== drawN || !sheet.alive) return;
    const G = list.map((e, j) => ({ e, v: got[j] })).filter(x => x.v);
    if (!G.length) { box.innerHTML = head() + '<p class="lu-none">These games didn\'t load. Try again in a minute.</p>'; knobs(); return; }
    const names = Object.assign({}, ...G.map(x => x.v.names)), nameOf = id => (names[id] || '?').replace(/^\w+\. /, '');
    const vs = G.map(x => x.v);
    box._lu = { G, nameOf, units: luUnits(vs), oo: luOnOff(vs) };
    box.innerHTML = `${head()}${tiles(box._lu)}<div class="lu2-body"></div>
      <p class="rot-note">From each game's play-by-play${G.length < list.length ? ` (${plural(list.length - G.length, 'game')} didn't load)` : ''}. Possessions are estimated from shots, free throws, turnovers and offensive rebounds.</p>`;
    knobs(); render();
    if (canMove()) countUp($$('.lu2-tile b', box));
  };
  // hover (or tap, on a phone) a game's minutes: how they split by quarter
  const tip = document.createElement('div'); tip.className = 'lu-qtip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  const perLab = i => i < RT_REG ? (RT_REG === 2 ? `H${i + 1}` : `Q${i + 1}`) : `OT${i - RT_REG > 0 ? i - RT_REG + 1 : ''}`;
  const show = td => {
    const L = box._lu, [id, j] = (td.dataset.luq || '').split('|'), g = L?.G[+j]; if (!g) return;
    const qs = g.v.q?.[id], tot = qs ? qs.reduce((a, b) => a + b, 0) : 0;
    tip.innerHTML = `<div class="lu-qh"><b>${esc(L.nameOf(id))}</b><span>${g.e.home ? 'vs' : '@'} ${esc(g.e.op.abbreviation)} · ${esc(fmtShortDate(g.e.date))}</span></div>
      ${qs ? `<div class="lu-qg">${qs.map((s, i) => `<div class="lu-qr"><span>${perLab(i)}</span><i><u style="width:${Math.min(100, s / rtPerLen(i + 1) * 100).toFixed(1)}%"></u></i><b>${s ? rtMS(s) : '–'}</b></div>`).join('')}</div>
      <div class="lu-qf"><span>Total</span><b>${rtMS(tot)}</b></div>` : '<p class="lu-qn">No play-by-play for this game, so no quarter split.</p>'}`;
    if (!tip.isConnected) document.body.append(tip);
    tip.hidden = false;
    const r = zRect(td), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
    x = Math.max(8, Math.min(vw() - w - 8, x)); if (y < 8) y = r.bottom + 8;
    tip.style.left = `${Math.round(x)}px`; tip.style.top = `${Math.round(y)}px`;
    $$('.lu-c.on', box).forEach(c => c.classList.remove('on')); td.classList.add('on');
  };
  const hide = () => { tip.hidden = true; $$('.lu-c.on', box).forEach(c => c.classList.remove('on')); };
  box.addEventListener('pointerover', e => { const td = e.target.closest('[data-luq]'); if (td && e.pointerType === 'mouse') show(td); });
  box.addEventListener('pointerout', e => { const td = e.target.closest('[data-luq]'); if (td && e.pointerType === 'mouse' && !td.contains(e.relatedTarget)) hide(); });
  box.addEventListener('click', e => { const td = e.target.closest('[data-luq]'); if (!td) return; e.stopPropagation(); td.classList.contains('on') && !tip.hidden ? hide() : show(td); });
  let ptrAt = 0; box.addEventListener('pointerdown', () => { ptrAt = Date.now(); });
  box.addEventListener('focusin', e => { const td = e.target.closest('[data-luq]'); if (td && Date.now() - ptrAt > 600) show(td); }); // keyboard only; a tap is handled by its click
  box.addEventListener('focusout', e => { if (e.target.closest('[data-luq]') && !box.contains(e.relatedTarget)) hide(); });
  // scrolling anything (the panel, the grid) or tapping elsewhere puts it away; closing the panel removes it
  addEventListener('scroll', hide, { capture: true, passive: true });
  const away = e => { if (!e.target.closest?.('[data-luq]')) hide(); };
  document.addEventListener('pointerdown', away, true);
  const gone = setInterval(() => { if (!sheet.alive || !box.isConnected) { clearInterval(gone); tip.remove(); removeEventListener('scroll', hide, { capture: true }); document.removeEventListener('pointerdown', away, true); } }, 2000);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-lun],[data-lutab],[data-lusort]'); if (!b) return; e.stopPropagation();
    if (e.detail) b.blur();
    if (b.dataset.lun) { const k = b.dataset.lun === 'season' ? 'season' : +b.dataset.lun; if (k === n) return; n = k; lsSet('fc-lu-n', k === 5 ? null : String(k)); hide(); draw(); }
    else if (b.dataset.lutab) { if (b.dataset.lutab === tab) return; tab = b.dataset.lutab; lsSet('fc-lu-tab', tab === 'units' ? null : tab); hide(); render(); }
    else { const k = b.dataset.lusort; if (sort[tab] === k) return; sort[tab] = k; lsSet(tab === 'units' ? 'fc-lu-su' : 'fc-lu-so', k === 'min' ? null : k); render(); }
  });
  // arrow keys move between the view tabs
  box.addEventListener('keydown', e => {
    const b = e.target.closest('[data-lutab]'); if (!b || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const all = $$('[data-lutab]', box), i = all.indexOf(b), nx = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length];
    e.preventDefault(); nx.click(); $(`[data-lutab="${nx.dataset.lutab}"]`, box)?.focus();
  });
  await draw();
}

/* ---------------- player page: on/off ----------------
   How his team did with him on the floor and on the bench, over his last 10 games or the season, from the same
   per-game summaries the team page's Lineups card keeps (so opening a teammate, or the team, reads no feed twice). */
async function fillOnOff(box, pid, sheet) {
  let log = [];
  try { log = (await gameLog(pid)).filter(g => g.id && (g.min || 0) > 0); } catch (e) {}
  if (!sheet.alive) return;
  if (!log.length) { box.hidden = true; return; }
  const ranges = [10, ...(log.length > 10 ? ['season'] : [])];
  let n = lsGet('fc-oo-n') === 'season' && ranges.includes('season') ? 'season' : 10, drawN = 0;
  const head = () => `<div class="card-h"><h4>On/off</h4>${ranges.length > 1 ? `<div class="seg lu-seg" data-ooseg><span class="knob"></span>${ranges.map(k => `<button data-oon="${k}" aria-pressed="${n === k}">${k === 'season' ? 'Season' : 'Last 10'}</button>`).join('')}</div>` : `<span class="eyebrow">Last ${plural(log.length, 'game')}</span>`}</div>`;
  const knobs = () => $$('.seg', box).forEach(placeKnob);
  const ord = k => { const s = ['th', 'st', 'nd', 'rd'], v = k % 100; return k + (s[(v - 20) % 10] || s[v] || s[0]); };
  const draw = async () => {
    const my = ++drawN, list = n === 'season' ? log : log.slice(0, 10);
    box.innerHTML = head() + '<div class="sk" style="height:150px;border-radius:12px"></div>'; knobs();
    const got = await luMany(list.map(g => g.id), luGameAll);
    if (my !== drawN || !sheet.alive || !box.isConnected) return;
    // his team in each game is the side he's listed on
    const vs = got.map(all => all && Object.entries(all).find(([, v]) => v.units.some(u => u.ids.includes(String(pid))))).filter(Boolean);
    if (!vs.length) { box.innerHTML = head() + '<p class="lu-none">Not enough play-by-play in these games to work out on/off yet.</p>'; knobs(); return; }
    const tids = vs.map(([t]) => t), tid = tids[0], mine = vs.filter(([t]) => t === tid).map(([, v]) => v);
    const oo = luOnOff(mine), me = oo.find(x => x.id === String(pid));
    const names = Object.assign({}, ...mine.map(v => v.names)), me2 = (names[pid] || '').replace(/^\w+\. /, '') || 'him';
    const tm = S.teams[tid] || {}, tn = tm.short || tm.name || 'His team';
    if (!me || me.netOn == null) { box.innerHTML = head() + '<p class="lu-none">Not enough play-by-play in these games to work out on/off yet.</p>'; knobs(); return; }
    const ok = luSwingOk(me), peers = oo.filter(x => luSwingOk(x) && x.swing != null).sort((a, b) => b.swing - a.swing), rank = peers.findIndex(x => x.id === me.id) + 1;
    const say = v => v >= 0.05 ? `outscore teams by ${Math.abs(v).toFixed(1)}` : v <= -0.05 ? `are outscored by ${Math.abs(v).toFixed(1)}` : 'break even';
    const cap = Math.max(10, Math.abs(me.netOn), Math.abs(me.netOff ?? 0));
    const row = (lab, v, mins) => `<div class="oo-r"><span>${lab}</span>${luBar(v, cap)}<b class="${luCls(v)}">${luSgn(v)}</b><small>${mins} min</small></div>`;
    box.innerHTML = `${head()}
      <div class="oo">
        <div class="oo-big"><span>Swing</span><b class="${luCls(me.swing)}">${luSgnH(me.swing)}</b><small>${rank ? `${rank === 1 ? 'Biggest' : `${ord(rank)}-biggest`} on the ${esc(tn)}` : 'Net on minus net off'}</small></div>
        <div class="oo-rows">${row('With him', me.netOn, Math.round(me.on.secs / 60))}${row('Without him', me.netOff, Math.round(me.off.secs / 60))}</div>
      </div>
      <p class="lu-sub">The ${esc(tn)} ${say(me.netOn)} per 100 possessions with ${esc(me2)} on the floor${me.netOff == null ? '' : ` and ${say(me.netOff)} when he sits`}, over ${plural(mine.length, 'game')}.${ok ? '' : ' He hasn\'t played enough time both ways yet for this to mean much.'}</p>
      <p class="rot-note">From each game's play-by-play, in games he played${tids.some(t => t !== tid) ? ` for the ${esc(tn)}` : ''}. Net rating is points scored minus allowed per 100 possessions (possessions estimated from shots, free throws, turnovers and offensive rebounds).</p>`;
    knobs();
    if (canMove()) { $$('.lu-nb i', box).forEach((b, i) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 560, delay: 80 + i * 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); countUp($$('.oo-big b', box)); }
  };
  box.addEventListener('click', e => { const b = e.target.closest('[data-oon]'); if (!b) return; e.stopPropagation(); if (e.detail) b.blur(); const k = b.dataset.oon === 'season' ? 'season' : 10; if (k === n) return; n = k; lsSet('fc-oo-n', k === 10 ? null : 'season'); draw(); });
  await draw();
}
