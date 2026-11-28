/* Local Edge - site.js (vanilla JavaScript, no dependencies).
   1 Basics  2 Header + menu  3 Reveal  4 Config values  5 Enquiry-path check
   6 Enquiry form  7 Reading bar  8 Analytics (only if a token is configured) */
(function () {
  'use strict';
  var C = window.LE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + n; };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. BASICS ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- 2. HEADER + MENU ---------- */
  var header = $('.site-header');
  var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var btn = $('.menu-btn'), sheet = $('#menu-sheet');
  if (btn && sheet) {
    var label = $('.menu-label', btn);
    var setMenu = function (open, returnFocus) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Close' : 'Menu';
      if (open) { var first = $('a', sheet); if (first) setTimeout(function () { first.focus(); }, 60); }
      else if (returnFocus) btn.focus();
    };
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') setMenu(false, true);
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1024 && btn.getAttribute('aria-expanded') === 'true') setMenu(false); });
  }

  /* ---------- 3. REVEAL ---------- */
  var reveals = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. CONFIG VALUES ---------- */
  $$('[data-price]').forEach(function (el) { var k = el.getAttribute('data-price'); if (C.prices && typeof C.prices[k] === 'number') el.textContent = money(C.prices[k]); });
  $$('[data-retainer]').forEach(function (el) { var k = el.getAttribute('data-retainer'); if (C.retainers && typeof C.retainers[k] === 'number') el.textContent = money(C.retainers[k]); });

  /* ---------- 5. ENQUIRY-PATH CHECK ---------- */
  var check = $('[data-check]');
  if (check) {
    var areas = $$('fieldset[data-area]', check);
    var cells = $$('.check-meter i', check.parentNode);
    var list = $$('[data-check-item]', check.parentNode);
    var headline = $('[data-check-headline]', check.parentNode);
    var summary = $('[data-check-summary]', check.parentNode);
    var cta = $('[data-check-cta]', check.parentNode);
    var words = { ok: 'Looks solid', warn: 'Worth checking', leak: 'Likely leak', wait: 'Not answered' };
    var update = function () {
      var counts = { ok: 0, warn: 0, leak: 0 }, answered = 0, notes = [];
      areas.forEach(function (fs, i) {
        var picked = $('input:checked', fs);
        var state = picked ? picked.value : 'wait';
        if (picked) { counts[state]++; answered++; notes.push(fs.getAttribute('data-area') + ': ' + words[state]); }
        if (cells[i]) cells[i].className = state === 'wait' ? '' : state;
        var item = list[i];
        if (item) {
          var st = $('.st', item); st.className = 'st ' + state; st.textContent = words[state];
          var why = $('[data-why]', item); var msg = picked ? picked.getAttribute('data-why') : '';
          why.textContent = msg || why.getAttribute('data-default');
        }
      });
      var text;
      if (!answered) text = 'Answer the questions to see where enquiries may be leaking.';
      else if (answered < areas.length) text = 'Keep going: ' + (areas.length - answered) + ' question' + (areas.length - answered === 1 ? '' : 's') + ' left.';
      else if (counts.leak >= 2) text = 'Several likely leaks. A free snapshot would show where to start.';
      else if (counts.leak === 1 || counts.warn >= 2) text = 'A few areas are worth checking before they cost you enquiries.';
      else text = 'Your enquiry path looks solid. An audit could still test it from a guest’s side.';
      if (headline) headline.textContent = text;
      if (summary) summary.textContent = answered ? counts.ok + ' solid · ' + counts.warn + ' worth checking · ' + counts.leak + ' likely leaks' : '';
      if (cta) {
        var base = cta.getAttribute('data-base');
        cta.href = notes.length ? base + '&check=' + encodeURIComponent(notes.join('; ')) + '#enquiry' : base + '#enquiry';
      }
    };
    check.addEventListener('change', update);
    check.addEventListener('submit', function (e) { e.preventDefault(); });
    update();
  }

  /* ---------- 6. ENQUIRY FORM ---------- */
  function initForm(form) {
    var type = form.getAttribute('data-form');
    var endpoint = (C.forms && C.forms[type]) || '';
    var statusEl = $('[data-form-status]', form);
    var contact = C.contact || {};
    var rules = {
      contact: function (v) {
        var email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
        var phone = v.replace(/\D/g, '').length >= 7 && /^[+\d\s()\-]+$/.test(v);
        return email || phone;
      },
      url: function (v) {
        if (/\s/.test(v)) return false;
        try { var u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v); return u.hostname.indexOf('.') > 0; } catch (e) { return false; }
      }
    };
    var groups = {};
    $$('input, select, textarea', form).forEach(function (el) {
      if (!el.name || el.name.charAt(0) === '_' || el.type === 'hidden' || el.type === 'submit') return;
      (groups[el.name] = groups[el.name] || []).push(el);
    });
    var valueOf = function (list) {
      var f = list[0];
      if (f.type === 'radio') { var c = list.filter(function (x) { return x.checked; })[0]; return c ? c.value : ''; }
      if (f.type === 'checkbox') return f.checked ? f.value : '';
      return (f.value || '').trim();
    };
    var errFor = function (list) { var f = list[0].closest('.field'); return f ? $('.err', f) : null; };
    var msgFor = function (list, err) {
      for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-msg')) return list[i].getAttribute('data-msg');
      return (err && err.getAttribute('data-msg')) || 'Please complete this field.';
    };
    var validate = function (name) {
      var list = groups[name], v = valueOf(list);
      var required = list.some(function (x) { return x.required; });
      var rule = list[0].getAttribute('data-rule');
      var bad = (required && !v) || (v && rule && rules[rule] && !rules[rule](v));
      var err = errFor(list);
      if (err) err.textContent = bad ? msgFor(list, err) : '';
      list.forEach(function (x) { if (bad) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
      return !bad;
    };
    Object.keys(groups).forEach(function (name) {
      groups[name].forEach(function (el) {
        var ev = (el.type === 'radio' || el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'blur';
        el.addEventListener(ev, function () { if (valueOf(groups[name]) || el.getAttribute('aria-invalid')) validate(name); });
        if (ev === 'blur') el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) validate(name); });
      });
    });
    var labelOf = function (list) {
      var l = list[0].getAttribute('data-label');
      if (l) return l;
      var lab = list[0].id && $('label[for="' + list[0].id + '"]', form);
      return lab ? lab.textContent.replace(/\(optional\)/i, '').trim() : list[0].name;
    };
    var displayValue = function (list) {
      var f = list[0];
      if (f.tagName === 'SELECT') return f.selectedIndex > 0 ? f.options[f.selectedIndex].text : '';
      if (f.type === 'radio') { var c = list.filter(function (x) { return x.checked; })[0]; return c ? (c.getAttribute('data-text') || c.value) : ''; }
      if (f.type === 'checkbox') return f.checked ? 'Yes' : '';
      var v = valueOf(list);
      if (f.getAttribute('data-rule') === 'url' && v && !/^https?:\/\//i.test(v)) v = 'https://' + v;
      return v;
    };
    var collect = function () {
      var rows = [];
      Object.keys(groups).forEach(function (name) {
        if (groups[name][0].type === 'checkbox') return;
        var v = displayValue(groups[name]);
        if (v) rows.push([labelOf(groups[name]), v]);
      });
      return rows;
    };
    var node = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    var showFallback = function (lead) {
      var rows = collect();
      var text = 'Hello Local Edge, here is my request.\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\n\nThank you.';
      var wa = 'https://wa.me/' + (contact.whatsapp || '') + '?text=' + encodeURIComponent(text);
      var mail = 'mailto:' + (contact.email || '') + '?subject=' + encodeURIComponent(form.getAttribute('data-subject') || 'Website enquiry') + '&body=' + encodeURIComponent(text);
      statusEl.className = 'form-status is-fallback';
      statusEl.textContent = '';
      statusEl.appendChild(node('p', 'st-lead', lead));
      statusEl.appendChild(node('p', '', 'Your message is ready but has not been sent or saved. Choose WhatsApp or email, then press Send in that app. You can also copy it.'));
      var row = node('div', 'st-actions', '');
      var a1 = node('a', 'btn btn--wa btn--sm', 'Send on WhatsApp'); a1.href = wa; a1.target = '_blank'; a1.rel = 'noopener';
      var a2 = node('a', 'btn btn--ghost btn--sm', 'Send by email'); a2.href = mail;
      var b3 = node('button', 'btn btn--ghost btn--sm', 'Copy message'); b3.type = 'button';
      b3.addEventListener('click', function () {
        var done = function () { b3.textContent = 'Copied'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { b3.textContent = 'Copy not available'; });
        else { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (er) { b3.textContent = 'Copy not available'; } document.body.removeChild(t); }
      });
      row.appendChild(a1); row.appendChild(a2); row.appendChild(b3);
      statusEl.appendChild(row);
      statusEl.setAttribute('data-wa-href', wa);
      statusEl.setAttribute('tabindex', '-1');
      statusEl.focus({ preventScroll: true });
      statusEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      statusEl.className = 'form-status'; statusEl.textContent = '';
      var firstBad = null;
      Object.keys(groups).forEach(function (name) { if (!validate(name) && !firstBad) firstBad = groups[name][0]; });
      if (firstBad) {
        firstBad.focus();
        statusEl.className = 'form-status bad';
        statusEl.textContent = 'Please check the highlighted questions and try again.';
        return;
      }
      var hp = form.elements._gotcha; if (hp && hp.value) return;
      if (!endpoint) { showFallback('Your request is ready. One last step: send it.'); return; }
      var submit = $('button[type="submit"]', form);
      submit.disabled = true;
      statusEl.className = 'form-status'; statusEl.textContent = 'Sending…';
      var data = new FormData(form);
      data.append('_subject', form.getAttribute('data-subject') || 'Website enquiry');
      fetch(endpoint, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('Request failed');
          form.reset();
          statusEl.className = 'form-status ok';
          statusEl.textContent = 'Thank you. Your request has been sent to Local Edge. We will reply by the method you chose.';
        })
        .catch(function () { showFallback('Automatic sending did not work. You can still send your request below.'); statusEl.className = 'form-status bad is-fallback'; })
        .then(function () { submit.disabled = false; });
    });

    /* Pre-fill from links such as contact/?offer=audit, ?package=starter, ?plan=care, ?check=... */
    if (window.URLSearchParams) {
      var qs = new URLSearchParams(window.location.search);
      var offer = qs.get('offer'), pkg = qs.get('package'), plan = qs.get('plan'), chk = qs.get('check');
      var pkgNames = { starter: 'Starter Website', business: 'Business Website', hospitality: 'Hospitality Website', advanced: 'Advanced Website' };
      var planNames = { care: 'Website Care', growth: 'Website Growth', partner: 'Digital Partner' };
      if (pkg && pkgNames[pkg]) offer = 'website';
      if (plan && planNames[plan]) offer = 'growth';
      if (offer && groups.offer) groups.offer.forEach(function (r) { r.checked = (r.value === offer); });
      var msg = form.elements.message, pre = [];
      if (pkg && pkgNames[pkg]) pre.push('I would like to ask about the ' + pkgNames[pkg] + (C.prices ? ' (from ' + money(C.prices[pkg]) + ')' : '') + '.');
      if (plan && planNames[plan]) pre.push('I would like to ask about the ' + planNames[plan] + ' plan' + (C.retainers ? ' (' + money(C.retainers[plan]) + '/month)' : '') + '.');
      if (chk) pre.push('My enquiry-path self-check: ' + chk.slice(0, 400) + '.');
      if (msg && pre.length && !msg.value) msg.value = pre.join('\n');
    }
  }
  $$('form[data-form]').forEach(initForm);

  /* ---------- 7. READING BAR ---------- */
  var bar = $('.reading-bar'), prose = $('.prose');
  if (bar && prose) {
    var ticking = false;
    var paint = function () {
      var r = prose.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var done = Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.2) / Math.max(total, 1)));
      bar.style.transform = 'scaleX(' + done.toFixed(3) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(paint); } }, { passive: true });
    paint();
  }

  /* ---------- 8. ANALYTICS (Cloudflare Web Analytics, cookieless) ---------- */
  var token = C.analytics && C.analytics.cloudflareToken;
  if (token) {
    var s = document.createElement('script');
    s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
    document.head.appendChild(s);
  }
})();
