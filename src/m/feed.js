/* ---------------- news (the panel on the Scores page) ----------------
   Headlines from ESPN, linked to the story there. Game recaps and highlight videos are left out: the game pages have
   those, and on a busy night they'd be the whole list. */
const FEED = { team: false, more: false, by: {} };
const fdAgo = iso => { const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60e3)); return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : m < 1440 * 7 ? `${Math.round(m / 1440)}d` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const fdImg = (u, w, h) => { const m = /^https:\/\/a\.espncdn\.com(\/(?:photo|media|i)\/[^?]+)/.exec(u || ''); return m ? `https://a.espncdn.com/combiner/i?img=${encodeURIComponent(m[1])}&w=${w}&h=${h}&scale=crop&cquality=80` : ''; };
async function fdLoad(team) {
  const k = team || 'all', c = FEED.by[k]; if (c && Date.now() - c.at < 5 * 60e3) return c.list;
  const r = await fetch(`${API}/news?limit=50${team ? `&team=${encodeURIComponent(team)}` : ''}`); if (!r.ok) throw new Error(r.status);
  const seen = new Set(), list = ((await r.json()).articles || []).filter(a => !/media|recap|preview/i.test(a.type || '') && /^https?:/.test(a.links?.web?.href || '') && a.headline && !seen.has(a.headline) && seen.add(a.headline))
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published)).slice(0, 15)
    .map(a => ({ t: a.headline, d: a.description || '', at: a.published, url: a.links.web.href.replace(/^http:/, 'https:'), img: (a.images || []).find(i => fdImg(i.url, 1, 1))?.url || '', plus: !!a.premium }));
  FEED.by[k] = { at: Date.now(), list }; return list;
}
async function drawFeed() {
  const box = $('#newsPanel'), body = $('#newsBody'); if (!box || !body) return;
  const fav = favId && S.teams[favId], team = FEED.team && fav ? favId : '';
  const seg = $('#newsSeg'); seg.hidden = !fav;
  if (fav) { const h = `<span class="knob"></span><button data-fdteam="" aria-pressed="${!team}">All</button><button data-fdteam="1" aria-pressed="${!!team}">${esc(fav.short || fav.abbr)}</button>`; if (seg._html !== h) { seg.innerHTML = h; seg._html = h; } placeKnob(seg); }
  let list; try { list = await fdLoad(team); } catch (e) { list = FEED.by[team || 'all']?.list; }
  if (team !== (FEED.team && favId && S.teams[favId] ? favId : '')) return; // switched while it loaded
  const rows = (list || []).slice(0, 15);
  const html = !list ? '<p class="out-none">The news is unavailable right now.</p>' : !rows.length ? '<p class="out-none">Nothing new right now.</p>'
    : rows.map((a, i) => { const lead = i === 0 && a.img, src = lead ? fdImg(a.img, 640, 340) : fdImg(a.img, 144, 104); return `<a class="fd${lead ? ' lead' : ''}${i >= 5 && !FEED.more ? ' fd-x' : ''}" href="${esc(a.url)}" target="_blank" rel="noopener">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}<span><b>${esc(a.t)}</b><small>${esc(fdAgo(a.at))}${a.plus ? ' · ESPN+' : ''}</small></span></a>`; }).join('')
      + (list.length > 5 ? `<button class="link-btn fd-more" data-fdmore>${FEED.more ? 'Show less' : 'More news'}</button>` : '');
  if (body._html !== html) { body.innerHTML = html; body._html = html; }
}
$('#newsPanel')?.addEventListener('click', e => {
  const t = e.target.closest('[data-fdteam]'); if (t) { FEED.team = !!t.dataset.fdteam; drawFeed(); return; }
  if (e.target.closest('[data-fdmore]')) { FEED.more = !FEED.more; drawFeed(); }
});
