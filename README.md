# Local Edge website (version 8, "Field Intelligence")

Customer growth for Kariba hospitality and tourism. A plain static site: HTML, one stylesheet, one script, one settings file. No framework and no build step is needed to publish.

Production address: https://local-edge.localedge.workers.dev/ (Cloudflare). Change `SITE_URL` in `_build/build.py` and rebuild if a custom domain is adopted.

## What is where

```
index.html                      Home
hospitality/                    Kariba hospitality and tourism
services/                       Services overview, pricing, terms
services/<offer>/               Six offer pages (audit, presence, websites, outreach, groups, growth)
work/                           Studio concepts (fictional, labelled)
studio/<concept>/               The five studio concept sites (self-contained)
insights/                       Articles and Digital Facts
about/   contact/   privacy/    About, enquiry form, privacy
404.html                        Not-found page
site-config.js                  THE FILE YOU EDIT: contact details, form delivery, analytics, prices
assets/css/site.css             All styling (tokens at the top)
assets/js/site.js               Menu, reveals, self-check tool, enquiry form, reading bar
assets/fonts/                   Self-hosted fonts (SIL Open Font License, see LICENSES.txt)
assets/img/  assets/og/         Images, icons, social-sharing image
_redirects  _headers            Cloudflare: old addresses -> new pages; caching and security headers
.assetsignore                   Keeps _build/ and Markdown files off the public site
_build/                         Optional page builder and page sources (never deployed)
```

## Changing things

**Contact details, prices, care plans:** edit `site-config.js`. Visitors with JavaScript see the change at once. To refresh the plain-text copies in the HTML too, run `python3 _build/build.py`.

**Page text:** edit the page source in `_build/pages/` and run `python3 _build/build.py`, then commit the regenerated HTML. You can also edit a page's HTML directly (for example on GitHub from a phone); just copy the change into `_build/pages/` before the next build, or it will be overwritten.

**Turn on form storage (free):** create a form at https://formspree.io, paste its endpoint into `site-config.js` under `forms.enquiry`, then send one real test and confirm it arrives. Only then change the wording on the contact and privacy pages that says requests are not stored. Until then the form prepares a WhatsApp or email message for the visitor to send.

**Turn on analytics (free, no cookies):** Cloudflare dashboard > Web Analytics > Add a site > JavaScript snippet. Paste only the token into `site-config.js` under `analytics.cloudflareToken`, and update the Cookies and analytics paragraph on the privacy page.

## Studio concepts

`studio/` holds five self-contained concept sites. They are not built by `_build/build.py`; edit their files directly.

| Folder | Brand | What it demonstrates |
|---|---|---|
| `studio/estate/` | Vesperhill | Home finder for groups and a golden-hour clock |
| `studio/outfitter/` | Tentwright | Camp builder that produces a kit, crew and truck manifest |
| `studio/resort/` | Calcara | Conference planner that draws the room and builds a proposal |
| `studio/guesthouse/` | Sandleaf | Local guide map with honest prices and directions |
| `studio/voltedge/` | VoltEdge Energy | Backup-power calculator with every assumption shown |

Every concept is fictional and shows a "Concept by Local Edge" bar. Each is `noindex`, its forms never send anything, and its artwork is original. Each folder has a `CREDITS.md` (fonts, licences, assumptions), which `.assetsignore` keeps off the public site. VoltEdge's calculator maths is in `studio/voltedge/assets/js/calc.js`, which has no DOM code so it can be unit-tested.

## Publishing

All work happens on a branch and is previewed before it reaches `main`. The previous version (v7) is preserved in git history (commit `29733e9`) and stays on `main` until this branch is merged. Before publishing:

1. Confirm in the Cloudflare dashboard how this site deploys (automatic from `main`, or manual upload). A push to `main` may publish immediately.
2. Check the preview on a real phone: menu, WhatsApp button, self-check, enquiry form, and one studio concept.
3. After publishing, test two old addresses (for example `/services.html` and `/insight-php-security.html`) to confirm the redirects work.
4. Retire the duplicate copy on GitHub Pages (repository Settings > Pages) so there is one production address.
5. Optional and free: connect Formspree and Cloudflare Web Analytics (see above), test them, then update the contact and privacy wording.

## Rules that keep the site trustworthy

- No invented prices, guarantees, statistics, reviews or client results. Approved prices live in `site-config.js`.
- Client work appears only with the client's written permission.
- Studio concepts are fictional, labelled "Concept by Local Edge", use no real business details, and carry `noindex`.
- Photos and assets need verified permission or a suitable licence. Record credits next to the asset.
- Internal notes, backups and drafts never go into the deployed files.

## Builder notes

`python3 _build/build.py` wraps every page in `_build/pages/` with the shared head, header, footer and mobile action bar, writes `sitemap.xml` and `robots.txt`, and takes prices and contacts from `site-config.js`. `_build/lake_map.py` (needs `shapely`) regenerates the illustrative Lake Kariba map; `_build/topo.py` (needs `numpy`, `matplotlib`) regenerates the decorative contour art.
