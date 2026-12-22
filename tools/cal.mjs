// Team schedules as calendar files that phones and computers can subscribe to: cal/nba-<ESPN team id>.ics and
// cal/wnba-<id>.ics. Built into the site by the pages workflow (every publish, and once a day), so a subscribed
// calendar follows moved games by itself. Scores are left out on purpose.
//   node tools/cal.mjs <folder>
// If ESPN doesn't answer for a team, the copy that's already published is kept, so nobody's calendar empties.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'cal', SITE = 'https://larosa023.github.io/fullcourt/';
const API = 'https://site.api.espn.com/apis/site/v2/sports/basketball';
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(u) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    catch (e) { if (i >= 2) throw e; await sleep(1500 * (i + 1)); }
  }
}
const txt = s => String(s ?? '').replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');
const utc = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
const etDay = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).replace(/-/g, '');
// lines longer than 75 bytes continue on the next one, after a space
function fold(l) {
  let out = '', n = 0;
  for (const c of l) { const b = Buffer.byteLength(c); if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; }
  return out;
}
export function ics(lg, name, events, now = Date.now()) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fullcourt//Schedules//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${txt(name)}`, `NAME:${txt(name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  for (const e of events) {
    const c = e.competitions?.[0]; if (!c || /postponed|canceled/i.test(c.status?.type?.name || '')) continue;
    const h = c.competitors.find(x => x.homeAway === 'home')?.team, a = c.competitors.find(x => x.homeAway === 'away')?.team; if (!h || !a) continue;
    const nm = t => t.shortDisplayName || t.nickname || t.displayName;
    const tv = [...new Set((c.broadcasts || []).filter(b => (!b.lang || b.lang === 'en') && !/radio/i.test(b.type?.shortName || '')).map(b => b.media?.shortName).filter(Boolean))].join(', ');
    const v = c.venue, where = [v?.fullName, v?.address?.city].filter(Boolean).join(', ');
    L.push('BEGIN:VEVENT', `UID:fullcourt-${lg}-${e.id}@larosa023.github.io`, `DTSTAMP:${utc(now)}`);
    if (e.timeValid === false) { const d = etDay(e.date); L.push(`DTSTART;VALUE=DATE:${d}`); } // time not set yet: an all-day entry
    else L.push(`DTSTART:${utc(e.date)}`, `DTEND:${utc(Date.parse(e.date) + 150 * 60e3)}`);
    L.push(`SUMMARY:${txt(`${nm(a)} at ${nm(h)}`)}`);
    if (where) L.push(`LOCATION:${txt(where)}`);
    const link = `${SITE}?league=${lg}&game=${e.id}`;
    L.push(`DESCRIPTION:${txt([tv && `TV: ${tv}`, link].filter(Boolean).join('\n'))}`, `URL:${link}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

let made = 0, kept = 0, missing = 0;
for (const lg of ['nba', 'wnba']) {
  let teams = [];
  try { teams = (await get(`${API}/${lg}/teams?limit=60`)).sports[0].leagues[0].teams.map(t => t.team); }
  catch (e) { console.log(lg, 'team list failed:', e.message); teams = Array.from({ length: 30 }, (_, i) => ({ id: String(i + 1), displayName: '' })); }
  for (const t of teams) {
    const file = `${lg}-${t.id}.ics`;
    try {
      const [reg, post] = await Promise.all([get(`${API}/${lg}/teams/${t.id}/schedule?seasontype=2`), get(`${API}/${lg}/teams/${t.id}/schedule?seasontype=3`).catch(() => null)]);
      const evs = [...(reg.events || []), ...(post?.events || [])];
      if (!evs.length || !t.displayName) throw new Error('no games listed');
      writeFileSync(`${OUT}/${file}`, ics(lg, `${t.displayName}`, evs)); made++;
    } catch (e) {
      const old = await fetch(`${SITE}cal/${file}`).then(r => r.ok ? r.text() : '').catch(() => '');
      if (old.startsWith('BEGIN:VCALENDAR')) { writeFileSync(`${OUT}/${file}`, old); kept++; } else missing++;
      console.log(file, e.message, old ? '(kept the published copy)' : '');
    }
  }
}
console.log(`calendars: ${made} built, ${kept} kept, ${missing} missing`);
