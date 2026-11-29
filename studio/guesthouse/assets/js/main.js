/* Sandleaf — fictional guesthouse concept by Local Edge. No data leaves the page. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

  /* ---------- Local guide (generic places in a fictional town; no businesses named) ---------- */
  const CATS = {
    lake: { label: 'Lake', color: 'var(--c-lake)', icon: '<path d="M3 15c3-3 6-3 9 0s6 3 9 0M3 9c3-3 6-3 9 0s6 3 9 0"/>' },
    views: { label: 'Views', color: 'var(--c-views)', icon: '<path d="M3 19l6-10 4 6 3-4 5 8z"/>' },
    food: { label: 'Food', color: 'var(--c-food)', icon: '<path d="M7 3v18M5 3v5a2 2 0 0 0 4 0V3M16 3c-3 3-3 7 0 9v9"/>' },
    essentials: { label: 'Essentials', color: 'var(--c-essentials)', icon: '<path d="M12 5v14M5 12h14"/>' },
    trips: { label: 'Day trips', color: 'var(--c-trips)', icon: '<path d="M6 21V4l12 4-12 4"/>' }
  };
  const ICON = {
    walk: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="M10 21l2-7 3 3v5M8 12l3-4 4 3 3 1"/></svg>',
    drive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15l2-6h12l2 6v4H4zM7 19v2M17 19v2M4 15h16"/></svg>',
    boat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16h18l-3 5H6zM12 3v13M12 4l6 9h-6"/></svg>'
  };
  const PLACES = [
    { id: 'harbour', cat: 'lake', name: 'Harbour and boat hire', x: 37.5, y: 23, walk: 15, drive: 4, good: 'Sunset cruises, fishing trips', note: 'Boats leave from the main jetty. Ask us the day before and we will help you find a skipper.' },
    { id: 'jetty', cat: 'lake', name: 'Fishing jetty', x: 31, y: 46, drive: 8, good: 'Anglers, quiet mornings', note: 'Bring your own tackle; early mornings are calmest.' },
    { id: 'shore', cat: 'lake', name: 'Lakeshore picnic spot', x: 41, y: 77, drive: 10, good: 'Families, sunsets', note: 'Stay well back from the water: crocodiles live in the lake.' },
    { id: 'dam', cat: 'views', name: 'Dam wall viewpoint', x: 24, y: 8, drive: 15, good: 'First-time visitors, photos', note: 'Best in the morning light. Carry ID, as the road leads to a border post.' },
    { id: 'hilltop', cat: 'views', name: 'Hilltop lookout', x: 80, y: 20, walk: 12, good: 'Sunrise, birdwatching', note: 'A steady uphill walk from our gate; take water.' },
    { id: 'sundowner', cat: 'views', name: 'Sundowner point', x: 36, y: 90, drive: 12, good: 'Sunsets, photos', note: 'Arrive 30 minutes before sunset for a spot on the rocks.' },
    { id: 'fish', cat: 'food', name: 'Fresh fish market', x: 45, y: 32, drive: 6, good: 'Self-caterers', note: 'Go in the morning for bream or kapenta for the braai.' },
    { id: 'cafes', cat: 'food', name: 'Bakery and café row', x: 59, y: 64, walk: 8, good: 'Breakfast out, coffee', note: 'Fresh bread most mornings; quieter after 10:00.' },
    { id: 'veg', cat: 'food', name: 'Fruit and vegetable market', x: 62.5, y: 41, walk: 10, good: 'Self-caterers, families', note: 'Small notes help; prices are usually by the heap.' },
    { id: 'fuel', cat: 'essentials', name: 'Fuel and ATM', x: 75, y: 76, drive: 5, good: 'Before a long drive', note: 'Keep some cash in small notes as a backup.' },
    { id: 'pharmacy', cat: 'essentials', name: 'Pharmacy', x: 53, y: 54, walk: 9, drive: 3, good: 'Sun cream, first aid', note: 'Bring any regular medicines with you as well.' },
    { id: 'clinic', cat: 'essentials', name: 'Clinic', x: 47, y: 45, drive: 7, good: 'Medical help', note: 'For anything serious, tell us straight away and we will help.' },
    { id: 'shop', cat: 'essentials', name: 'Supermarket', x: 67.5, y: 61, walk: 14, drive: 5, good: 'Groceries, drinks, ice', note: 'Stock up before a fishing day; ice sells out on Saturdays.' },
    { id: 'island', cat: 'trips', name: 'Island boat day', x: 11, y: 54, boat: 60, good: 'Picnics, birdlife', note: 'About an hour by boat from the harbour, with a skipper.' },
    { id: 'park', cat: 'trips', name: 'National park game drive', x: 92, y: 88, drive: 45, good: 'Game viewing with a licensed guide', note: 'Park fees are paid at the gate; leave early for the best sightings.' },
    { id: 'crafts', cat: 'trips', name: 'Craft village', x: 87.5, y: 36, drive: 20, good: 'Gifts made locally', note: 'Ask before taking photos of people at work.' }
  ];
  const timeChips = p => [p.walk && `<span class="chip">${ICON.walk}${p.walk} min walk</span>`, p.drive && `<span class="chip">${ICON.drive}${p.drive} min drive</span>`, p.boat && `<span class="chip">${ICON.boat}about ${p.boat / 60} h by boat</span>`].filter(Boolean).join('');
  const timeText = p => [p.walk && `${p.walk} minutes on foot`, p.drive && `${p.drive} minutes by car`, p.boat && 'about an hour by boat'].filter(Boolean).join(', or ');
  const list = $('#places'), markers = $('#markers');
  const state = { filter: 'all', selected: null };

  if (list && markers) {
    list.innerHTML = PLACES.map(p => `
      <li data-id="${p.id}"><button type="button" class="place-btn" aria-pressed="false" data-id="${p.id}">
        <span class="dot" style="background:${CATS[p.cat].color}"><svg viewBox="0 0 24 24" aria-hidden="true">${CATS[p.cat].icon}</svg></span>
        <span><span class="p-cat" style="color:${CATS[p.cat].color}">${CATS[p.cat].label}</span><span class="p-name">${p.name}</span>
        <span class="chips">${timeChips(p)}</span>
        <span class="p-more"><b>Good for:</b> ${p.good}. ${p.note}</span></span>
      </button></li>`).join('');
    markers.innerHTML = PLACES.map(p => `<button type="button" class="marker" data-id="${p.id}" aria-pressed="false" style="left:${p.x}%;top:${p.y}%;background:${CATS[p.cat].color}" aria-label="${p.name}, ${CATS[p.cat].label.toLowerCase()}: ${timeText(p)}"><svg viewBox="0 0 24 24" aria-hidden="true">${CATS[p.cat].icon}</svg></button>`).join('');

    const render = () => {
      const visible = PLACES.filter(p => state.filter === 'all' || p.cat === state.filter);
      $$('li[data-id]', list).forEach(li => { li.hidden = !visible.some(p => p.id === li.dataset.id); });
      $$('.marker', markers).forEach(m => { m.hidden = !visible.some(p => p.id === m.dataset.id); });
      if (state.selected && !visible.some(p => p.id === state.selected)) state.selected = null;
      $$('.place-btn', list).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === state.selected)));
      $$('.marker', markers).forEach(m => m.setAttribute('aria-pressed', String(m.dataset.id === state.selected)));
      const detail = $('#map-detail'), p = PLACES.find(q => q.id === state.selected);
      if (detail) detail.innerHTML = p
        ? `<span class="p-cat" style="color:${CATS[p.cat].color}">${CATS[p.cat].label}</span><span class="p-name">${p.name}</span><span class="chips">${timeChips(p)}</span><span class="p-more"><b>Good for:</b> ${p.good}. ${p.note}</span>`
        : '<p class="md-empty">Tap a place on the map or in the list to see the details here.</p>';
      return visible;
    };
    const select = (id, fromMap) => {
      state.selected = state.selected === id && !fromMap ? null : id;
      render();
      if (fromMap && state.selected) {
        const btn = list.querySelector(`.place-btn[data-id="${id}"]`);
        // Scroll only inside the list on wide screens; on phones the list sits below the map.
        if (getComputedStyle(list).overflowY === 'auto') list.scrollTo({ top: btn.parentElement.offsetTop - list.offsetTop - 8, behavior: 'smooth' });
      }
    };
    $$('.filter').forEach(f => f.addEventListener('click', () => {
      state.filter = f.dataset.filter;
      $$('.filter').forEach(g => g.setAttribute('aria-pressed', String(g === f)));
      const v = render();
      $('#count').textContent = state.filter === 'all' ? `Showing all ${v.length} places.` : `Showing ${v.length} place${v.length > 1 ? 's' : ''}: ${CATS[state.filter].label}.`;
    }));
    list.addEventListener('click', e => { const b = e.target.closest('.place-btn'); if (b) select(b.dataset.id, false); });
    markers.addEventListener('click', e => { const m = e.target.closest('.marker'); if (m) select(m.dataset.id, true); });
    $('#count').textContent = `Showing all ${PLACES.length} places.`;
    render();
  }

  /* ---------- Copy the (fictional) address ---------- */
  const copyBtn = $('#copy-addr');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const status = $('#copy-status');
    try { await navigator.clipboard.writeText($('#addr').textContent); status.textContent = 'Address copied. (It is fictional, for this concept.)'; }
    catch { status.textContent = 'Copying is not available here: the address is 12 Hillside Lane, Upper Town (fictional).'; }
  });

  /* ---------- Booking request (demonstration: never sends) ---------- */
  const ROOMS = { double: { name: 'Garden double', price: 45, sleeps: 2 }, twin: { name: 'Twin room', price: 45, sleeps: 2 }, family: { name: 'Family room', price: 70, sleeps: 4 }, unit: { name: 'Self-catering unit', price: 85, sleeps: 4 } };
  const form = $('#enquiry'), panel = $('#demo-panel'), summary = $('#err-summary');
  if (!form) return;
  const F = n => form.elements.namedItem(n);
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  F('date').min = todayIso();
  const total = () => {
    const r = ROOMS[F('room').value], n = parseInt(F('nights').value, 10);
    const nights = Number.isFinite(n) && n > 0 ? n : 1;
    $('#total').textContent = `${nights} night${nights > 1 ? 's' : ''} · ${r.name} · US$${r.price * nights}`;
    F('guests').max = r.sleeps;
  };
  form.addEventListener('input', e => { total(); if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, ''); });
  form.addEventListener('change', total);
  total();
  function setError(input, msg) { input.setAttribute('aria-invalid', msg ? 'true' : 'false'); const err = document.getElementById(input.id + '-err'); if (err) { err.textContent = msg || ''; err.hidden = !msg; } }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push([input, msg]); };
    const r = ROOMS[F('room').value];
    const d = F('date').value;
    check(F('date'), !d ? 'Choose a check-in date.' : d < todayIso() ? 'Choose a date from today onwards.' : '');
    const nights = Number(F('nights').value);
    check(F('nights'), Number.isInteger(nights) && nights >= 1 && nights <= 30 ? '' : 'Choose between 1 and 30 nights.');
    const guests = Number(F('guests').value);
    check(F('guests'), Number.isInteger(guests) && guests >= 1 && guests <= r.sleeps ? '' : `The ${r.name.toLowerCase()} sleeps up to ${r.sleeps}.`);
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
    const arrive = new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const lines = ['Hello Sandleaf,', '', `Do you have the ${r.name.toLowerCase()} free?`, `Check-in: ${arrive}`, `Nights: ${nights} · Guests: ${guests}`, `Price shown: US$${r.price * nights} (illustrative)`];
    if (F('message').value.trim()) lines.push('', F('message').value.trim());
    lines.push('', `Name: ${F('name').value.trim()}`, `Reply to: ${c}`);
    $('#demo-msg').textContent = lines.join('\n');
    form.hidden = true; panel.hidden = false; panel.focus();
  });
  $('#demo-edit').addEventListener('click', () => { form.hidden = false; panel.hidden = true; F('room').focus(); });
})();
