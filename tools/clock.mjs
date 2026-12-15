// Clock for the scheduled jobs. GitHub has been skipping most scheduled runs (about half of them in mid-November,
// nearly all of them by December), so the data went stale for hours at a time. This keeps time instead: it runs on
// GitHub for about 5¾ hours, then starts a fresh copy of itself (and the watchdog starts it again if that ever breaks).
// Once a minute it reads the schedule lines of every workflow and, when a scheduled time has passed by a few minutes
// with no run of that workflow since, starts that workflow. Runs that GitHub's own schedule does start are left alone,
// so a job isn't run twice on purpose.
//
//   DRY=1 node tools/clock.mjs     show what it would start right now, change nothing, then stop
//                                  (without GITHUB_TOKEN it reads through the gh command line tool)
//   node tools/clock.mjs --test    check the schedule maths
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const REPO = process.env.GITHUB_REPOSITORY || 'larosa023/fullcourt', TOKEN = process.env.GITHUB_TOKEN;
const DRY = !!process.env.DRY, RUNNER = process.env.RUNNER_TYPE || 'ubuntu-latest';
const RUN_MIN = 345; // stop and hand over before GitHub's 6-hour limit on a job
const SELF = 'clock.yml', DIR = '.github/workflows';
const MIN = 60e3;

// ---------- schedule maths (cron as GitHub reads it: minute hour day month weekday, in UTC) ----------
function field(s, lo, hi) {
  const out = new Set();
  for (const part of s.split(',')) {
    const [range, stepS] = part.split('/'), step = stepS ? +stepS : 1;
    let a = lo, b = hi;
    if (range !== '*') { const [x, y] = range.split('-').map(Number); a = x; b = y ?? (stepS ? hi : x); }
    for (let v = a; v <= b; v += step) out.add(v);
  }
  return out;
}
export function parse(cron) {
  const [m, h, dom, mon, dow] = cron.trim().split(/\s+/);
  const d = field(dow, 0, 7); if (d.has(7)) d.add(0);
  return { m: field(m, 0, 59), h: field(h, 0, 23), dom: field(dom, 1, 31), mon: field(mon, 1, 12), dow: d, anyDom: dom === '*', anyDow: dow === '*' };
}
function hit(c, t) {
  if (!c.m.has(t.getUTCMinutes()) || !c.h.has(t.getUTCHours()) || !c.mon.has(t.getUTCMonth() + 1)) return false;
  const a = c.dom.has(t.getUTCDate()), b = c.dow.has(t.getUTCDay());
  return c.anyDom || c.anyDow ? a && b : a || b; // like cron: when both day fields are set, either one matches
}
// the newest scheduled time at or before `t` (looks back up to 8 days), or null
export function lastSlot(crons, t) {
  let x = Math.floor(t / MIN) * MIN;
  for (let i = 0; i < 8 * 1440; i++, x -= MIN) if (crons.some(c => hit(c, new Date(x)))) return x;
  return null;
}

// ---------- GitHub ----------
async function gh(path, opt = {}) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { ...opt, headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${TOKEN}`, 'user-agent': 'fullcourt-clock', ...(opt.headers || {}) } });
      if ((r.status >= 500 || r.status === 429) && i < 2) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) { if (i >= 2) throw e; await sleep(5000 * (i + 1)); }
  }
}
// the newest runs of a workflow on main; throws rather than guess when GitHub doesn't answer
async function recent(file) {
  const path = `/actions/workflows/${file}/runs?branch=main&per_page=5`;
  if (!TOKEN) return JSON.parse(execFileSync('gh', ['api', `repos/${REPO}${path}`], { encoding: 'utf8' })).workflow_runs;
  const r = await gh(path); if (!r.ok) throw new Error(`HTTP ${r.status} reading ${file} runs`);
  const runs = (await r.json()).workflow_runs; if (!Array.isArray(runs)) throw new Error(`no run list for ${file}`);
  return runs;
}
const start = (file, runner) => DRY ? Promise.resolve({ status: 204 }) : gh(`/actions/workflows/${file}/dispatches`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: 'main', ...(runner ? { inputs: { runner } } : {}) }) });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// every workflow that has a schedule and can be started by hand
function jobs() {
  const out = [];
  for (const f of readdirSync(DIR)) {
    if (!/\.ya?ml$/.test(f) || f === SELF) continue;
    const y = readFileSync(`${DIR}/${f}`, 'utf8');
    const crons = [...y.matchAll(/^\s*-\s*cron:\s*['"]([^'"]+)['"]/gm)].map(m => parse(m[1]));
    if (crons.length && /^\s*workflow_dispatch:/m.test(y)) out.push({ file: f, crons, runnerInput: /^\s*runner:/m.test(y) });
  }
  return out;
}

const done = new Map(); // workflow file → the scheduled time already taken care of
async function tick(list, now) {
  for (const j of list) try {
    const slot = lastSlot(j.crons, now); if (slot == null || done.get(j.file) === slot) continue;
    const prev = lastSlot(j.crons, slot - MIN), gap = prev ? (slot - prev) / MIN : 1440;
    const grace = Math.min(20, Math.max(5, Math.round(gap / 3))); // give GitHub's own (often late) run a chance first
    if (now < slot + grace * MIN) continue;
    const runs = await recent(j.file);
    if (runs.some(r => Date.parse(r.created_at) >= slot - MIN)) { done.set(j.file, slot); continue; }
    const r = await start(j.file, j.runnerInput ? RUNNER : null);
    const at = new Date(slot).toISOString().slice(0, 16).replace('T', ' ');
    if (r.status === 204) { done.set(j.file, slot); console.log(`${new Date(now).toISOString().slice(11, 16)} started ${j.file} (due ${at} UTC, GitHub hadn't run it)`); }
    else console.log(`couldn't start ${j.file} (HTTP ${r.status}), will try again next minute`);
  } catch (e) { console.log(`couldn't check ${j.file}: ${e.message}`); }
}

if (process.argv.includes('--test')) {
  const eq = (a, b, what) => { if (a !== b) { console.error(`FAIL ${what}: ${a && new Date(a).toISOString()} != ${b && new Date(b).toISOString()}`); process.exitCode = 1; } };
  const T = s => Date.parse(s);
  eq(lastSlot([parse('7,37 * * * *')], T('2026-12-15T08:20:00Z')), T('2026-12-15T08:07:00Z'), 'half-hourly');
  eq(lastSlot([parse('13 */3 * * *')], T('2026-12-15T08:20:00Z')), T('2026-12-15T06:13:00Z'), 'every 3 hours');
  eq(lastSlot([parse('4,19,34,49 * * * *')], T('2026-12-15T08:19:30Z')), T('2026-12-15T08:19:00Z'), 'on the minute');
  eq(lastSlot([parse('23 9 * * 1')], T('2026-12-15T08:20:00Z')), T('2026-12-14T09:23:00Z'), 'weekly Monday');
  eq(lastSlot([parse('29 12 * * 2')], T('2026-12-15T08:20:00Z')), T('2026-12-08T12:29:00Z'), 'weekly Tuesday, not yet today');
  eq(lastSlot(['5 15 * * *', '5 20 * * *', '35 22 * * *', '45 23 * * *', '45 1 * * *'].map(parse), T('2026-12-15T08:20:00Z')), T('2026-12-15T01:45:00Z'), 'several lines');
  eq(lastSlot([parse('0 0 * * 7')], T('2026-12-15T08:20:00Z')), T('2026-12-13T00:00:00Z'), 'Sunday as 7');
  const list = jobs(); if (list.length < 10) { console.error(`FAIL only ${list.length} scheduled workflows found`); process.exitCode = 1; }
  console.log(process.exitCode ? 'schedule maths: FAILED' : `schedule maths: ok · ${list.length} scheduled workflows: ${list.map(j => j.file).join(', ')}`);
} else {
  if (!TOKEN && !DRY) { console.error('GITHUB_TOKEN is needed'); process.exit(1); }
  const list = jobs(), began = Date.now();
  console.log(`keeping time for ${list.length} workflows: ${list.map(j => j.file).join(', ')}${DRY ? ' (dry run)' : ''}`);
  do {
    try { await tick(list, Date.now()); } catch (e) { console.log('tick failed:', e.message); }
    if (DRY) break;
    await sleep(MIN - (Date.now() % MIN) + 20e3); // 20 s past each minute
  } while (Date.now() - began < RUN_MIN * MIN);
  if (!DRY) { // hand over to a fresh copy (it cancels this one when it starts)
    for (let i = 0; i < 6; i++) {
      try { const r = await start(SELF, RUNNER); if (r.status === 204) { console.log('started the next clock'); break; } console.log(`couldn't start the next clock (HTTP ${r.status})`); }
      catch (e) { console.log("couldn't start the next clock:", e.message); }
      await sleep(MIN);
    }
  }
}
