/* Vesperhill — fictional estate concept by Local Edge. No data leaves the page. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu ---------- */
  const menuBtn = $('.menu-btn');
  const nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); menuBtn.focus(); } });
    window.addEventListener('resize', () => { if (window.innerWidth >= 900) setOpen(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- Home finder ---------- */
  const HOMES = [
    { id: 'stone', name: 'The Stone House', cap: 8, chef: true },
    { id: 'fig', name: 'The Fig House', cap: 6, chef: false },
    { id: 'long', name: 'The Long House', cap: 12, chef: true }
  ];
  const TOTAL = HOMES.reduce((a, h) => a + h.cap, 0);
  const FIT = { family: { stone: 2, fig: 1, long: 1 }, fishing: { long: 3, stone: 1, fig: 0 }, getaway: { fig: 2, stone: 1, long: 1 } };
  const WHY = {
    family: { stone: 'Four bedrooms around one big veranda, so everyone eats together.', fig: 'A quieter corner of the hill with its own plunge pool.', long: 'A bunk room for children and a lawn to run on.' },
    fishing: { long: 'Rod room, fish freezer and the mooring directly below.', stone: 'A five-minute walk down to the jetty.', fig: 'A quiet base right on the jetty path.' },
    getaway: { fig: 'A plunge pool and the best seat for the last light.', stone: 'A long veranda made for long dinners.', long: 'Room for everyone, with a fire pit on the lawn.' }
  };
  const SUBSETS = [];
  for (let m = 1; m < 1 << HOMES.length; m++) SUBSETS.push(HOMES.filter((_, i) => m & (1 << i)));

  // Lower score is better: fewer houses, fewer empty beds, a better fit for the trip and the catering.
  function rankHomes(n, purpose, catering) {
    const wasteWeight = n >= 5 ? 1 : 2;
    return SUBSETS.map(set => {
      const cap = set.reduce((a, h) => a + h.cap, 0);
      if (cap < n) return null;
      const fit = set.reduce((a, h) => a + FIT[purpose][h.id], 0);
      const cateringPenalty = catering === 'chef' && !set.some(h => h.chef) ? 6 : 0;
      return { set, cap, score: set.length * 10 + (cap - n) * wasteWeight + cateringPenalty - fit * 3 };
    }).filter(Boolean).sort((a, b) => a.score - b.score || a.cap - b.cap || a.set.length - b.set.length);
  }
  function share(n, set) {
    const cap = set.reduce((a, h) => a + h.cap, 0);
    const out = set.map(h => ({ id: h.id, n: Math.min(h.cap, Math.floor(n * h.cap / cap)) }));
    let left = n - out.reduce((a, o) => a + o.n, 0);
    for (let i = 0; left > 0 && i < 50; i++) { const o = out[i % out.length]; const h = set[i % set.length]; if (o.n < h.cap) { o.n++; left--; } }
    return Object.fromEntries(out.map(o => [o.id, o.n]));
  }
  const setName = set => set.length === HOMES.length ? 'The whole hill' : set.map(h => h.name).join(' + ');
  const formHome = set => set.length === HOMES.length ? 'The whole hill (exclusive use)' : set.length === 2 ? 'Two houses' : set[0].name;

  const finder = $('#finder-form');
  const guestsInput = $('#f-guests');
  let lastPick = null;
  function renderFinder() {
    const raw = parseInt(guestsInput.value, 10);
    if (!Number.isFinite(raw)) return;
    const n = Math.min(TOTAL, Math.max(1, raw));
    const purpose = finder.purpose.value;
    const catering = finder.catering.value;
    const ranked = rankHomes(n, purpose, catering);
    const best = ranked[0];
    const alt = ranked.find(r => r !== best && r.set.length <= best.set.length + 1);
    lastPick = { n, purpose, catering, set: best.set };

    $('#out-title').textContent = setName(best.set);
    const spare = best.cap - n;
    $('#out-meta').textContent = (best.set.length === HOMES.length ? 'Exclusive use · ' : '') + `${best.cap} beds for ${n} ${n === 1 ? 'guest' : 'guests'}` + (spare ? ` · ${spare} spare` : '');

    const why = best.set.length === HOMES.length
      ? ['All three houses, the sunset deck and the jetty, for your group alone.']
      : best.set.map(h => WHY[purpose][h.id]);
    const chefHome = best.set.find(h => h.chef);
    if (catering === 'chef') {
      why.push(chefHome ? `Chef-catered meals cooked in the ${chefHome.name.replace('The ', '')} kitchen.` : 'The Fig House is self-catering; chef suppers are served on the main deck.');
      if (chefHome && best.set.some(h => !h.chef)) why.push('Fig House guests join suppers on the main deck.');
    } else if (catering === 'self') why.push('Every house has its own full kitchen.');
    else why.push('You can add a chef later, once your dates are confirmed.');
    $('#out-why').replaceChildren(...why.map(t => Object.assign(document.createElement('li'), { textContent: t })));

    const split = share(n, best.set);
    const bars = HOMES.map(h => {
      const on = h.id in split;
      const row = document.createElement('div');
      row.className = 'bar' + (on ? '' : ' off');
      row.innerHTML = `<span class="bar-name"></span><span class="bar-num"></span><span class="bar-track"><span class="bar-fill"></span></span>`;
      row.querySelector('.bar-name').textContent = h.name;
      row.querySelector('.bar-num').textContent = on ? `${split[h.id]} of ${h.cap} beds` : 'Not needed';
      requestAnimationFrame(() => { row.querySelector('.bar-fill').style.width = on ? `${(split[h.id] / h.cap) * 100}%` : '0%'; });
      return row;
    });
    $('#out-bars').replaceChildren(...bars);
    $('#out-alt').textContent = alt ? `Also works: ${setName(alt.set)} (${alt.cap} beds).` : '';
  }
  if (finder && guestsInput) {
    finder.addEventListener('change', renderFinder);
    guestsInput.addEventListener('input', renderFinder);
    guestsInput.addEventListener('blur', () => {
      const v = parseInt(guestsInput.value, 10);
      guestsInput.value = Number.isFinite(v) ? Math.min(TOTAL, Math.max(1, v)) : 6;
      renderFinder();
    });
    $$('[data-step]', finder).forEach(b => b.addEventListener('click', () => {
      const v = (parseInt(guestsInput.value, 10) || 0) + Number(b.dataset.step);
      guestsInput.value = Math.min(TOTAL, Math.max(1, v));
      renderFinder();
    }));
    finder.addEventListener('submit', e => e.preventDefault());
    $('#out-use').addEventListener('click', () => {
      if (!lastPick) return;
      $('#e-home').value = formHome(lastPick.set);
      $('#e-guests').value = lastPick.n;
      $('#e-purpose').value = lastPick.purpose;
      $('#e-catering').value = lastPick.catering;
      showForm();
      $('#enquire').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setTimeout(() => $('#e-date').focus({ preventScroll: true }), 450);
    });
    renderFinder();
  }

  /* ---------- Golden hour (NOAA solar equations; verified against an independent method) ---------- */
  const LAT = -16.52, LON = 28.80, TZ = 120; // the hill's position; Harare time is UTC+2 all year
  const rad = Math.PI / 180;
  const jd = ms => ms / 86400000 + 2440587.5;
  function sunParams(j) {
    const T = (j - 2451545) / 36525;
    const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * rad);
    const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * rad);
    const decl = Math.asin(Math.sin(eps * rad) * Math.sin(lambda * rad)) / rad;
    const y = Math.tan(eps * rad / 2) ** 2;
    const eot = 4 * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad)) / rad;
    return { decl, eot };
  }
  // UTC time (ms) on the given local date when the setting sun reaches altitude h (degrees).
  function settingTime(y, m, d, h) {
    let t = Date.UTC(y, m - 1, d, 12) - TZ * 60000;
    for (let i = 0; i < 3; i++) {
      const { decl, eot } = sunParams(jd(t));
      const cosH = (Math.sin(h * rad) - Math.sin(LAT * rad) * Math.sin(decl * rad)) / (Math.cos(LAT * rad) * Math.cos(decl * rad));
      if (cosH < -1 || cosH > 1) return null;
      t = Date.UTC(y, m - 1, d) + (720 - 4 * LON - eot + 4 * Math.acos(cosH) / rad) * 60000;
    }
    return t;
  }
  function altitude(ms) {
    const { decl, eot } = sunParams(jd(ms));
    const utcMin = ((ms / 60000) % 1440 + 1440) % 1440;
    const ha = ((utcMin + eot + 4 * LON) % 1440) / 4 - 180;
    return Math.asin(Math.sin(LAT * rad) * Math.sin(decl * rad) + Math.cos(LAT * rad) * Math.cos(decl * rad) * Math.cos(ha * rad)) / rad;
  }
  const local = ms => { const d = new Date(ms + TZ * 60000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
  const hhmm = ms => { const d = new Date(ms + TZ * 60000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const iso = p => `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const longDate = p => new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const span = mins => { const h = Math.floor(mins / 60), m = mins % 60; return h ? `${h} h ${m} min` : `${m} min`; };
  const events = p => ({ start: settingTime(p.y, p.m, p.d, 6), sunset: settingTime(p.y, p.m, p.d, -0.833), dusk: settingTime(p.y, p.m, p.d, -6) });

  const chart = $('#gh-chart');
  const X0 = 40, X1 = 620, M0 = 900, M1 = 1200; // 15:00 to 20:00 local
  const xOf = min => X0 + (min - M0) * (X1 - X0) / (M1 - M0);
  const yOf = alt => 190 - alt * 3.4; // 50° at the top, about -9° at the bottom
  const msOf = (p, min) => Date.UTC(p.y, p.m - 1, p.d) + (min - TZ) * 60000;
  if (chart) {
    const grid = $('#gh-grid');
    let g = '';
    for (let h = 15; h <= 20; h++) { const x = xOf(h * 60); g += `<line x1="${x}" y1="20" x2="${x}" y2="220"/><text x="${x}" y="244" text-anchor="middle">${h}:00</text>`; }
    [[50, '50°'], [25, '25°'], [0, '0°']].forEach(([a, t]) => { g += `<text x="30" y="${yOf(a) + 4}" text-anchor="end">${t}</text>`; });
    grid.innerHTML = g;
  }
  let shown = null;
  function renderGolden(p) {
    shown = p;
    const ev = events(p);
    $$('[data-gh]').forEach(el => { el.textContent = hhmm(ev[el.dataset.gh]); });
    const label = $('#gh-date-label'); if (label) label.textContent = longDate(p);
    if (chart) {
      let d = '';
      for (let min = M0; min <= M1; min += 5) d += `${min === M0 ? 'M' : 'L'}${xOf(min).toFixed(1)} ${yOf(altitude(msOf(p, min))).toFixed(1)}`;
      $('#gh-curve').setAttribute('d', d);
      // Shade the area between the curve and the horizon while the sun is up.
      let a = '';
      for (let min = M0; min <= M1; min += 5) { const alt = Math.max(0, altitude(msOf(p, min))); a += `${min === M0 ? 'M' : 'L'}${xOf(min).toFixed(1)} ${yOf(alt).toFixed(1)}`; }
      $('#gh-area').setAttribute('d', `${a}L${X1} ${yOf(0)}L${X0} ${yOf(0)}Z`);
      const xs = k => xOf(local(ev[k]).min);
      const gold = $('#band-gold'), blue = $('#band-blue');
      gold.setAttribute('x', xs('start')); gold.setAttribute('width', Math.max(0, xs('sunset') - xs('start')));
      blue.setAttribute('x', xs('sunset')); blue.setAttribute('width', Math.max(0, xs('dusk') - xs('sunset')));
      $('#lbl-gold').setAttribute('x', (xs('start') + xs('sunset')) / 2);
      $('#lbl-blue').setAttribute('x', (xs('sunset') + xs('dusk')) / 2);
    }
    tick();
  }
  function tick() {
    if (!shown) return;
    const now = Date.now();
    const today = local(now);
    const isToday = iso(today) === iso(shown);
    const ev = events(today);
    // Hero chip always describes today (or tomorrow once today's light has gone).
    const chip = $('[data-chip]');
    if (chip) {
      if (now < ev.dusk) chip.innerHTML = `Golden hour today from <b>${hhmm(ev.start)}</b>`;
      else { const t = local(now + 86400000); chip.innerHTML = `Golden hour tomorrow from <b>${hhmm(events(t).start)}</b>`; }
    }
    const status = $('#gh-status');
    const nowMark = $('#gh-now');
    if (!isToday) {
      const e2 = events(shown);
      status.textContent = `On ${longDate(shown)}: golden hour from ${hhmm(e2.start)}, sunset at ${hhmm(e2.sunset)}.`;
      if (nowMark) nowMark.setAttribute('opacity', '0');
      return;
    }
    const mins = t => Math.max(1, Math.round((t - now) / 60000));
    if (now < ev.start) status.textContent = `Golden hour begins in ${span(mins(ev.start))}.`;
    else if (now < ev.sunset) status.textContent = `Golden hour now: ${span(mins(ev.sunset))} until sunset.`;
    else if (now < ev.dusk) status.textContent = `The sun has set. Blue hour until ${hhmm(ev.dusk)}.`;
    else status.textContent = `Tonight's light has gone. Tomorrow's golden hour begins at ${hhmm(events(local(now + 86400000)).start)}.`;
    if (nowMark) {
      if (today.min >= M0 && today.min <= M1) {
        const x = xOf(today.min), y = yOf(altitude(now));
        nowMark.querySelector('line').setAttribute('x1', x); nowMark.querySelector('line').setAttribute('x2', x);
        nowMark.querySelector('circle').setAttribute('cx', x); nowMark.querySelector('circle').setAttribute('cy', y);
        nowMark.setAttribute('opacity', '1');
      } else nowMark.setAttribute('opacity', '0');
    }
  }
  const dateInput = $('#gh-date');
  const todayP = local(Date.now());
  if (dateInput) {
    dateInput.value = iso(todayP);
    dateInput.addEventListener('change', () => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.value);
      if (m) renderGolden({ y: +m[1], m: +m[2], d: +m[3] });
    });
  }
  renderGolden(todayP);
  setInterval(tick, 30000);

  /* ---------- Request form (demonstration: never sends) ---------- */
  const form = $('#enquiry');
  const panel = $('#demo-panel');
  const summary = $('#err-summary');
  const dateField = $('#e-date');
  if (dateField) dateField.min = iso(todayP);
  const F = n => form.elements.namedItem(n);
  function showForm() { if (form && panel) { form.hidden = false; panel.hidden = true; } }
  function setError(input, msg) {
    const err = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) { err.textContent = msg || ''; err.hidden = !msg; }
  }
  function validate() {
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push([input, msg]); };
    const d = F('date').value;
    check(F('date'), !d ? 'Choose an arrival date.' : d < iso(local(Date.now())) ? 'Choose a date from today onwards.' : '');
    const nights = Number(F('nights').value);
    check(F('nights'), Number.isInteger(nights) && nights >= 2 && nights <= 21 ? '' : 'Stays are 2 to 21 nights.');
    const guests = Number(F('guests').value);
    check(F('guests'), Number.isInteger(guests) && guests >= 1 && guests <= TOTAL ? '' : `Enter between 1 and ${TOTAL} guests.`);
    check(F('name'), F('name').value.trim().length >= 2 ? '' : 'Tell us your name.');
    const c = F('contact').value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || c.replace(/\D/g, '').length >= 7;
    check(F('contact'), ok ? '' : 'Enter an email address, or a phone number with its country code.');
    return errors;
  }
  if (form && panel) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const errors = validate();
      if (errors.length) {
        summary.hidden = false;
        summary.innerHTML = `<p>Please check ${errors.length === 1 ? 'one thing' : errors.length + ' things'}:</p>`;
        const ul = document.createElement('ul');
        errors.forEach(([input, msg]) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = '#' + input.id; a.textContent = msg; a.addEventListener('click', ev => { ev.preventDefault(); input.focus(); }); li.append(a); ul.append(li); });
        summary.append(ul);
        summary.focus();
        return;
      }
      summary.hidden = true;
      const [y, m, d] = F('date').value.split('-').map(Number);
      const arrival = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      const opt = sel => sel.options[sel.selectedIndex].text;
      const lines = [
        'Hello Vesperhill,', '',
        `I'd like to ask about ${F('home').value || 'a house (not sure which yet)'}.`,
        `Arrival: ${arrival}, ${F('nights').value} nights`,
        `Guests: ${F('guests').value} (${opt(F('purpose')).toLowerCase()})`,
        `Catering: ${opt(F('catering')).toLowerCase()}`
      ];
      if (F('message').value.trim()) lines.push('', F('message').value.trim());
      lines.push('', `Name: ${F('name').value.trim()}`, `Reply to: ${F('contact').value.trim()}`);
      $('#demo-msg').textContent = lines.join('\n');
      form.hidden = true;
      panel.hidden = false;
      panel.focus();
    });
    form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, ''); });
    $('#demo-edit').addEventListener('click', () => { showForm(); F('home').focus(); });
  }
})();
