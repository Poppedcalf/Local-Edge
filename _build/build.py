#!/usr/bin/env python3
"""Local Edge static site builder (optional convenience tool).

The deployed site is plain HTML in the repository root, so no build step is
needed to publish. This script keeps the shared head, header, footer and
mobile action bar identical on every page.

  1. Edit a page body in _build/pages/... (front matter at the top as JSON).
  2. Run:  python3 _build/build.py
  3. Commit the regenerated HTML.

Prices and contact details come from site-config.js, so a price change there
updates every page on the next build (and in the browser immediately).
"""
import json, re, os, hashlib, datetime, html, urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / '_build' / 'pages'
PARTIALS = ROOT / '_build' / 'partials'
SITE_URL = 'https://local-edge.localedge.workers.dev'   # change if a custom domain is adopted
TODAY = datetime.date.today().isoformat()

cfg_js = (ROOT / 'site-config.js').read_text()


def cfg_value(key):
    m = re.search(key + r"\s*:\s*'([^']*)'", cfg_js)
    return m.group(1) if m else ''


def cfg_numbers(block):
    m = re.search(block + r"\s*:\s*{([^}]*)}", cfg_js)
    return {k: int(v) for k, v in re.findall(r"(\w+)\s*:\s*(\d+)", m.group(1))} if m else {}


WA = cfg_value('whatsapp')
PHONE = cfg_value('phoneDisplay')
EMAIL = cfg_value('email')
PRICES = cfg_numbers('prices')
RETAINERS = cfg_numbers('retainers')
PAY = cfg_numbers('payment')
TEL = '+' + WA

css_ver = hashlib.md5((ROOT / 'assets/css/site.css').read_bytes()).hexdigest()[:8]
js_ver = hashlib.md5((ROOT / 'assets/js/site.js').read_bytes()).hexdigest()[:8]
cfg_ver = hashlib.md5(cfg_js.encode()).hexdigest()[:8]

NAV = [('hospitality', 'Hospitality', 'hospitality/'), ('services', 'Services', 'services/'),
       ('work', 'Work', 'work/'), ('insights', 'Insights', 'insights/'), ('about', 'About', 'about/')]
SERVICES = [('enquiry-audit', 'Enquiry & booking audit'), ('digital-presence', 'Digital presence & listings'),
            ('websites', 'Website development'), ('outreach', 'Lead generation & outreach'),
            ('groups-conferences', 'Groups, conferences & opportunities'), ('growth-support', 'Ongoing growth & support')]

SPRITE = (PARTIALS / 'sprite.svg').read_text()


def wa_link(text):
    return f'https://wa.me/{WA}?text=' + urllib.parse.quote(text)


def expand(body, R):
    body = body.replace('{{R}}', R)
    body = re.sub(r'\{\{wa:([^}]*)\}\}', lambda m: html.escape(wa_link(m.group(1)), quote=True), body)
    body = re.sub(r'\{\{price:(\w+)\}\}', lambda m: f'<span data-price="{m.group(1)}">${PRICES[m.group(1)]}</span>', body)
    body = re.sub(r'\{\{retainer:(\w+)\}\}', lambda m: f'<span data-retainer="{m.group(1)}">${RETAINERS[m.group(1)]}</span>', body)
    body = re.sub(r'\{\{include:([\w.-]+)\}\}', lambda m: expand((PARTIALS / m.group(1)).read_text(), R), body)
    return (body.replace('{{PHONE}}', PHONE).replace('{{TEL}}', TEL).replace('{{EMAIL}}', EMAIL)
                .replace('{{DEPOSIT}}', str(PAY.get('deposit', 60))).replace('{{FINAL}}', str(PAY.get('final', 40))))


def org_schema():
    return {
        '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': SITE_URL + '/#business',
        'name': 'Local Edge', 'url': SITE_URL + '/', 'logo': SITE_URL + '/assets/img/logo-horizontal.png',
        'image': SITE_URL + '/assets/og/og-home.jpg',
        'description': 'Customer growth studio for Kariba hospitality and tourism businesses: enquiry and booking audits, digital presence and listings, websites, outreach and group sales support.',
        'telephone': TEL, 'email': EMAIL,
        'address': {'@type': 'PostalAddress', 'addressLocality': 'Kariba', 'addressCountry': 'ZW'},
        'areaServed': [{'@type': 'City', 'name': 'Kariba'}, {'@type': 'Country', 'name': 'Zimbabwe'}],
        'founder': {'@type': 'Person', 'name': 'Amazing Tembo'},
        'sameAs': ['https://www.facebook.com/profile.php?id=61580444944918', 'https://www.linkedin.com/in/amazing-tembo-409262381'],
    }


def head(meta, R, canonical):
    title = meta['title']
    desc = meta['description']
    og = SITE_URL + '/' + meta.get('og', 'assets/og/og-home.jpg')
    robots = '<meta name="robots" content="noindex, follow">' if meta.get('noindex') else ''
    schema = [org_schema()] if meta.get('org_schema') else []
    if meta.get('crumbs'):
        items = [{'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': SITE_URL + '/'}]
        for i, (label, path) in enumerate(meta['crumbs'], start=2):
            items.append({'@type': 'ListItem', 'position': i, 'name': label, 'item': SITE_URL + '/' + path})
        schema.append({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': items})
    schema += meta.get('schema', [])
    ld = ''.join(f'\n<script type="application/ld+json">{json.dumps(s, ensure_ascii=False, separators=(",", ":"))}</script>' for s in schema)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc, quote=True)}">
<link rel="canonical" href="{canonical}">{robots}
<meta name="theme-color" content="#F5F1E8">
<meta property="og:type" content="{meta.get('og_type', 'website')}">
<meta property="og:site_name" content="Local Edge">
<meta property="og:locale" content="en_ZW">
<meta property="og:title" content="{html.escape(meta.get('og_title', title), quote=True)}">
<meta property="og:description" content="{html.escape(desc, quote=True)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{html.escape(meta.get('og_alt', 'Local Edge, customer growth for Kariba hospitality'), quote=True)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{R}assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="{R}assets/img/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="{R}assets/img/apple-touch-icon.png">
<link rel="preload" href="{R}assets/fonts/newsreader-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{R}assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{R}assets/css/site.css?v={css_ver}">
<script>document.documentElement.classList.add('js')</script>{meta.get('extra_head', '')}{ld}
</head>'''


def header(active, R):
    links = ''.join(f'<li><a href="{R}{p}"{" aria-current=\"page\"" if k == active else ""}>{label}</a></li>' for k, label, p in NAV)
    sheet = ''.join(f'<li><a href="{R}{p}">{label}<span>0{i}</span></a></li>' for i, (k, label, p) in enumerate(NAV + [('contact', 'Contact', 'contact/')], start=1))
    return f'''
<header class="site-header" id="top">
  <div class="container nav">
    <a class="brand" href="{R}" aria-label="Local Edge, home"><img src="{R}assets/img/logo-horizontal.png" alt="Local Edge" width="110" height="24"></a>
    <nav aria-label="Main"><ul class="nav-links" role="list">{links}</ul></nav>
    <div class="nav-actions">
      <a class="nav-wa" href="{html.escape(wa_link('Hello Local Edge, I have a question about '), quote=True)}" target="_blank" rel="noopener" aria-label="WhatsApp Local Edge"><svg aria-hidden="true"><use href="#i-wa"/></svg></a>
      <a class="btn btn--sm" href="{R}contact/?offer=audit#enquiry">Request an audit</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu-sheet"><span class="bars" aria-hidden="true"><i></i><i></i></span><span class="menu-label">Menu</span></button>
    </div>
  </div>
  <div class="menu-sheet" id="menu-sheet" aria-label="Menu">
    <ul role="list">{sheet}</ul>
    <div class="sheet-actions">
      <a class="btn btn--block" href="{R}contact/?offer=audit#enquiry">Request an enquiry audit</a>
      <a class="btn btn--ghost btn--block" href="{R}contact/?offer=snapshot#enquiry">Get a free snapshot</a>
    </div>
    <p class="sheet-contact">Kariba, Zimbabwe · <a class="text-link" href="tel:{TEL}">{PHONE}</a> · <a class="text-link" href="mailto:{EMAIL}">{EMAIL}</a></p>
  </div>
</header>'''


def footer(R):
    svc = ''.join(f'<li><a href="{R}services/{slug}/">{label}</a></li>' for slug, label in SERVICES)
    return f'''
<footer class="site-footer on-ink">
  <div class="container">
    <div class="foot-grid">
      <div class="foot-brand">
        <img src="{R}assets/img/logo-horizontal.png" alt="Local Edge" width="120" height="26" loading="lazy">
        <p>Customer growth for Kariba's lodges, houseboats, tour operators and other local businesses. Research first, then the fixes that matter.</p>
      </div>
      <nav aria-label="Services"><p class="foot-h">Services</p><ul class="foot-links" role="list">{svc}</ul></nav>
      <nav aria-label="Company"><p class="foot-h">Local Edge</p><ul class="foot-links" role="list"><li><a href="{R}hospitality/">Hospitality</a></li><li><a href="{R}work/">Work</a></li><li><a href="{R}insights/">Insights</a></li><li><a href="{R}about/">About</a></li><li><a href="{R}contact/">Contact</a></li><li><a href="{R}privacy/">Privacy</a></li></ul></nav>
      <div><p class="foot-h">Talk to us</p><ul class="foot-links" role="list">
        <li><a href="{html.escape(wa_link('Hello Local Edge, I would like to talk about my business.'), quote=True)}" target="_blank" rel="noopener">WhatsApp {PHONE}</a></li>
        <li><a href="tel:{TEL}">Call {PHONE}</a></li>
        <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
        <li>Kariba, Zimbabwe</li>
        <li><a href="https://www.facebook.com/profile.php?id=61580444944918" target="_blank" rel="noopener">Facebook</a> · <a href="https://www.linkedin.com/in/amazing-tembo-409262381" target="_blank" rel="noopener">LinkedIn</a></li>
      </ul></div>
    </div>
    <div class="foot-bottom"><p>© <span data-year>2026</span> Local Edge, Kariba, Zimbabwe. Studio concepts are fictional and labelled as such.</p><p><a href="#top">Back to top</a></p></div>
  </div>
</footer>
<nav class="mobile-bar" aria-label="Quick actions">
  <a class="btn btn--primary btn--sm" href="{R}contact/?offer=audit#enquiry">Request an enquiry audit</a>
  <a class="btn btn--wa btn--sm" href="{html.escape(wa_link('Hello Local Edge, I would like to ask about an enquiry audit.'), quote=True)}" target="_blank" rel="noopener" aria-label="WhatsApp Local Edge"><svg aria-hidden="true" width="22" height="22"><use href="#i-wa"/></svg></a>
</nav>'''


def build_page(src):
    raw = src.read_text()
    m = re.match(r'\s*<!--meta\s*(\{.*?\})\s*-->', raw, re.S)
    meta = json.loads(m.group(1))
    body = raw[m.end():]
    path = meta['path']
    is404 = meta.get('is404', False)
    depth = path.count('/')
    R = '/' if is404 else '../' * depth
    canonical = SITE_URL + '/' + path
    crumbs = ''
    if meta.get('crumbs'):
        parts = [f'<li><a href="{R}">Home</a></li>']
        for label, p in meta['crumbs'][:-1]:
            parts.append(f'<li><a href="{R}{p}">{label}</a></li>')
        parts.append(f'<li aria-current="page">{meta["crumbs"][-1][0]}</li>')
        crumbs = f'<nav aria-label="Breadcrumb"><ol class="crumbs" role="list">{"".join(parts)}</ol></nav>'
    body = expand(body.replace('{{crumbs}}', crumbs), R)
    out = (head(meta, R if not is404 else '/', canonical) +
           f'\n<body class="{meta.get("body_class", "")}">\n{SPRITE}\n<a class="skip-link" href="#main">Skip to content</a>' +
           header(meta.get('nav', ''), R) + f'\n<main id="main">{body}\n</main>' + footer(R) +
           f'\n<script src="{R}site-config.js?v={cfg_ver}"></script>\n<script src="{R}assets/js/site.js?v={js_ver}" defer></script>\n</body>\n</html>\n')
    dest = ROOT / ('404.html' if is404 else path + 'index.html')
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(out)
    return meta, canonical


def main():
    built = []
    for src in sorted(PAGES.rglob('*.html')):
        try:
            meta, canonical = build_page(src)
        except Exception as e:  # a half-written page must not stop the others
            print('SKIPPED', src.relative_to(ROOT), '-', type(e).__name__, e)
            continue
        built.append((meta, canonical))
        print('built', meta['path'] or '(home)', '' if not meta.get('noindex') else '[noindex]')
    urls = [c for m, c in built if not m.get('noindex') and not m.get('is404')]
    extra = [l.strip() for l in (ROOT / '_build' / 'sitemap-extra.txt').read_text().splitlines() if l.strip()] if (ROOT / '_build' / 'sitemap-extra.txt').exists() else []
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls + [SITE_URL + '/' + e for e in extra]:
        sm.append(f'  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>')
    sm.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(sm) + '\n')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n')
    print(f'{len(built)} pages, sitemap with {len(urls) + len(extra)} URLs')


if __name__ == '__main__':
    main()
