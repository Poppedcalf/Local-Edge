/* Tentwright — fictional camp outfitter concept by Local Edge. No data leaves the page. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu ---------- */
  const menuBtn = $('.menu-btn'), nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); menuBtn.focus(); } });
    window.addEventListener('resize', () => { if (innerWidth >= 900) setOpen(false); });
  }

  /* ---------- Reveal ---------- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- Camp builder ---------- */
  // load = truck load units (a camp truck carries 12); setup = crew-hours to pitch one.
  const KIT = {
    suite: { name: 'Tented suite', plural: 'Tented suites', desc: 'Sleeps 2, with en-suite shower and loo', load: 3, setup: 3 },
    classic: { name: 'Classic tent', plural: 'Classic tents', desc: 'Sleeps 2, shares shower and loo units', load: 1, setup: 1 },
    mess: { name: 'Mess pavilion', plural: 'Mess pavilions', desc: 'Seats 24 for meals', load: 4, setup: 6 },
    kitchen: { name: 'Field kitchen', plural: 'Field kitchens', desc: 'Feeds up to 30', load: 5, setup: 6 },
    solar: { name: 'Solar power station', plural: 'Solar power stations', desc: 'Lights and charging for 8 tents', load: 2, setup: 2 },
    ablution: { name: 'Shower & loo unit', plural: 'Shower & loo units', desc: 'One per 6 guests in classic tents', load: 2, setup: 2 },
    freezer: { name: 'Fish freezer & rod rack', plural: 'Fish freezers & rod racks', desc: 'One per 12 anglers', load: 2, setup: 1, trip: 'fishing' },
    lounge: { name: 'Sundowner kit', plural: 'Sundowner kits', desc: 'Chairs, cool boxes and lanterns for 12', load: 1, setup: 0.5, trip: 'safari' },
    canopy: { name: 'Ceremony canopy & lighting', plural: 'Ceremony canopies & lighting', desc: 'For the ceremony and first dance', load: 4, setup: 5, trip: 'wedding' },
    meeting: { name: 'Meeting tent', plural: 'Meeting tents', desc: 'Seats 30, with screen and power', load: 4, setup: 5, trip: 'retreat' }
  };
  const TRIP = { fishing: 'Fishing trip', safari: 'Safari camp', wedding: 'Bush wedding', retreat: 'Retreat' };
  const ZONE = {
    lake: { name: 'Lake shore', note: 'Lake shore: we pitch above the high-water line, and boats can land at the camp.' },
    river: { name: 'River valley', note: 'River valley: floodplain sites are used in the dry season only.' },
    escarpment: { name: 'Escarpment', note: 'Escarpment: 4×4 access only. A water bowser travels with the convoy.', bowser: true },
    park: { name: 'Park boundary', note: 'Park boundary: permits and park fees are confirmed before anything is booked. A water bowser travels with the convoy.', bowser: true }
  };
  const TRUCK_LOAD = 12, CREW_PER_VEHICLE = 4;
  const form = $('#builder-form');
  const kitList = $('#kit-list');
  if (!form || !kitList) return;

  kitList.innerHTML = Object.entries(KIT).map(([id, k]) => `
    <div class="kit-row" data-row="${id}">
      <div><p class="kit-name">${k.name}</p><p class="kit-desc">${k.desc}</p><p class="kit-sug" id="sug-${id}"></p></div>
      <div class="stepper"><button type="button" data-kit="${id}" data-step="-1" aria-label="One fewer: ${k.name}">−</button><input type="number" inputmode="numeric" min="0" max="40" value="0" id="kit-${id}" aria-label="${k.name}, quantity" aria-describedby="sug-${id}"><button type="button" data-kit="${id}" data-step="1" aria-label="One more: ${k.name}">+</button></div>
    </div>`).join('');

  const state = { trip: 'fishing', zone: 'lake', guests: 12, nights: 4, qty: {}, custom: new Set() };
  Object.keys(KIT).forEach(id => { state.qty[id] = 0; });

  function suggestions() {
    const g = state.guests;
    const s = { suite: 0, classic: 0, mess: Math.ceil(g / 24), kitchen: Math.ceil(g / 30), freezer: 0, lounge: 0, canopy: 0, meeting: 0 };
    s[state.trip === 'fishing' ? 'classic' : 'suite'] = Math.ceil(g / 2);
    if (state.trip === 'fishing') s.freezer = Math.ceil(g / 12);
    if (state.trip === 'safari') s.lounge = Math.ceil(g / 12);
    if (state.trip === 'wedding') s.canopy = 1;
    if (state.trip === 'retreat') s.meeting = Math.ceil(g / 30);
    const pick = id => (state.custom.has(id) ? state.qty[id] : s[id]);
    s.solar = Math.max(1, Math.ceil((pick('suite') + pick('classic')) / 8));
    s.ablution = Math.ceil((pick('classic') * 2) / 6);
    return s;
  }

  function plan() {
    const sug = suggestions();
    Object.keys(KIT).forEach(id => {
      if (KIT[id].trip && KIT[id].trip !== state.trip) state.qty[id] = 0;
      else if (!state.custom.has(id)) state.qty[id] = sug[id];
    });
    const q = state.qty, g = state.guests;
    const tents = q.suite + q.classic;
    const load = Object.keys(KIT).reduce((a, id) => a + q[id] * KIT[id].load, 0);
    const trucks = load > 0 ? Math.ceil(load / TRUCK_LOAD) : 0;
    const bowser = ZONE[state.zone].bowser ? 1 : 0;
    const hands = Math.max(2, Math.ceil(tents / 4));
    const crew = [['Camp manager', 1]];
    if (q.kitchen > 0) crew.push(['Chef' + (q.kitchen > 1 ? 's' : ''), q.kitchen], ['Kitchen assistants', Math.ceil(g / 12)]);
    crew.push(['Camp hands', hands], ['Hosts & waiters', state.trip === 'wedding' ? Math.ceil(g / 8) : Math.ceil(g / 16)]);
    if (state.trip === 'fishing') crew.push(['Fishing guides', Math.ceil(g / 6)]);
    if (state.trip === 'safari') crew.push(['Safari guides', Math.ceil(g / 6)]);
    if (state.trip === 'wedding') crew.push(['Event coordinator', 1]);
    if (state.trip === 'retreat') crew.push(['Retreat host', 1]);
    const onFoot = crew.reduce((a, c) => a + c[1], 0);
    const drivers = trucks + bowser;
    if (drivers) crew.push(['Truck drivers', drivers]);
    const crewVehicles = Math.ceil(onFoot / CREW_PER_VEHICLE);
    const crewTotal = onFoot + drivers;
    const personHours = Object.keys(KIT).reduce((a, id) => a + q[id] * KIT[id].setup, 0);
    const setup = Math.max(1, Math.ceil(personHours / (hands + drivers)));
    const packAway = Math.max(1, Math.ceil(setup * 0.6));
    const warnings = [];
    if (tents * 2 < g) warnings.push(`Not enough beds: add ${Math.ceil((g - tents * 2) / 2)} more tent${Math.ceil((g - tents * 2) / 2) > 1 ? 's' : ''} for ${g} guests.`);
    if (q.mess * 24 < g) warnings.push(`Seating: the pavilions seat ${q.mess * 24}. Add a pavilion so everyone can eat together.`);
    if (q.kitchen === 0) warnings.push('No field kitchen: meals would need to be arranged separately.');
    if (q.classic > 0 && q.ablution * 6 < q.classic * 2) warnings.push(`Washing: add a shower & loo unit; each serves 6 guests in classic tents.`);
    return { sug, tents, load, trucks, bowser, crew, crewTotal, crewVehicles, setup, packAway, warnings, beds: tents * 2 };
  }

  const manifestNo = () => {
    const key = [state.trip, state.zone, state.guests, state.nights, ...Object.values(state.qty)].join('|');
    let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 9973;
    return 'TW-' + String(h).padStart(4, '0');
  };
  const summaryLine = () => `${TRIP[state.trip]} · ${ZONE[state.zone].name} · ${state.guests} guests · ${state.nights} night${state.nights > 1 ? 's' : ''}`;
  let lastPlan = null;
  let liveTimer = null;

  function render() {
    const p = plan();
    lastPlan = p;
    // Controls
    Object.keys(KIT).forEach(id => {
      const row = kitList.querySelector(`[data-row="${id}"]`);
      row.hidden = Boolean(KIT[id].trip && KIT[id].trip !== state.trip);
      const input = $('#kit-' + id);
      if (document.activeElement !== input) input.value = state.qty[id];
      $('#sug-' + id).innerHTML = state.custom.has(id) ? `Your choice · we'd suggest <b>${p.sug[id]}</b>` : `Suggested: <b>${p.sug[id]}</b>`;
    });
    $$('.map .zone').forEach(z => z.classList.toggle('on', z.dataset.zone === state.zone));
    // Manifest
    $('#mf-no').textContent = manifestNo();
    $('#mf-sub').textContent = summaryLine();
    const rows = Object.keys(KIT).filter(id => state.qty[id] > 0).map(id => {
      const k = KIT[id], n = state.qty[id];
      return `<tr><td>${n}</td><td>${n > 1 ? k.plural : k.name}<small>${k.desc}</small></td><td class="num">${n * k.load}</td></tr>`;
    });
    $('#mf-kit').innerHTML = rows.join('') || '<tr><td colspan="3">No kit selected yet.</td></tr>';
    $('#mf-crew-n').textContent = `(${p.crewTotal})`;
    $('#mf-crew').innerHTML = p.crew.map(([r, n]) => `<li><b>${n}</b> × ${r}</li>`).join('');
    const veh = [];
    if (p.trucks) veh.push(`<li><b>${p.trucks}</b> × camp truck${p.trucks > 1 ? 's' : ''} <small>(${p.load} of ${p.trucks * TRUCK_LOAD} load units)</small></li>`);
    if (p.bowser) veh.push('<li><b>1</b> × water bowser</li>');
    veh.push(`<li><b>${p.crewVehicles}</b> × crew vehicle${p.crewVehicles > 1 ? 's' : ''} <small>(${CREW_PER_VEHICLE} seats each)</small></li>`);
    $('#mf-veh').innerHTML = veh.join('');
    $('#mf-totals').innerHTML = [['Beds', p.beds], ['Tents', p.tents], ['Set-up', `~${p.setup} h`], ['Pack-away', `~${p.packAway} h`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const warn = $('#mf-warn');
    warn.hidden = p.warnings.length === 0;
    warn.textContent = p.warnings.join(' ');
    $('#mf-note').textContent = `${ZONE[state.zone].note} Camp is pitched the day before you arrive and packed away the day after you leave.`;
    $('#q-summary').textContent = `${summaryLine()} · manifest ${manifestNo()}`;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      $('#mf-live').textContent = `Manifest updated: ${p.tents} tents for ${state.guests} guests, ${p.crewTotal} crew, ${p.trucks} truck${p.trucks === 1 ? '' : 's'}.` + (p.warnings.length ? ' ' + p.warnings[0] : '');
    }, 500);
  }

  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'trip') { state.trip = t.value; ['freezer', 'lounge', 'canopy', 'meeting'].forEach(id => state.custom.delete(id)); }
    if (t.name === 'zone') state.zone = t.value;
    render();
  });
  const readNum = (input, lo, hi) => { const v = parseInt(input.value, 10); return Number.isFinite(v) ? clamp(v, lo, hi) : null; };
  $('#guests').addEventListener('input', e => { const v = readNum(e.target, 2, 40); if (v !== null) { state.guests = v; render(); } });
  $('#nights').addEventListener('input', e => { const v = readNum(e.target, 1, 14); if (v !== null) { state.nights = v; render(); } });
  ['guests', 'nights'].forEach(id => $('#' + id).addEventListener('blur', e => { e.target.value = state[id]; }));
  $$('[data-target]', form).forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.target, [lo, hi] = id === 'guests' ? [2, 40] : [1, 14];
    state[id] = clamp(state[id] + Number(b.dataset.step), lo, hi);
    $('#' + id).value = state[id];
    render();
  }));
  kitList.addEventListener('click', e => {
    const b = e.target.closest('[data-kit]');
    if (!b) return;
    const id = b.dataset.kit;
    state.qty[id] = clamp(state.qty[id] + Number(b.dataset.step), 0, 40);
    state.custom.add(id);
    render();
  });
  kitList.addEventListener('input', e => {
    const id = e.target.id.replace('kit-', '');
    const v = parseInt(e.target.value, 10);
    if (!(id in KIT) || !Number.isFinite(v)) return;
    state.qty[id] = clamp(v, 0, 40);
    state.custom.add(id);
    render();
  });
  kitList.addEventListener('focusout', e => { const id = e.target.id && e.target.id.replace('kit-', ''); if (id in KIT) e.target.value = state.qty[id]; });
  $('#kit-reset').addEventListener('click', () => { state.custom.clear(); render(); $('#mf-live').textContent = 'Kit reset to our suggestion.'; });
  $$('.map .zone').forEach(z => z.addEventListener('click', () => {
    const radio = form.querySelector(`input[name="zone"][value="${z.dataset.zone}"]`);
    radio.checked = true;
    state.zone = z.dataset.zone;
    render();
  }));
  form.addEventListener('submit', e => e.preventDefault());
  $('#mf-print').addEventListener('click', () => window.print());
  $('#mf-quote').addEventListener('click', () => {
    $('#quote').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(() => $('#q-date').focus({ preventScroll: true }), 450);
  });
  render();

  /* ---------- Quote request (demonstration: never sends) ---------- */
  const qForm = $('#quote-form'), panel = $('#demo-panel'), summary = $('#err-summary');
  const F = n => qForm.elements.namedItem(n);
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  F('date').min = todayIso();
  const setError = (input, msg) => {
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const err = document.getElementById(input.id + '-err');
    if (err) { err.textContent = msg || ''; err.hidden = !msg; }
  };
  qForm.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, ''); });
  qForm.addEventListener('submit', e => {
    e.preventDefault();
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push([input, msg]); };
    const d = F('date').value;
    check(F('date'), !d ? 'Choose the first night of your camp.' : d < todayIso() ? 'Choose a date from today onwards.' : '');
    check(F('name'), F('name').value.trim().length >= 2 ? '' : 'Tell us your name.');
    const c = F('contact').value.trim();
    check(F('contact'), /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || c.replace(/\D/g, '').length >= 7 ? '' : 'Enter an email address, or a phone number with its country code.');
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
    const p = lastPlan;
    const [y, m, dd] = d.split('-').map(Number);
    const first = new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const kit = Object.keys(KIT).filter(id => state.qty[id] > 0).map(id => `- ${state.qty[id]} × ${state.qty[id] > 1 ? KIT[id].plural : KIT[id].name}`);
    const lines = ['Hello Tentwright,', '', `Please quote for this camp (manifest ${manifestNo()}):`, summaryLine(), `First night: ${first}`, '', 'Kit:', ...kit, '',
      `Crew: ${p.crewTotal} · Vehicles: ${p.trucks} camp truck${p.trucks === 1 ? '' : 's'}${p.bowser ? ', 1 water bowser' : ''}, ${p.crewVehicles} crew vehicle${p.crewVehicles === 1 ? '' : 's'}`];
    if (F('message').value.trim()) lines.push('', F('message').value.trim());
    lines.push('', `Name: ${F('name').value.trim()}`, `Reply to: ${c}`);
    $('#demo-msg').textContent = lines.join('\n');
    qForm.hidden = true; panel.hidden = false; panel.focus();
  });
  $('#demo-edit').addEventListener('click', () => { qForm.hidden = false; panel.hidden = true; F('date').focus(); });
})();
