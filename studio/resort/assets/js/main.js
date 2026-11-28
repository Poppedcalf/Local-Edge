/* Calcara — fictional lake village concept by Local Edge. No data leaves the page. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = v => 'US$' + Math.round(v).toLocaleString('en-US');
  const SVGNS = 'http://www.w3.org/2000/svg';

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu & reveal ---------- */
  const menuBtn = $('.menu-btn'), nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); menuBtn.focus(); } });
    window.addEventListener('resize', () => { if (innerWidth >= 900) setOpen(false); });
  }
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- Venues (fictional) ---------- */
  const LAYOUTS = { theatre: 'Theatre', classroom: 'Classroom', boardroom: 'Boardroom', ushape: 'U-shape', banquet: 'Banquet' };
  const VENUES = [
    { id: 'tower', name: 'The Tower Boardroom', size: '40 m² · top of the bell tower', w: 196, h: 136, hire: 120, cap: { theatre: 0, classroom: 0, boardroom: 14, ushape: 12, banquet: 0 } },
    { id: 'courtyard', name: 'The Courtyard Room', size: '80 m² · opens onto the fountain', w: 250, h: 170, hire: 200, cap: { theatre: 40, classroom: 24, boardroom: 18, ushape: 20, banquet: 32 } },
    { id: 'arcade', name: 'The Arcade Room', size: '160 m² · under the old arches', w: 304, h: 200, hire: 350, cap: { theatre: 80, classroom: 48, boardroom: 26, ushape: 30, banquet: 64 } },
    { id: 'lime', name: 'The Lime Hall', size: '300 m² · with its own foyer', w: 364, h: 236, hire: 600, cap: { theatre: 180, classroom: 100, boardroom: 0, ushape: 48, banquet: 150 } }
  ];
  const capBody = $('#cap-body');
  if (capBody) capBody.innerHTML = [...VENUES].reverse().map(v => `<tr><th scope="row">${v.name}<small>${v.size}</small></th>${Object.keys(LAYOUTS).map(l => `<td>${v.cap[l] || '<span aria-label="Not suitable">–</span>'}</td>`).join('')}</tr>`).join('');

  function suggestVenue(n, layout) {
    const usable = VENUES.filter(v => v.cap[layout] > 0).sort((a, b) => a.cap[layout] - b.cap[layout]);
    const fit = usable.find(v => v.cap[layout] >= n);
    return fit ? { venue: fit, fits: true } : { venue: usable[usable.length - 1], fits: false };
  }

  /* ---------- Seating plans (drawn live) ---------- */
  const el = (name, attrs) => { const e = document.createElementNS(SVGNS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  function seatsFor(kind, n, A) {
    const seats = [], tables = [], rounds = [];
    let note = '', shown = n;
    if (kind === 'theatre') {
      let s = 20, cols = 0;
      for (; s >= 5; s -= 0.25) { cols = Math.floor((A.w - s) / s); if (cols > 1 && cols * Math.floor(A.h / s) >= n) break; }
      const rowsFit = Math.floor(A.h / s); shown = Math.min(n, cols * rowsFit);
      cols = Math.min(cols, Math.max(2, Math.ceil(shown / Math.max(1, Math.ceil(shown / cols)))));
      const rowsUsed = Math.ceil(shown / cols), yOff = (A.h - rowsUsed * s) * 0.3;
      const half = Math.ceil(cols / 2), totalW = cols * s + s, x0 = A.x + (A.w - totalW) / 2 + s / 2;
      for (let i = 0; i < shown; i++) { const r = Math.floor(i / cols), c = i % cols; seats.push([x0 + c * s + (c >= half ? s : 0), A.y + yOff + r * s + s / 2, s]); }
      note = `Theatre: ${Math.ceil(shown / cols)} rows of chairs facing the screen, with a centre aisle.`;
    } else if (kind === 'classroom') {
      let s = 18, per = 0, rowH = 0, tw = 0, gap = 0;
      const tablesNeeded = Math.ceil(n / 3);
      for (; s >= 5; s -= 0.25) { tw = 3 * s; gap = s * 0.7; rowH = s * 2; per = Math.floor((A.w - s) / (tw + gap)); if (per > 0 && per * Math.floor(A.h / rowH) >= tablesNeeded) break; }
      const rowsFit = Math.floor(A.h / rowH), maxTables = per * rowsFit, t = Math.min(tablesNeeded, maxTables);
      shown = Math.min(n, maxTables * 3);
      const half = Math.ceil(per / 2), totalW = per * (tw + gap) - gap + s, x0 = A.x + (A.w - totalW) / 2;
      const yOff = (A.h - Math.ceil(t / per) * rowH) * 0.3;
      let left = shown;
      for (let i = 0; i < t; i++) {
        const r = Math.floor(i / per), c = i % per, x = x0 + c * (tw + gap) + (c >= half ? s : 0), y = A.y + yOff + r * rowH;
        tables.push([x, y, tw, s * 0.5]);
        for (let k = 0; k < 3 && left > 0; k++, left--) seats.push([x + s / 2 + k * s, y + s * 1.15, s]);
      }
      note = `Classroom: ${t} tables of three, facing the screen, with a centre aisle.`;
    } else if (kind === 'boardroom') {
      const ends = n >= 6 ? 2 : 0, perSide = Math.ceil((n - ends) / 2);
      const s = Math.max(6, Math.min(18, (A.w - 50) / perSide)), L = perSide * s, H = Math.max(18, s * 1.4);
      const x0 = A.x + (A.w - L) / 2, y0 = A.y + (A.h - H) / 2;
      tables.push([x0, y0, L, H]);
      let left = n;
      if (ends) { seats.push([x0 - s * 0.7, y0 + H / 2, s], [x0 + L + s * 0.7, y0 + H / 2, s]); left -= 2; }
      for (let i = 0; i < perSide && left > 0; i++, left--) seats.push([x0 + s / 2 + i * s, y0 - s * 0.55, s]);
      for (let i = 0; i < perSide && left > 0; i++, left--) seats.push([x0 + s / 2 + i * s, y0 + H + s * 0.55, s]);
      note = `Boardroom: one table for ${n}, with chairs on both sides${ends ? ' and at each end' : ''}.`;
    } else if (kind === 'ushape') {
      const bottom = Math.max(2, Math.round(n * 0.4)), side = Math.floor((n - bottom) / 2), extra = n - bottom - side * 2;
      const nb = bottom + extra;
      const s = Math.max(5, Math.min(16, (A.w - 60) / nb, (A.h - 34) / Math.max(1, side)));
      const W = nb * s, Hs = side * s, x0 = A.x + (A.w - W) / 2, yTop = A.y + 10, yBottom = yTop + Hs + s * 0.4, th = s * 0.55;
      tables.push([x0 - th, yTop, th, Hs + th], [x0 - th, yBottom, W + th * 2, th], [x0 + W, yTop, th, Hs + th]);
      for (let i = 0; i < side; i++) { seats.push([x0 - th - s * 0.55, yTop + s / 2 + i * s, s]); seats.push([x0 + W + th + s * 0.55, yTop + s / 2 + i * s, s]); }
      for (let i = 0; i < nb; i++) seats.push([x0 + s / 2 + i * s, yBottom + th + s * 0.55, s]);
      note = `U-shape: ${n} places around three sides, open towards the screen.`;
    } else {
      const t = Math.ceil(n / 10), cols = Math.max(1, Math.ceil(Math.sqrt(t * A.w / A.h))), rows = Math.ceil(t / cols);
      const cell = Math.min(A.w / cols, A.h / rows), r = cell * 0.2, ring = r + cell * 0.11;
      const x0 = A.x + (A.w - cols * cell) / 2 + cell / 2, y0 = A.y + (A.h - rows * cell) / 2 + cell / 2;
      let left = n;
      for (let i = 0; i < t; i++) {
        const cx = x0 + (i % cols) * cell, cy = y0 + Math.floor(i / cols) * cell, k = Math.min(10, left);
        rounds.push([cx, cy, r]);
        for (let j = 0; j < k; j++, left--) { const a = (j / 10) * Math.PI * 2 - Math.PI / 2; seats.push([cx + Math.cos(a) * ring, cy + Math.sin(a) * ring, cell / 4]); }
      }
      note = `Banquet: ${t} round table${t > 1 ? 's' : ''} of ten${n % 10 ? `, the last one seating ${n % 10}` : ''}.`;
    }
    if (shown < n) note += ` The plan shows ${shown} of ${n} seats: this room is too small for your group in this layout.`;
    return { seats, tables, rounds, note };
  }
  function drawLayout(venue, kind, n, fits) {
    const g = $('#layout-g');
    g.replaceChildren();
    const x = (400 - venue.w) / 2, y = (280 - venue.h) / 2 - 4;
    g.append(el('rect', { class: 'room-shape', x, y, width: venue.w, height: venue.h, rx: 4 }));
    g.append(el('line', { class: 'door', x1: x + venue.w - 46, y1: y + venue.h, x2: x + venue.w - 22, y2: y + venue.h }));
    const sw = venue.w * 0.42;
    g.append(el('rect', { class: 'stage', x: x + (venue.w - sw) / 2, y: y + 6, width: sw, height: 12, rx: 2 }));
    const st = el('text', { class: 'stage-t', x: 200, y: y + 15 }); st.textContent = 'SCREEN'; g.append(st);
    const A = { x: x + 14, y: y + 30, w: venue.w - 28, h: venue.h - 42 };
    const drawN = fits ? n : Math.min(n, venue.cap[kind]);
    const plan = seatsFor(kind, drawN, A);
    if (drawN < n) plan.note = plan.note.replace(`for ${drawN}`, `for ${drawN}`) + ` The plan shows ${drawN} of ${n} seats: the largest room for this layout seats ${venue.cap[kind]}.`;
    plan.tables.forEach(([tx, ty, tw, th]) => g.append(el('rect', { class: 'tbl', x: tx, y: ty, width: tw, height: th, rx: 1.5 })));
    plan.rounds.forEach(([cx, cy, r]) => g.append(el('circle', { class: 'tbl', cx, cy, r })));
    plan.seats.forEach(([sx, sy, s]) => g.append(el('circle', { class: 'seat', cx: sx.toFixed(1), cy: sy.toFixed(1), r: Math.max(1.6, Math.min(3.6, s * 0.3)).toFixed(2) })));
    const dim = el('text', { class: 'dim', x, y: y + venue.h + 14 }); dim.textContent = `${venue.name.replace('The ', '').toUpperCase()} · ${venue.size.split(' · ')[0]} · PLAN, ILLUSTRATIVE`; g.append(dim);
    $('#layout-title').textContent = `Seating plan: ${n} delegates, ${LAYOUTS[kind].toLowerCase()} layout, in ${venue.name}`;
    return plan.note;
  }

  /* ---------- Planner state ---------- */
  const RATE = { full: 38, half: 26, breakout: 120, room: 95, cruise: 25, team: 18, gala: 30 }; // illustrative, US$
  const SESSION = { full: 'Full day', am: 'Morning', pm: 'Afternoon', arrival: 'Arrival & dinner only' };
  const form = $('#plan-form');
  if (!form) return;
  const state = { n: 36, layout: 'classroom', days: [{ type: 'full', breakout: false }, { type: 'full', breakout: false }] };
  let summaryText = '', lastLines = [];

  function renderDays() {
    const wrap = $('#days');
    wrap.innerHTML = state.days.map((d, i) => `
      <div class="day-row"><span class="dn" id="dn-${i}">Day ${i + 1}</span>
        <select data-day="${i}" aria-labelledby="dn-${i}">${Object.entries(SESSION).map(([k, v]) => `<option value="${k}"${d.type === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <label class="bo"><input type="checkbox" data-breakout="${i}"${d.breakout ? ' checked' : ''}> Breakout room</label></div>`).join('');
  }
  function update() {
    const { venue, fits } = suggestVenue(state.n, state.layout);
    $('#venue-name').textContent = venue.name;
    const fitEl = $('#venue-fit');
    fitEl.textContent = fits ? `${venue.cap[state.layout]} seats · fits ${state.n}` : `Seats ${venue.cap[state.layout]} · too small for ${state.n}`;
    fitEl.classList.toggle('bad', !fits);
    let note = drawLayout(venue, state.layout, state.n, fits);
    if (!fits) {
      const alt = Object.keys(LAYOUTS).filter(l => VENUES.some(v => v.cap[l] >= state.n)).map(l => LAYOUTS[l].toLowerCase());
      note += alt.length ? ` For ${state.n} delegates, try ${alt.join(' or ')}.` : '';
    }
    $('#layout-note').textContent = note;

    const add = name => form.elements.namedItem(name).checked;
    const sessionDays = state.days.filter(d => d.type !== 'arrival');
    const full = state.days.filter(d => d.type === 'full').length, half = state.days.filter(d => d.type === 'am' || d.type === 'pm').length;
    const lines = [];
    if (add('catering')) {
      if (full) lines.push([`Meeting package, full day (${state.n} × ${full})`, state.n * full * RATE.full]);
      if (half) lines.push([`Meeting package, half day (${state.n} × ${half})`, state.n * half * RATE.half]);
    } else if (full || half) lines.push([`Room hire, ${venue.name.replace('The ', '')} (${full} full, ${half} half)`, venue.hire * (full + half / 2)]);
    const bo = state.days.filter(d => d.breakout && d.type !== 'arrival').length;
    if (bo) lines.push([`Breakout room (${bo} day${bo > 1 ? 's' : ''})`, bo * RATE.breakout]);
    if (add('rooms')) { const rooms = Math.ceil(state.n / 2); lines.push([`Twin rooms with breakfast (${rooms} × ${state.days.length} night${state.days.length > 1 ? 's' : ''})`, rooms * state.days.length * RATE.room]); }
    if (add('cruise')) lines.push([`Sunset cruise (${state.n} guests)`, state.n * RATE.cruise]);
    if (add('team')) lines.push([`Team activity (${state.n} guests)`, state.n * RATE.team]);
    if (add('gala')) lines.push([`Closing dinner on the terrace (${state.n} guests)`, state.n * RATE.gala]);
    lastLines = lines;
    const total = lines.reduce((a, l) => a + l[1], 0);
    $('#prop-lines').innerHTML = lines.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${money(v)}</td></tr>`).join('') || '<tr><th scope="row">Choose sessions or add-ons</th><td>–</td></tr>';
    $('#prop-total').textContent = money(total);
    $('#prop-days').innerHTML = state.days.map((d, i) => `<li><b>Day ${i + 1}:</b> ${SESSION[d.type]}${d.breakout && d.type !== 'arrival' ? ' · breakout room' : ''}</li>`).join('');
    summaryText = `${state.n} delegates · ${LAYOUTS[state.layout]} · ${venue.name} · ${state.days.length} day${state.days.length > 1 ? 's' : ''} · estimate ${money(total)} (illustrative)`;
    $('#e-summary').textContent = summaryText;
    $('#plan-live').textContent = `${venue.name}${fits ? '' : ' is too small'}; ${LAYOUTS[state.layout].toLowerCase()} for ${state.n}; illustrative estimate ${money(total)}.`;
    if (sessionDays.length === 0) $('#prop-lines').insertAdjacentHTML('beforeend', '<tr><th scope="row">No meeting sessions chosen</th><td>–</td></tr>');
  }

  const dInput = $('#delegates');
  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'layout') state.layout = t.value;
    if (t.name === 'days') {
      const k = Number(t.value);
      while (state.days.length < k) state.days.push({ type: 'full', breakout: false });
      state.days.length = k;
      renderDays();
    }
    if (t.dataset.day) state.days[Number(t.dataset.day)].type = t.value;
    if (t.dataset.breakout) state.days[Number(t.dataset.breakout)].breakout = t.checked;
    update();
  });
  dInput.addEventListener('input', () => { const v = parseInt(dInput.value, 10); if (Number.isFinite(v)) { state.n = clamp(v, 4, 180); update(); } });
  dInput.addEventListener('blur', () => { dInput.value = state.n; });
  $$('[data-step]', form).forEach(b => b.addEventListener('click', () => { state.n = clamp(state.n + Number(b.dataset.step), 4, 180); dInput.value = state.n; update(); }));
  form.addEventListener('submit', e => e.preventDefault());
  $('#prop-send').addEventListener('click', () => {
    $('#enquire').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(() => $('#e-date').focus({ preventScroll: true }), 450);
  });
  renderDays();
  update();

  /* ---------- Village map ---------- */
  const SPOTS = [
    ['2 min from the gate', 'Arrival square', 'Reception, luggage and the shuttle stop, under a big fig tree. Event registration desks can be set up here.'],
    ['3 min from arrival', 'The Lime Hall', 'The main hall: up to 180 theatre-style, with its own foyer for registration and coffee breaks.'],
    ['4 min from arrival', 'The Arcade Room', 'Under the old arches: up to 80 theatre-style, with daylight and blackout blinds.'],
    ['3 min from arrival', 'Courtyard Room & Tower Boardroom', 'Smaller rooms for breakouts and board meetings, around the fountain courtyard.'],
    ['5 min from arrival', 'Courtyard rooms', 'Twenty-four quiet rooms around shaded courtyards with fig trees and fountains.'],
    ['6 min from arrival', 'Pool terrace', 'A long pool above the water, with the terrace bar and space for a long-table dinner.'],
    ['7 min from arrival', 'Lake rooms & family suites', 'Twelve lake rooms with balconies and six family suites, all a short walk from the pool.'],
    ['8 min from arrival', 'The jetty', 'Sunset cruises and boat transfers leave from here.']
  ];
  const pins = $$('.pin');
  pins.forEach(p => p.addEventListener('click', () => {
    const i = Number(p.dataset.spot);
    pins.forEach(q => q.setAttribute('aria-pressed', String(q === p)));
    $('#spot-k').textContent = `${i + 1} · ${SPOTS[i][0]}`;
    $('#spot-title').textContent = SPOTS[i][1];
    $('#spot-text').textContent = SPOTS[i][2];
  }));

  /* ---------- Proposal request (demonstration: never sends) ---------- */
  const eForm = $('#enquiry'), panel = $('#demo-panel'), summary = $('#err-summary');
  const F = n => eForm.elements.namedItem(n);
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  F('date').min = todayIso();
  const setError = (input, msg) => { input.setAttribute('aria-invalid', msg ? 'true' : 'false'); const err = document.getElementById(input.id + '-err'); if (err) { err.textContent = msg || ''; err.hidden = !msg; } };
  eForm.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, ''); });
  eForm.addEventListener('submit', e => {
    e.preventDefault();
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push([input, msg]); };
    const d = F('date').value;
    check(F('date'), !d ? 'Choose a preferred start date.' : d < todayIso() ? 'Choose a date from today onwards.' : '');
    check(F('name'), F('name').value.trim().length >= 2 ? '' : 'Tell us your name.');
    const c = F('contact').value.trim();
    check(F('contact'), /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || c.replace(/\D/g, '').length >= 7 ? '' : 'Enter an email address, or a phone number with its country code.');
    if (errors.length) {
      summary.hidden = false;
      summary.innerHTML = `<p>Please check ${errors.length === 1 ? 'one thing' : errors.length + ' things'}:</p>`;
      const ul = document.createElement('ul');
      errors.forEach(([input, msg]) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = '#' + input.id; a.textContent = msg; a.addEventListener('click', ev => { ev.preventDefault(); input.focus(); }); li.append(a); ul.append(li); });
      summary.append(ul); summary.focus();
      return;
    }
    summary.hidden = true;
    const [y, m, dd] = d.split('-').map(Number);
    const start = new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const lines = ['Hello Calcara events team,', '', 'Please send a proposal for:', summaryText, `Preferred start: ${start}`, '', 'Programme:', ...state.days.map((x, i) => `- Day ${i + 1}: ${SESSION[x.type]}${x.breakout && x.type !== 'arrival' ? ' + breakout room' : ''}`)];
    if (lastLines.length) lines.push('', 'Draft items:', ...lastLines.map(([k]) => `- ${k}`));
    if (F('message').value.trim()) lines.push('', F('message').value.trim());
    lines.push('', `Name: ${F('name').value.trim()}`);
    if (F('org').value.trim()) lines.push(`Organisation: ${F('org').value.trim()}`);
    lines.push(`Reply to: ${c}`);
    $('#demo-msg').textContent = lines.join('\n');
    eForm.hidden = true; panel.hidden = false; panel.focus();
  });
  $('#demo-edit').addEventListener('click', () => { eForm.hidden = false; panel.hidden = true; F('date').focus(); });
})();
