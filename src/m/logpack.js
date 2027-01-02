/* ---------------- every player's game log in one download (NBA, this season) ----------------
   The Bet Desk and Ask read a couple of hundred game logs at once. ESPN has one big file per player (about 350 KB each);
   the same lines are in the season file built every morning (tools/gamelogs.mjs, gamelog-data branch), 130 KB for the
   whole league. So those screens read that file, and only players whose team has played since it was built come from
   ESPN one by one. */
const LP = { at: 0, p: null, teams: new Map(), teamsAt: 0 };
const lpYear = () => +etNow().ymd.slice(0, 4) + (+etNow().ymd.slice(4, 6) >= 10 ? 1 : 0); // as the builder counts seasons
const lpIso = d => { const s = String(d); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}T23:30:00.000+00:00`; };
async function lpLoad() {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`https://raw.githubusercontent.com/larosa023/fullcourt/gamelog-data/gl/${lpYear()}.json`, { signal: ctl.signal, cache: 'no-cache' }); if (!r.ok) throw new Error(r.status);
    const S_ = await r.json(), R = S_.r, rows = new Map();
    R.p.forEach((p, i) => { const id = String(S_.players.id[p]); (rows.get(id) || rows.set(id, []).get(id)).push(i); });
    return { S: S_, rows, last: String(Math.max(...S_.games.d)) };
  } finally { clearTimeout(t); }
}
// a team's players are behind when it has finished a game the file doesn't have: on a day after the file's last, or today
async function lpBehind(last) {
  if (Date.now() - LP.teamsAt < 60e3 && LP.teams) return LP.teams;
  const out = new Set(), today = etNow().ymd; let day = addDays(last, 1);
  if (day < addDays(today, -4)) throw new Error('old');
  for (; day < today; day = addDays(day, 1)) { const t = await teamsOn(day); if (!t) throw new Error('unknown'); t.forEach(x => out.add(x)); }
  for (const g of S.date === today && S.games.length ? S.games : await scoreboardOn(today)) if (g.state === 'post') { out.add(String(g.home.id)); out.add(String(g.away.id)); }
  LP.teams = out; LP.teamsAt = Date.now(); return out;
}
// his log in the same shape gameLogFetch gives (newest first), or null when it has to come from ESPN
async function packLog(pid) {
  if (LGK !== 'nba') return null;
  if (!LP.p || Date.now() - LP.at > 3600e3) { LP.at = Date.now(); LP.p = lpLoad().catch(() => null); LP.p.then(x => { if (!x) LP.at = Date.now() - 3540e3; }); }
  const P = await LP.p; if (!P) return null;
  try {
    const rows = P.rows.get(String(pid)); if (!rows?.length) return null;
    const { games: G, teams: T, r: R } = P.S, team = i => String(R.t[i] ? G.a[R.g[i]] : G.h[R.g[i]]), behind = await lpBehind(P.last);
    const newest = rows[rows.length - 1], now = S.lt?.rows.find(x => String(x.id) === String(pid))?.teamId;
    if (behind.has(team(newest)) || (now && behind.has(String(now)))) return null;
    return rows.filter(i => G.st[R.g[i]] !== 1).map(i => {
      const g = R.g[i], home = !R.t[i], pf = home ? G.hs[g] : G.as[g], pa = home ? G.as[g] : G.hs[g], opp = String(home ? G.a[g] : G.h[g]);
      return { id: String(G.id[g]), date: lpIso(G.d[g]), opp: T[opp]?.[0] || '', oppId: opp, oppRank: null, atVs: home ? 'vs' : '@', res: pf > pa ? 'W' : 'L', score: `${Math.max(pf, pa)}-${Math.min(pf, pa)}${G.ot[g] ? ` ${G.ot[g] > 1 ? G.ot[g] : ''}OT` : ''}`,
        min: R.min[i], pts: R.pts[i], reb: R.reb[i], ast: R.ast[i], stl: R.stl[i], blk: R.blk[i], tov: R.tov[i], fg: [R.fgm[i], R.fga[i]], tp: [R.tpm[i], R.tpa[i]], ft: [R.ftm[i], R.fta[i]] };
    }).sort((a, b) => b.date.localeCompare(a.date));
  } catch (e) { return null; }
}
