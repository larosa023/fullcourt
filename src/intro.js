/* Two short full-screen moments, both drawn with the logo (which is a court):
   - the splash: the Windows app, the first time it's on screen each day
   - a league switch: the page closes to a point (FCX.shut, before the reload) and the new league opens out of the logo
   This is inlined at the top of <body>, so it's there from the first paint, before any of the site's code. The page loads
   underneath the whole time. Never with reduced motion, and a timer takes it away if anything goes wrong. */
(() => {
  const root = document.documentElement, W = window;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('a11y-motion');
  const cl = x => Math.max(0, Math.min(1, x)), P = (t, a, b) => cl((t - a) / (b - a)), out = x => 1 - Math.pow(1 - x, 3), io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
  const dash = (e, x) => { e.style.strokeDasharray = `${x} 2`; e.style.opacity = x > 0 ? 1 : 0; };
  const colours = () => { const s = getComputedStyle(root); return [s.getPropertyValue('--accent').trim(), s.getPropertyValue('--accent-ink').trim()]; };
  // the college bracket: four games a side, narrowing to the logo (x from the middle, y from the logo's middle). On a
  // narrow screen it's squeezed sideways to fit.
  const bracket = f => { const o = []; for (const s of [-f, f]) {
    for (const y of [-210, -70, 70, 210]) o.push([0, `M${s * 560} ${y - 38}H${s * 440}V${y + 38}H${s * 560}`]);
    for (const y of [-140, 140]) o.push([1, `M${s * 440} ${y - 70}H${s * 320}V${y + 70}H${s * 440}`]);
    o.push([2, `M${s * 320} -140H${s * 200}V140H${s * 320}`], [3, `M${s * 200} 0H${s * 60}`]);
  } return o; };
  const RD = [0, 0, 0, 0, 1, 1, 2, 3];
  const NAME = { nba: 'NBA', wnba: 'WNBA', ncaam: 'Men’s College', ncaaw: '' };

  function stage(kind, from) {
    const el = document.createElement('div'); el.className = 'fcx'; el.setAttribute('aria-hidden', 'true');
    const word = kind === 'splash' ? 'Fullcourt' : NAME[kind] || '';
    el.innerHTML = `<div class="fcx-in">${kind === 'ncaam' ? `<svg class="fcx-b" fill="none">${bracket(Math.min(1, innerWidth / Math.max(.62, Math.min(1, innerWidth / 1100)) / 1180)).map(([, d]) => `<path pathLength="1" d="${d}"/>`).join('')}</svg>` : ''}
      <svg class="fcx-t" viewBox="0 0 32 32" fill="none"><g class="g"><rect x="1.5" y="1.5" width="29" height="29" rx="8"/><g stroke-width="1.6"><path class="c" pathLength="1" d="M16 16V1.5"/><path class="c" pathLength="1" d="M16 16V30.5"/><path class="c" pathLength="1" d="M16 16H1.5"/><path class="c" pathLength="1" d="M16 16H30.5"/><circle pathLength="1" cx="16" cy="16" r="5.5" transform="rotate(-90 16 16)"/><path class="k" pathLength="1" d="M1.5 9.5a10 10 0 0 1 0 13"/><path class="k" pathLength="1" d="M30.5 9.5a10 10 0 0 0 0 13"/></g></g></svg>
      ${kind === 'ncaaw' ? '<svg class="fcx-p" viewBox="0 0 520 104"><path class="f"/><path class="s"/><text x="40" y="65">Women’s College</text></svg>' : `<div class="fcx-w">${[...word].map((c, i) => `<span${kind === 'splash' && i < 4 ? ' class="n"' : ''}>${c}</span>`).join('')}</div>`}</div><i class="fcx-r"></i>`;
    document.body.append(el);
    const q = s => el.querySelector(s), qq = s => [...el.querySelectorAll(s)];
    const w = el.clientWidth, h = el.clientHeight, x = w / 2, y = h * .44, u = Math.max(.62, Math.min(1, w / 1100)), far = Math.hypot(x, Math.max(y, h - y)) + 4;
    el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--u', u);
    const ring = q('.fcx-r');
    // k: 0 = covered, 1 = gone. The page shows through a growing circle.
    const hole = (k, min) => {
      const z = Math.pow(k, 2.3), R = k <= 0 ? 0 : min + z * (far - min), b = k > 0 && k < 1 ? 4 + z * 13 : 0;
      el.style.clipPath = R ? `path(evenodd, "M0 0H${w}V${h}H0ZM${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z")` : '';
      ring.style.cssText = `width:${2 * (R + b)}px;height:${2 * (R + b)}px;border-width:${b}px`;
    };
    return { el, q, qq, hole, u, now: colours(), from: from || colours() };
  }

  const splashAt = (s, t) => {
    const a = P(t, 0, 260), g = s.q('.g'), o = P(t, 880, 1330);
    g.style.cssText = `opacity:${cl(a * 3)};transform:scale(${.6 + .4 * back(a)})`;
    s.qq('.c').forEach(e => dash(e, out(P(t, 130, 430)))); dash(s.q('circle'), io(P(t, 220, 600))); s.qq('.k').forEach(e => dash(e, out(P(t, 360, 640))));
    s.qq('.fcx-w span').forEach((e, i) => { e.style.transform = `translateY(${(1 - out(P(t, 340 + i * 24, 620 + i * 24))) * 110}%)`; });
    s.q('.fcx-t').style.transform = `scale(${1 + Math.pow(o, 2.3) * 3})`; const w = s.q('.fcx-w'); w.style.opacity = 1 - cl(o * 3);
    s.hole(o, 27 * s.u);
  };
  const leagueAt = T => (s, ms) => {
    const t = ms < 420 ? 300 + ms * 600 / 420 : 900 + (ms - 420) * 400 / 260, op = P(t, 900, 1300), z = Math.pow(op, 2.3), pop = back(P(ms, 0, 130));
    const m = T === 'nba' ? P(t, 360, 480) : T === 'wnba' ? P(t, 430, 640) : T === 'ncaam' ? P(t, 640, 740) : P(t, 380, 520), mix = i => `color-mix(in srgb, ${s.now[i]} ${m * 100}%, ${s.from[i]})`;
    let rx = 8, rot = 0, y = 0, sx = 1, sy = 1, co = 1, dr = 1, cd = 1, kd = 1;
    if (T === 'wnba') { const k = P(t, 300, 420) - P(t, 740, 850), h = v => 4 * v * (1 - v), sq = Math.max(0, 1 - Math.abs(t - 600) / 45); rx = 8 + 6.5 * k; co = 1 - k; rot = 360 * io(P(t, 320, 840)); y = -(h(P(t, 340, 600)) * 62 + h(P(t, 600, 830)) * 30) * s.u; sx = 1 + .13 * sq; sy = 1 - .15 * sq; }
    if (T === 'nba') { dr = out(P(t, 400, 640)); cd = io(P(t, 480, 780)); kd = out(P(t, 600, 800)); }
    if (T === 'ncaam') sx = sy = 1 + .14 * Math.max(0, 1 - Math.abs(t - 700) / 90);
    if (T === 'ncaaw') { rot = -180 * io(P(t, 360, 640)); sx = sy = 1 - .1 * Math.sin(Math.PI * P(t, 360, 640)); }
    const r = s.q('rect'); r.setAttribute('rx', rx); r.style.fill = mix(0); s.q('.g > g').style.stroke = mix(1);
    s.q('.g').style.transform = `rotate(${rot}deg)`; s.qq('.c').forEach(e => dash(e, dr)); dash(s.q('circle'), cd); if (cd > 0) s.q('circle').style.opacity = co; s.qq('.k').forEach(e => dash(e, kd));
    const f = pop * (1 + z * 3); s.q('.fcx-t').style.transform = `translateY(${y}px) scale(${sx * f}, ${sy * f})`;
    const w = s.q('.fcx-w'); if (w) { w.style.opacity = 1 - cl(op * 3); w.classList.toggle('low', T === 'ncaam'); s.qq('.fcx-w span').forEach((e, i) => { e.style.transform = `translateY(${(1 - out(P(t, 470 + i * 16, 720 + i * 16))) * 110}%)`; }); }
    const b = s.q('.fcx-b'); if (b) { b.style.opacity = 1 - cl(op * 2.5); s.qq('.fcx-b path').forEach((e, i) => { const n = RD[i % 8], k = io(P(t, 300 + n * 95, 470 + n * 95)); dash(e, k); if (k > 0) e.style.opacity = .35 + .2 * n; }); }
    const p = s.q('.fcx-p'); if (p) {
      const v = out(P(t, 430, 800)), L = 520 * v, wv = X => Math.sin(X / 70 - t / 85) * 7 * (1 - .55 * P(t, 600, 950)) * (X / 520); let a = '', d = '';
      for (let X = 0; X <= L; X += 10) { a += `L${X} ${4 + 48 * X / 520 + wv(X)}`; d = `L${X} ${100 - 48 * X / 520 + wv(X)}` + d; }
      s.q('.fcx-p .f').setAttribute('d', v ? `M0 4${a}${d}Z` : ''); s.q('.fcx-p .s').setAttribute('d', v > .05 ? 'M0 0H20V104H0Z' : ''); s.q('.fcx-p text').style.opacity = P(t, 600, 720); p.style.opacity = 1 - cl(op * 3);
    }
    s.hole(op, 27 * s.u);
  };

  // plays `at` from 0 to `len`. If the page is busy starting up, the clock waits for it instead of skipping ahead.
  function play(s, at, len, done) {
    let t = 0, last = 0, over = false;
    const end = () => { if (over) return; over = true; clearTimeout(safe); if (done) done(); else s.el.remove(); };
    const safe = setTimeout(end, len + 2000);
    at(s, 0);
    requestAnimationFrame(function f(n) { if (over) return; if (last) t += Math.min(n - last, 40); last = n; if (t >= len) { at(s, len); end(); return; } try { at(s, t); } catch (e) { end(); return; } requestAnimationFrame(f); });
  }
  let busy = false;
  const run = (kind, from, at, len) => { if (busy) return; busy = true; const s = stage(kind, from); play(s, at, len, () => { s.el.remove(); busy = false; }); };

  W.FCX = {
    still,
    // before the reload: the page closes to a point. Returns what the next page needs to carry on
    shut(done) { const c = colours(), s = stage('', c); s.q('.fcx-in').remove(); s.now = c; s.el.style.setProperty('--accent', c[0]); play(s, (x, t) => x.hole(1 - out(P(t, 0, 200)), 0), 200, done); return JSON.stringify(c); },
  };
  try {
    const sw = W.__swap; delete W.__swap;
    if (sw && !still()) run(root.dataset.league || 'nba', JSON.parse(sw), leagueAt(root.dataset.league || 'nba'), 680);
  } catch (e) {}
  // the splash: once a day, the first time the Windows app is on screen (it may have started hidden, or sat in the tray)
  if (W.__TAURI__ && !/\/mini\.html$/.test(location.pathname)) {
    const splash = () => {
      if (document.hidden || busy || still()) return;
      const d = new Date().toLocaleDateString('en-CA');
      try { if (localStorage.getItem('fc-splash') === d) return; localStorage.setItem('fc-splash', d); } catch (e) { return; }
      run('splash', null, splashAt, 1330);
    };
    splash(); document.addEventListener('visibilitychange', splash);
  }
})();
