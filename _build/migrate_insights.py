"""One-off migration of the four v7 articles into _build/pages/insights/ (kept for reference).
Keeps every paragraph, figure and source; rewrites internal links and the old free-demo calls to action.

Already run. The v7 source files (insight-*.html) were removed from this branch after migration; they are
preserved in git history (commit 29733e9, the last v7 version). The pages in _build/pages/insights/ are now
the source of truth, so edit those, not this script. Re-running it would need the v7 files restored first."""
import re, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / '_build' / 'pages' / 'insights'
OUT.mkdir(parents=True, exist_ok=True)
SITE = 'https://local-edge.localedge.workers.dev'
ARTICLES = [
    ('insight-lodge-website-questions.html', 'does-your-lodge-need-a-website', 'Does your lodge need a website?', '2026-10-21', False),
    ('insight-enquiry-improvements.html', 'make-enquiring-easier', 'Make enquiring easier', '2026-10-21', False),
    ('insight-whatsapp-social-website.html', 'whatsapp-social-media-or-website', 'WhatsApp, social media or a website?', '2026-10-21', False),
    ('insight-php-security.html', 'php-security-update-2026', 'PHP security update, October 2026', '2026-10-24', True),
]
# v8 house style: sentence-case headlines (wording unchanged)
TITLES = {
    'does-your-lodge-need-a-website': 'Does your lodge need a website? Five questions to ask first',
    'make-enquiring-easier': 'Five website improvements that can make it easier for customers to enquire',
    'whatsapp-social-media-or-website': 'WhatsApp, social media or a website: what does a small business actually need?',
    'php-security-update-2026': 'Critical PHP vulnerabilities: what small business website owners should know',
}
# Original Local Edge illustrations from v7 (see CHANGELOG-V6: original illustrations), shown as article art.
ART = {
    'does-your-lodge-need-a-website': ('hospitality-website', 'Illustration: a checklist headed “What a guest looks for” (rooms and sleeping, what is included, rates or how to ask, location and access, photos that match, easy ways to contact) beside a map pin captioned “Answer before they ask”.'),
    'make-enquiring-easier': ('mobile-enquiry', 'Illustration: a phone screen with three numbered callouts: a clear offer, real light images, and contact within reach.'),
    'whatsapp-social-media-or-website': ('digital-channels', 'Illustration: three overlapping circles labelled Website (your home base), Social (discovery) and Messaging (conversations), with the customer where they overlap.'),
}
SLUG = {a[0]: a[1] for a in ARTICLES}


def balanced_div(s, start):
    """Return the inner HTML of the <div> that opens at index start."""
    open_end = s.index('>', start) + 1
    depth, i = 1, open_end
    tag = re.compile(r'<(/?)div\b[^>]*>', re.I)
    while depth:
        m = tag.search(s, i)
        depth += -1 if m.group(1) else 1
        i = m.end()
    return s[open_end:m.start()]


def text(m):
    return re.sub(r'<[^>]+>', '', m).strip() if m else ''


def convert(src, slug, short, date, archived):
    s = (ROOT / src).read_text()
    title = text(re.search(r'<h1>(.*?)</h1>', s, re.S).group(1))
    assert title.lower().replace(',', '') == TITLES[slug].lower().replace(',', ''), (title, TITLES[slug])
    title = TITLES[slug]
    deck = re.search(r'<p class="deck">(.*?)</p>', s, re.S)
    deck = deck.group(1).strip() if deck else ''
    cat = text(re.search(r'<span class="cat">(.*?)</span>', s, re.S).group(1))
    byline = re.search(r'<p class="byline">(.*?)</p>', s, re.S)
    byline = re.sub(r'\s+', ' ', byline.group(1)).strip() if byline else 'By Amazing Tembo'
    desc = re.search(r'<meta name="description" content="([^"]*)"', s).group(1)
    body = balanced_div(s, s.index('<div class="prose">'))
    # Internal links and assets
    for old, slug2 in SLUG.items():
        body = body.replace(f'href="{old}', f'href="{{{{R}}}}insights/{slug2}/')
    reps = {
        'href="demo.html"': 'href="{{R}}contact/?offer=snapshot#enquiry"',
        'href="services.html#hospitality"': 'href="{{R}}services/websites/#packages"',
        'href="services.html#finder"': 'href="{{R}}services/"',
        'href="services.html#care"': 'href="{{R}}services/growth-support/"',
        'href="services.html"': 'href="{{R}}services/"',
        'href="contact.html"': 'href="{{R}}contact/"',
        'href="insights.html"': 'href="{{R}}insights/"',
        'href="work.html"': 'href="{{R}}work/"',
        'href="standard.html"': 'href="{{R}}about/#standard"',
        'href="journey.html"': 'href="{{R}}about/"',
        'src="assets/images/insight-php-security.svg"': 'src="{{R}}assets/img/insights/php-security.svg"',
        'src="assets/images/insight-mobile-enquiry.webp"': 'src="{{R}}assets/img/insights/mobile-enquiry.webp"',
        'src="assets/images/insight-hospitality-website.webp"': 'src="{{R}}assets/img/insights/hospitality-website.webp"',
        'src="assets/images/insight-digital-channels.webp"': 'src="{{R}}assets/img/insights/digital-channels.webp"',
        'class="btn btn-gold"': 'class="btn"', 'class="btn btn-outline-navy"': 'class="btn btn--ghost"',
        '<p class="cta-inline">': '<p class="btn-row cta-inline">',
        'Request a Free Demo': 'Get a free snapshot', 'Request a free demo': 'Get a free snapshot',
        'See the Hospitality Website': 'See website packages',
        # v8 wording: the free demo became the free enquiry snapshot; the service-fit finder was retired
        'that is the heart of a Local Edge website, and the focus of the free demo.': 'that is exactly what our free enquiry snapshot looks at.',
        '<a class="btn" href="{{R}}services/">Try the service-fit finder</a>': '<a class="btn" href="{{R}}#self-check">Check your enquiry path</a>',
        '<p class="btn-row cta-inline"><strong>Do you know': '<p class="note"><strong>Do you know',
        '<p><a class="btn" href="{{R}}services/growth-support/">': '<p class="btn-row"><a class="btn" href="{{R}}services/growth-support/">',
        '<th scope="col">&nbsp;</th>': '<th scope="col"><span class="sr-only">Feature</span></th>',
        '<th scope="col"></th>': '<th scope="col"><span class="sr-only">Feature</span></th>',
    }
    for a, b in reps.items():
        body = body.replace(a, b)
    body = re.sub(r'<img (?![^>]*loading=)', '<img loading="lazy" decoding="async" ', body)
    archived_note = ('<p class="note"><strong>Archived article.</strong> This explainer is time-sensitive: it was published on '
                     '24 October 2026 and may now be out of date. Check current advisories with your hosting provider.</p>\n') if archived else ''
    art = ''
    og = 'assets/og/og-home.jpg'
    if slug in ART:
        name, alt = ART[slug]
        art = (f'<figure class="article-hero-art"><img src="{{{{R}}}}assets/img/insights/{name}.webp" alt="{alt}" '
               'width="1200" height="750" decoding="async" fetchpriority="high"></figure>\n')
        og = f'assets/og/og-insight-{slug}.jpg'
    url = f'{SITE}/insights/{slug}/'
    meta = {
        'path': f'insights/{slug}/', 'title': f'{title} | Local Edge', 'description': desc, 'nav': 'insights',
        'crumbs': [['Insights', 'insights/'], [short, f'insights/{slug}/']], 'og': og, 'og_type': 'article',
        'schema': [{'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'datePublished': date, 'dateModified': date,
                    'author': {'@type': 'Person', 'name': 'Amazing Tembo'}, 'publisher': {'@type': 'Organization', 'name': 'Local Edge'},
                    'mainEntityOfPage': url}],
    }
    page = f'''<!--meta {json.dumps(meta, ensure_ascii=False, indent=1)} -->
<div class="reading-bar" aria-hidden="true"></div>
<header class="article-head">
  <div class="container--narrow">
    {{{{crumbs}}}}
    <p class="label"><span class="dot"></span>{cat}{' · Archive' if archived else ''}</p>
    <h1>{title}</h1>
    <p class="lead">{deck}</p>
    <p class="article-meta">{byline}</p>
  </div>
</header>
<div class="article-body">
  <div class="container--narrow">
    <article class="prose">
{art}{archived_note}{body.strip()}
    </article>
  </div>
</div>
{{{{include:related-{slug}.html}}}}
{{{{include:cta-band.html}}}}
'''
    (OUT / f'{slug}.html').write_text(page)
    return title, deck, cat, byline


info = {}
for src, slug, short, date, archived in ARTICLES:
    info[slug] = convert(src, slug, short, date, archived)
    print('converted', slug)
# Related-reading partials (the other current articles)
current = [a for a in ARTICLES if not a[4]]
for src, slug, short, date, archived in ARTICLES:
    others = [a for a in current if a[1] != slug][:2]
    rows = ''.join(f'<a class="post-row" href="{{{{R}}}}insights/{o[1]}/"><p class="meta">{info[o[1]][2]}</p><h3>{info[o[1]][0]}</h3><p>{info[o[1]][1]}</p></a>' for o in others)
    (ROOT / '_build' / 'partials' / f'related-{slug}.html').write_text(
        f'<section class="section section--paper2" aria-labelledby="rel-title"><div class="container--narrow"><p class="label"><span class="dot"></span>Keep reading</p><h2 id="rel-title" class="h2-sm" style="margin:18px 0 20px">More for hospitality owners.</h2><div class="post-list">{rows}</div></div></section>\n')
