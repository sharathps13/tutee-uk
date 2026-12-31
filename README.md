# Tutee Connect — UK landing page

A static rebuild of the USA landing page (https://pageus.netlify.app/#/) for the UK market.
Same layout, same Tailwind classes, same animations — UK content.

## The UK marketing landing page (current, 16 October 2026)

`index.html` is a conventional, photo-led marketing and landing page. The 3D experiments
("The Atlas") were removed at the owner's request; nothing on the page uses WebGL now.

Order: hero (one immersive HD photograph of the Palace of Westminster lit up at dusk:
Victoria Tower flying the Union flag on the left, Big Ben on the right. The photo is placed so the two
towers frame the centred headline at any desktop size (and at the screen edges on phones);
"Study in the" + a giant "UK" filled with a photo of the Union flag, the offer, a free-consultation
CTA, WhatsApp and three proof points; a location tag with the photo credit; the header is
transparent over the photo until you scroll; `assets/js/hero.js` adds slight pointer depth) → university strip → why the UK (nation photos, facts) →
why families choose us (4 problems, each answered by a service) → universities map + shortlist →
funding (scholarships, loans, lender logos) → how it works (8 steps) → nine services (photo cards) →
settlement pathway + family (Graduate Route, PR, visas) → student reviews → live UK news → FAQ →
free consultation form → footer. Every section links to the form.

```
index.html                markup (built from scratchpad template; all landing.js hooks kept)
assets/css/atlas.css      tokens + shared components (form, dropdowns, map, FAQ, news, chat, footer)
assets/css/uk.css         the landing page layout
assets/js/landing.js      form, validation, /api/enquiry, map, shortlist, FAQ, news, Tutee AI
assets/js/reach.js        contact question, office hours, WhatsApp and Botim messages
assets/js/atlas.js        nation photo tabs, service "Read more", menu focus trap, dataLayer events
```

Motion (`assets/js/motion.js`, styles at the end of `uk.css`): hero entrance (the photo settles from a slow
zoom, then the headline and copy arrive); a living hero photo (slow drift and zoom, clouds
drifting across the sky, gold glints moving on the Thames, the lit facade and Big Ben's clock
glowing, a light beam passing every 16 s, scroll parallax; textures are generated, x-*.webp), the flag inside "UK" drifting; university marquee; staggered scroll
reveals; a progress bar that fills as the eight steps arrive; rising settlement steps; pointer
tilt and sheen on cards; image zoom on hover; button shine; curved edges on the dark sections; a
header that tucks away while reading. Reveals are CSS transitions with a once-a-second timer
fallback, so nothing stays hidden on slow devices; reduced motion turns it all off.

The 3D world source stays in `tools/world/` and the Atlas files in `_legacy/` for reference only.

## India and UAE versions (December 2026)

The home page has two versions, chosen by the visitor's country:

| Address | File | Who sees it |
|---|---|---|
| `/` | none | sends each visitor to one of the two below, by country |
| `/in` | `uk-india.html` | India and every other country |
| `/uae` | `uk-uae.html` | the UAE, and anyone who follows "See our UAE page" |

- **Editing:** change `index.html`, then run `node scripts/build-uae.mjs`. It writes `uk-india.html` and
  `uk-uae.html` from `index.html` and the list of UAE wordings in that script. Never edit those two by hand. If a
  sentence that has a UAE wording was changed, the script stops and names it. `--check` only reports
  whether both are up to date. After `scripts/build-static-html.mjs`, run this script as well.
- **Routing:** `_redirects`. UAE visitors who open `/` get
  `/uae`, everyone else `/in`. `/in` and `/uae` never redirect, wherever the visitor is, so they are safe to
  use in ads and shared links. There is no header switch. The menu and footer text links override the
  country for two hours (`nf_country` cookie, `flag.js`).
- **Shared pages:** `universities.html` serves both. `flag.js` sets `<html data-region>` from
  `?region=in|ae` in the link that opened it, else the version last seen, else the time zone; footer
  rows marked `data-only="in|ae"` follow it, and links go back to that home page.
- **Links to the directory** get `region` and the visit's campaign tags (utm, gclid) added by
  `initDirectoryLinks()` in `landing.js`, because it opens in a new tab, which starts with empty session
  storage. Never put contact details in an address.
- **Leads** say which office's page they came from: the form and the chat send `branch`, and the Lead
  Source column reads "UK Landing Page (Dubai)" or "(Chennai)". Both still go to the same inbox.
- **Study level and Start date** on the contact form are optional and sent as `study_level` and `intake`;
  the sheet shows them in the Course column.
- **Script text:** `landing.js` uses its `UAE` flag for the details sheet, Tutee AI and the page to return to.
- **Local test:** the `site-api-test` server follows the same rules; open `/?mock_country=AE`.

## New tabs (30 December 2026)

Every link to another page opens in a new tab, set by `assets/js/new-tab.js`; links within a page do not. A script that
goes to another page calls `tcOpenPage(address)`. Links within the site use `rel="opener"` so campaign tags carry over.

## Dropdowns (30 December 2026)

No list opens as the browser's own: `enhanceSelect` in `landing.js`, styled at the end of `uk.css` (home) and `atlas-directory.css` (directory).
The native `<select>` stays underneath and holds the value.

## How we and the visitor get in touch (30 December 2026)

All of it is in `assets/js/reach.js`.

- **The form asks "How should our counsellor reach you?"**: WhatsApp me or Direct Call, and Botim on the UAE page (added by
  `scripts/build-uae.mjs`). It is optional. The answer arrives in the sheet's **Preferred Call Time** column in those words.
- **"Direct Call" sends an ordinary lead** and is offered at any hour. Nothing rings, so someone has to watch the inbox.
- **Office hours** are `HOURS` at the top of the file: Monday to Saturday, 10 am to 7 pm, at both offices, each on its own
  clock. The thank-you panel says "call you shortly" in those hours, and otherwise when the office next opens. **Public
  holidays** go in `closed`, e.g. `['2027-01-26']`; without them it promises a call on a holiday.
- **WhatsApp and Botim open with a message already written:** country, shortlisted universities, study level, course, start
  date, where they live, and the enquiry reference once the form is sent. Never the name, phone number or email address.
- **Botim is for the UAE only.** `index.html` has none of it: `scripts/build-uae.mjs` adds the icon, contact link, footer row
  and button to `uk-uae.html`, and stops if Botim turns up in `index.html`. The directory and not-found pages serve both regions, so
  there `tc-footer.css` hides `[data-botim]` outside the UAE.
- **Botim has no link that opens a chat with a number or carries a message** (checked 30 Dec 2026 in its Android app), so the
  button copies the message and a card shows our number. On phones the card also offers **Save contact**
  (`assets/tutee-connect-dubai.vcf`: change the number there too). Nothing leads to Botim's website: only Android has an
  **Open Botim** button, which opens the app on its chat list (Google Play if it is not installed). A Botim **official account** does have a chat link, `https://botim.me/oa/chat/?oaid=…`: use it if we get one.

## What keeps the page at rest (December 2026)

- `motion.js` runs the loops the GPU cannot draw (glows, shadow rings, dashes: `LOOPS`) at 30 steps a
  second instead of on every refresh. Add a new `box-shadow`, `filter` or `stroke-dashoffset` loop there.
- `landing.js` switches ScrollTrigger off when nothing uses it, lets Lenis sleep while the page is
  still, and ends entrances left half-way in sections that are off screen (`settle()`).
- An animation must not start while a transition runs on the same property, or under an `!important`
  value of it: Chrome then never hands it to the GPU (see `is-settled` in `flag.js`, `.fx-glow` in `uk.css`).

- Phones: the universities list starts with only the rows `atlas.js` will leave showing (`.uni-start` in
  `uk.css`). If `LIMIT` in `atlas.js` changes, change the row counts there too.
- Fonts: the two main fonts are split into `-core` (English letters, digits, signs) and `-ext` (accented
  letters, fetched only when one is on the page). To change a font, replace both files.

## Phone layouts (December 2026)

Chosen by the client from three options per section. Only these parts were redesigned; every
other section keeps its earlier phone layout on purpose.

| Part | Layout | Where |
|---|---|---|
| Hero | full-screen poster, words and buttons at the bottom | `assets/css/mobile.css`, photo `assets/img/hero/parliament-phone.webp` (portrait cut of the same picture) |
| Why the UK | nation tabs, photo, three fact rows | `mobile.css` |
| Universities | region chips and a clean list; the whole row opens the details sheet | `mobile.css`, `atlas.js` "Universities on phones" |
| Student reviews | one large postcard, chosen by name or swipe; nothing moves by itself | `mobile.css`, `landing.js` `initReviewStage` |
| University page | option B "Explore by place": photo hero, nations, swipe rows and courses first; a tap or a search opens the list | `directory-phone.css`, `directory-phone.js` |
| Footer (all pages) | call and WhatsApp, 14 countries in two columns, then four folds | `tc-footer.css` "Phones", `assets/js/footer.js` |

- `mobile.css` loads with `media="(max-width: 759px)"`, so it cannot change larger screens.
- Why the UK and Settle in the UK are sized to fit one phone screen (`mobile.css`, last block); on short phones they run a
  little past it, so the nation photo and the level map keep a readable height.
- The service window ("Read more") is sized by `atlas.js` to the area the browser's toolbars leave free (`--sp-h`, never
  `100vh`). Swipe left or right for the next or previous service, down to close; the arrows and the cross do the same.
- UK study news is live only (`/api/news`); `NEGATIVE` in `netlify/functions/news.mjs` drops bad-news
  stories. `assets/data/news.json` is no longer read by the page.
- `footer.js` also puts the footer columns in the order the phone shows them, for screen readers.
- University page: `directory-phone.css` also loads only on phones. `.ux-list` on `<html>` switches from
  explore to the list; the list is still drawn by `universities.js` (through `window.TC_dir`), and the
  phone's Back button returns to explore. `?q=` links open the list directly.
- `tools/dev/mobile-options/` and `tools/dev/university-options/` are the pages of options the client
  chose from. They are not served online.

## "The Atlas": superseded 3D version (15 October 2026)

`index.html` was rebuilt from scratch as an editorial atlas of the visitor's own route to a UK
university. It replaces "The Flight" (dark teal night, amber, departures board, 2D globe), which
is backed up in `_legacy/flight-2026-10-15/`.

### Three directions considered

| | A. The Atlas (chosen) | B. Letter of Offer | C. Campus at Dusk |
|---|---|---|---|
| Idea | A paper relief model of the UK on a chalk table; the visitor's route is a red thread that arrives from the south-east and climbs a staircase to settlement | The page as an admissions dossier: an envelope opens, documents (offer, CAS, visa, eVisa) stack and flip in 3D | A walkable low-poly British campus at twilight; each building houses a service |
| Colour | Chalk paper, Oxford-navy ink, one signal red, brass markers | Ivory and maroon ink, gold foil | Indigo night, sodium-lamp gold |
| Composition | Asymmetric text column beside a persistent 3D world; editorial ledgers and indexes, not card grids | Centred document stacks, typographic letterheads | Full-screen scene, HUD overlays |
| Interaction | Scroll moves one camera; steps, cities, nations, services, visas and stories light their place on the map | Scroll flips pages | Free exploration |
| Risk | Light 3D must stay legible: solved with a paper wash behind the text column and on-demand rendering | Bureaucratic feel adds to visa anxiety | Game-like, heavy on phones, purple-blue cliché |

**Why A:** it explains the product (a route from your city to a UK degree and beyond) in the
first screen, carries every chapter with one object instead of decoration, is cheap enough for
phones (one scene, rendered only when something changes), and is the most different from the
previous dark design (light ground, new type voice, new composition, new interaction model).

### Identity

- **Colour tokens** (`assets/css/atlas.css` `:root`): chalk `#f3efe6`, chalk-2 `#e9e3d6`, paper
  `#fcfaf5`, ink `#0f1b2d`, ink-2 `#3a4558`, ink-3 `#5a6373`, night `#0e1828` (funding and footer),
  red `#c62a1f` (action and the route; white text 5.6:1), red-2 `#a5211a` (red text, 6.9:1 on chalk),
  red-on-night `#ff8f84`, brass `#b9842a` (markers), brass-ink `#855c16`, ok `#2c6a4c`, err `#b42318`,
  focus `#2350b8` (light) / `#9db8ff` (dark). The 3D materials use the same values.
- **Type:** Bricolage Grotesque at weight 300 for display with the payoff set at 720
  ("Plot your route to a **UK university.**"); Plus Jakarta Sans for text; small tracked capitals
  for labels. Quicksand is no longer used.
- **Shape:** crisp 2–8 px radii, hairline rules, ledgers and indexes instead of rounded cards.

### Chapters

| # | Section | Composition | In the 3D world |
|---|---|---|---|
| — | Start `#home` | Headline left, map legend (Admissions, Student visa, Funding, Settlement) | The UK relief model |
| 01 | The hard parts `#worries` | Sticky heading, four large statements each answered by a service | (solid chapter; world paused) |
| 02 | Your route `#journey` | Eight step cards on a timeline | The red thread draws to the step being read; its waypoint lights |
| 03 | Why the UK `#why-uk` | Text right; figures ledger; four-nation tabs with photographs | The chosen nation rises and tints |
| 04 | Universities `#universities` (`#welcome` inside) | City chips, list, details sheet, shortlist | Brass pins; clicking a pin label selects the city |
| 05 | What we do `#services` | Numbered index, Read more | The steps each service supports light up |
| 06 | Funding `#scholarships`, `#financial-aid` | Night ledger spread, lender logo wall | (solid chapter) |
| 07 | Settle `#relocate` | Four visas as a ledger; family panel | The staircase: Student visa → Graduate Route → Skilled Worker → ILR |
| 08 | Stories `#testimonials` | Postcards, text right | Each card lights its city |
| — | News, Questions `#uk-news`, `#faq` | Feed row; sticky FAQ | (solid) |
| 10 | Free evaluation `#contact` | Perks + contact options; route ticket + two-step form | Camera pulls back to the whole route |

Every word is in the HTML. `html.world-on` (decided before first paint in `flag.js`) switches the
layout to its two-column form; if WebGL is missing, the bundle fails, the context is lost, the
device is low-memory or Save-Data is on, the page uses its 2D layout (still poster in the hero,
SVG map in Universities). Reduced motion: no Lenis, the camera cuts instead of gliding.
Test the fallback with `index.html?noworld`.

### Per-chapter scenes (16 October 2026)

The 3D world is no longer one UK model seen from new angles: each chapter has its own scene,
built from primitives and procedural textures (`tools/world/src/scenes.js`, `textures.js`,
`kit.js`), lit with image-based lighting and soft shadows. The camera cuts between scenes
behind a short fade.

| Chapter | Scene | Reacts to |
|---|---|---|
| Start | planning desk: printed map of the British Isles, compass, passport, mug | — |
| The hard parts | four plinths: coins, paperwork + wax seal, interview microphone, suitcase | the worry being read rises |
| Your route | textured globe with clouds and atmosphere; a plane flies India → UK | each step moves the plane |
| Why the UK | relief map: clock tower, castle on rock, Welsh castle, basalt columns | nation tabs raise that nation |
| Universities | college quad, gate tower banner and flags | city chip renames the banner |
| What we do | felt workbench with one object per service | the service being read lifts |
| Funding | banking hall at dusk, lectern with scholarship scrolls, coins | each scholarship unrolls |
| Settle | stone steps with red carpet up to coloured terraced houses | the graduate climbs per visa |
| Stories | pillar box with postcards from each student's city | the story read comes forward |
| Free evaluation | the desk with the route ticket, open passport, desk globe | — |

Page textures (paper grain, mottling, woven night finish) are inline SVG noise in
`atlas.css`; each chapter has an accent colour (`--accent`), and the wash behind the text takes
its tint from the current scene's sky. Bundle: ~169 KB gzip.

### Files

```
index.html                 markup (all ids, form fields and data-* hooks landing.js needs)
assets/css/atlas.css       the whole Atlas stylesheet: tokens, chapters, generated components
assets/js/atlas.js         presentation: scroll → camera, chapter links, Read more, nation tabs,
                           contents focus trap, dataLayer events (no analytics is loaded)
assets/js/world.js         the 3D world, built from tools/world (three.js r186), ~150 KB gzip,
                           loaded after the page is idle
assets/js/landing.js       functional core, unchanged in behaviour (only confetti colours)
assets/js/flag.js          + the world-on decision before first paint
assets/img/atlas/          hero posters (stills rendered from the world itself)
assets/css/atlas-directory.css  maps universities.html onto the Atlas tokens and type
tools/world/               dev-only build: src/world.js, src/geo.js, build.mjs, preview.html
```

Rebuild the world after editing `tools/world/src`: `cd tools/world && npm install && npm run build`.
`tools/` (including `node_modules`) is not needed on the server; exclude it from deploy uploads.

### Tested (15 October 2026)

Playwright (headless Chrome) and Chrome DevTools against a local server that runs the real
`netlify/functions/enquiry.mjs` with a local mock Apps Script (no production lead created):
- Form: empty/invalid errors, phone length, email typo suggestion, step 2, shortlist carried from
  the map, success only after the server confirms, honest error with input kept when the upstream
  fails, one request on double-click; server rejects bad names, honeypot and dead mail domains.
- Lighthouse (accessibility / best practices / SEO): home 100/100/100 on desktop and mobile;
  universities.html 100/96/100 on mobile (the 96 is the existing Supabase DNS failure, which
  falls back to the bundled data).
- Keyboard: skip link first, Contents opens/closes with focus moved and returned and Tab trapped,
  nation tabs with arrow keys, visible 3px focus ring; Tutee AI answers from page content.
- Performance: LCP 318 ms desktop; 1.9 s on a phone at 4× CPU + Slow 4G (gzip); CLS 0.00;
  scrolling all 3D chapters p95 10.2 ms (1×) and 29.9 ms (4× CPU) on integrated AMD graphics.
- Fallbacks forced: bundle blocked, WebGL unavailable, `?noworld`, reduced motion.
- Viewports: 360, 390, 768, 844×390, 1024, 1280, 1440, 1920, 2560×1080; no horizontal overflow.

## "The Flight" (15 October 2026, superseded by the Atlas; backup in `_legacy/flight-2026-10-15/`)

A dark night-to-dawn journey with a departures board, a Canvas 2D globe and pinned chapters.

## Earlier October 2026 redesign of `index.html` (superseded; kept for history)

The home page was rebuilt from scratch as a lead-generation page. All copy from the previous
version is kept; the original markup is backed up at `_legacy/index.original.html` (git-ignored).
The old `main.css` / `main.js` are no longer used by either page and were moved to `_legacy/`.

```
index.html                      the landing page (hand-written, semantic HTML)
assets/css/landing.css          its stylesheet — tokens at the top (:root)
assets/js/landing.js            its behaviour — one init function per component
assets/vendor/gsap/             GSAP 3.15.0 + ScrollTrigger, SplitText, DrawSVG, MotionPath, Flip
assets/vendor/lenis/            Lenis 1.3.26 smooth scroll
assets/vendor/LICENSES.md       versions, licences, how to update
```

Libraries are self-hosted (not CDN) because the CSP is `script-src 'self'`. React Bits effects
are re-implemented in vanilla JS (React Bits ships React components and this site has no
React/build step) — see the "after React Bits <Name>" comments in `landing.js`.

**Device strategy.** CSS always holds each section's finished, readable state; GSAP only
animates *from* elsewhere. `gsap.matchMedia` gives pinned effects (welcome zoom, horizontal
services) only to screens ≥1024 wide and ≥600 tall; smaller or short screens get native swipe
and simple reveals; `prefers-reduced-motion` gets a static page with no Lenis. Lenis smooths
the mouse wheel only (touch scroll stays native). The WebGL aurora renders at ½ resolution
(⅓ on phones) and pauses off-screen / in background tabs; a CSS gradient is the fallback.
Display type is sized with `min(vw, vh)` so 4:3, 16:10, 16:9, 21:9 and short laptop screens
all fit. Verified with no horizontal overflow and no console errors at 390×844, 768×1024,
1024×768, 1366×768, 1280×800, 1920×1080 and 2560×1080, plus reduced motion.

Every section ends in a route to `#contact`, and context collected on the way is submitted
with the lead as extra fields (the Netlify function forwards unknown fields as email rows):

| Component | Sends |
|---|---|
| Hero booking bar (level / intake / funding) and step 1 of the form | `study_level`, `intake`, `funding` |
| UK map hearts (+ `selectedUniversity` from the directory) | `shortlist` |
| Any `[data-goto]` link with `data-intent`, or the "I need help with" dropdown | `destination` = `UK – <interest>` |

Every section has its own layout and interaction:

| Section | Layout / interaction |
|---|---|
| Hero | full-bleed Oxford photo (pointer + scroll parallax), white headline with highlighter swipe, *RotatingText*, *BlurText*, floating highlight cards, a travel-style booking bar (level / intake / funding dropdowns) that sends visitors to step 2 of the enquiry, and a stats row |
| Welcome | pinned: Oxford photo zooms from framed card to full bleed, counters (*CountUp*) |
| Journey | central spine fills on scroll with a plane riding the tip; steps alternate left/right in three phases |
| Ticker | always glides gently; scrolling speeds it up and flips direction (*ScrollVelocity*); pauses on hover |
| Why UK | library photo background (clipped, no edges on parallax), heading + copy row, four aligned stat tiles with icons (*SpotlightCard*), feature pills |
| Services | pinned horizontal track (no visible scrollbar/progress bar); a card expands into its detail panel with GSAP Flip |
| Universities | coastline draws, pins pop in, city card → heart to shortlist |
| Scholarships | intro + expanding panels: hover/focus/tap widens a panel to show its detail, the others collapse to vertical labels (stacked on phones) |
| Loans | animated *GradientText*, *ScrollReveal*, lender *LogoLoop* |
| Settle | compact: four-step visa ladder (swipeable row on phones), proof cards and a family card (MRes and PhD students relocating with their families) |
| Testimonials | "wall of love": two columns of quote cards drift past each other (rows on phones); pauses on hover/focus, off-screen and via a Pause button; a still grid with reduced motion |
| FAQs | centred: search, segmented topic tabs with a sliding pill, icon + tag accordion with an "ask about this" link per answer, "still have a question?" banner; filters never open answers |
| Contact | no contact details by design: a large boarding pass whose stub fills in live (name, level, intake, funding, topic) beside the two-step form; four "what you get" perks underneath; DrawSVG check + confetti on success |
| Footer | light: "Ready for take-off?" CTA, Explore, Destinations chips, Talk-to-us (WhatsApp/Call/Email/Website, all white tiles with maroon icons) |

Contact details everywhere: +91 73583 64959 (call & WhatsApp), info@tuteeconnect.com,
www.tuteeconnect.com. **Footer destination chips**: all 14 link to their own country site (the same
list is in `index.html`, `universities.html` and `404.html`).

**universities.html** was redesigned to match: dark search hero, sticky nation/type filters and
sort, animated (GSAP Flip) result grid of the 499 institutions, 24 at a time, with a shortlist
heart on each card. Hearted institutions fill a tray. **The page has no form of its own**: every
"apply" / "free evaluation" link sends the visitor to the consultation form on the home page
(`index.html#contact`), carrying the shortlist and topic with them (`handOffToHome()` in
`landing.js`: saved in `localStorage` as `tcHandoff`, or passed as `?handoff=` when storage is
blocked; the home page reads it in `initForm()` and `arriveAtForm()` lands on the form once the
layout settles). All of its `#contact` links point at `./index.html#contact`. It uses
`landing.css`, `landing.js` and
`assets/js/universities.js`. The
`offerRate` placeholder is not displayed. The old page is backed up at
`_legacy/universities.original.html`.

**Performance.** Stress-tested with headless Edge over CDP (load metrics plus frame timing while the
whole page is scrolled with real wheel/touch gestures) at 2560x1080, 1920x1080, 1440x900, 1366x768,
1024x768, 768x1024 and 390x844 with 2–4x CPU throttling and simulated slow 4G. What keeps it fast:
- Photos are responsive WebP in `<picture>` (640/960/1400w in `assets/img/opt/`, JPEG fallback); the
  hero is preloaded with `imagesrcset`. Logo/icon are resized copies (the old 1000px icon was 186 KB).
  A phone downloads ~460 KB in total.
- `assets/js/flag.js` (tiny, in `<head>`) sets `.js` before the first paint and holds the hero copy
  for at most 0.6 s so it never flashes before its entrance animation.
- `landing.js` boots in two phases: the first screen before the first paint, everything else one
  init per task afterwards; heading splits run in ~8 ms idle chunks. No long task blocks input.
- Nothing reads layout inside scroll handlers (page height, ticker width, journey line are cached;
  the mobile CTA uses an IntersectionObserver). Infinite CSS animations use transform/opacity only
  and pause while their section is off screen (`.is-off`). Touch devices drop backdrop blur.
- Quicksand is one variable-font face per subset (weights 300–800) with the Latin file preloaded.
If you add an effect, keep it to `transform`/`opacity`, and avoid reading `offsetHeight`,
`scrollWidth` or `getBoundingClientRect()` per frame.

**University details.** Opening a university (map list on the home page, any card on
universities.html) shows a details sheet (side panel; bottom sheet on phones): rank (only when
`ranked`), type, city/nation, what it's known for, how we help, a shortlist toggle, the live shortlist
with remove buttons, and "Get free guidance / Apply with my shortlist", which jumps to the form.
Every heart goes through `setShort()` in `landing.js` (exposed as `TC.setShort` / `TC.onShortlist`),
so the map, directory cards, tray, sheet, form chips and the boarding-pass "Shortlist" line stay in
sync, and the list is submitted with the lead as `shortlist`. The map's names and ranks match
`universities-data.js`.

**Dropdowns.** Every `<select>` on both pages (hero, form, country code, directory sort) is upgraded by
`initDropdowns()` in `landing.js` to a custom listbox: animated panel, check mark on the chosen option,
search box for long lists (country codes), full keyboard support. The native select stays in the
form as the value, so validation and submission are unchanged. Add `data-native` to opt out.

Global: Lenis smooth scroll, scroll progress bar, *ClickSpark* bursts, custom cursor
(fine pointers only), circular-reveal menu, back-to-top ring, mobile sticky CTA, WhatsApp,
Tutee AI chat.

**Tutee AI** (`initChat()` in `landing.js`) answers from this page's own content and never asks
for personal details. It tries, in order: a named university or "universities in <place>" /
"best for <subject>" (same data as the map and directory; the full 499 on universities.html);
curated answers (`KB`), each written from the page copy and tied to its section for a "Show me"
button; then a search of the page text itself (FAQs, service details, steps, cards). When a
question asks for figures the page deliberately leaves out (fees, scores, deadlines, work hours)
it answers what the page says and adds that an advisor confirms the exact details. Only when
nothing on the page matches does it suggest messaging an advisor or booking the free
consultation. **When you change page copy, update the matching `KB` entry too.** For testing,
`TC_ask('question')` in the console returns the answer it would give.
The UK map outline is drawn from approximate coastline coordinates in `landing.js` (`GB`, `NI`)
— stylised, not survey-accurate.

**No monetary values appear anywhere on the page** (no fees, wages, currency amounts,
ROI or calculators) — costs are discussed by counsellors. Keep it that way when editing copy.
Sections are deliberately compact: `--sec-pad` in `landing.css` sets the vertical rhythm.
The phone country code defaults to IN (+91), and to UAE (+971) on `uk-uae.html`.

## Files

```
Start Local Server.command      double-click to preview locally (macOS)
serve.py                        the preview server it runs
index.html                      home page (see redesign notes above)
universities.html               UK university directory
assets/css/landing.css          index.html styles
assets/js/landing.js            index.html behaviour
assets/css/quicksand.css        webfont declarations
assets/fonts/*.woff2            Quicksand
assets/js/universities.js       universities.html directory (filters, Flip grid, shortlist)
assets/js/services-data.js      the 9 service tabs: title, tagline, body copy, icon
assets/js/universities-data.js  499 UK institutions (universities, colleges, specialist providers)
assets/img/...                  logos, photos, lender logos
netlify/functions/enquiry.mjs   /api/enquiry: forwards leads to the Website Leads Apps Script
```

No build step and no dependencies — open `index.html` or drop the folder on any static host.

## How it was built

The reference is a React SPA. Its rendered DOM was captured, so the markup and every Tailwind
class is byte-identical to the original; only text nodes and a handful of `src`/`href`/`value`
attributes were changed. The stylesheet is the reference's own compiled CSS, which guarantees
every class in the HTML resolves to the same rule it did on the original site.

React's interactivity was reimplemented in `assets/js/main.js`. Elements are addressed by
`data-*` hooks so no class had to change:

| Behaviour | Notes |
|---|---|
| Scroll reveal | `IntersectionObserver`, threshold 0.1, adds `.active` then unobserves — same as the reference |
| Sticky header | condenses past 50px |
| Mobile nav drawer | slide-up sheet, body scroll lock, Esc to close |
| Services (desktop) | 9 tab cards drive the detail panel + progress dots |
| Services (mobile) | bottom sheet with prev/next, dots, swipe, Esc |
| Universities / testimonials carousels | mobile snap scroll, dots synced by observer (threshold 0.6, 50 ms debounce) |
| FAQ | single-open accordion, separate desktop and mobile presentations |
| Lead forms | POST to our own `/api/enquiry` serverless function, which adds the lead to the "UK Leads" tab of the Website Leads sheet and emails business@tuteeconnect.com (see `apps-script/README.md`); live email + phone validation, "Form completed" panel remembered for 30 days |
| AI counsellor panel | the page-grounded Tutee AI described above; "Request a callback" collects name, phone and email and sends them to `/api/enquiry` |
| Directory | live search, load-more in 20s, multi-select, sticky selection bar, application modal |
| Marquee / float / ping / bounce | pure CSS, unchanged from the reference |

## Things to review before launch

1. **The directory holds 499 real institutions — but two fields need your attention.**

   Every name, city, nation, type and Russell Group flag is real, compiled from the Office for
   Students register API, postcodes.io (for towns/nations) and Wikipedia's per-nation lists. It
   spans England 420, Scotland 44, Wales 21, N. Ireland 14 — and by type: 196 colleges,
   105 public universities, 93 specialist providers, 81 private providers, 24 Russell Group.

   - **`offerRate` is an illustrative placeholder.** UK institutions don't publish comparable
     acceptance rates, so all 499 percentages are made up for layout purposes. Replace them with
     verified UCAS/HESA/institutional data, or delete the field and its two render sites in
     `main.js`. They look real enough to pass review unnoticed, which is exactly the risk.
   - **`rank` is only meaningful for the first 145.** Those reflect a general reputational blend of
     the usual league tables. Beyond that, entries are ordered alphabetically within type tiers and
     carry no ranking meaning — national league tables rank universities, not HE colleges. The
     `ranked` boolean encodes this, and the UI shows `#N` only when it's true and a dash otherwise,
     with a line of copy on the page explaining why. Don't relabel that column as a published
     ranking.

   There is no 500th entry, and that's deliberate: 499 is where the verifiable sources ran out.
   The USA site this was cloned from claimed "5000 schools" by generating fake institutions
   ("Bristol State University", "Concord State University - Clinton"). Padding a directory that
   students use to choose where to apply is worse than a shorter honest one.

2. **Photos.** All four photos in `assets/img/photos/` are UK-specific and sourced from Wikimedia
   Commons under CC0 or CC-BY — see `assets/img/photos/CREDITS.md` for file pages, photographers
   and licences:
   - `students-campus.jpg` — Radcliffe Camera, Oxford (Julian Herzog, **CC BY 4.0**) — hero
   - `team-working.jpg` — John Rylands Library, Manchester (Michael D Beckwith, CC0) — `#relocate`
   - `family.jpg` — Notting Hill, London (Bex Walton, **CC BY 2.0**) — `#relocate`
   - `uk-city.jpg` — City of London (CC0) — `#universities`

   The two CC-BY attributions **are already satisfied**: a credit line renders in the footer of
   both pages (desktop and mobile variants), marked `data-photo-credit` in the markup. If you
   swap any photo, update both `CREDITS.md` and that footer line.

   None of the four contains people — good, appropriately-licensed photos of identifiable people
   are scarce on Commons (nearly all are CC-BY-SA), so recognisable British places were the better
   trade. If you want people in the hero, buy a stock licence and drop the file in.

3. **Immigration facts** reflect the rules as written in 2026: two-year Graduate Route (three
   after a PhD), Student dependants limited to postgraduate research and government-sponsored
   courses, ILR after five years, 20 hours a week term-time work. Re-check against GOV.UK before
   publishing, as these change.

4. **Lender logos** are the Indian banks from the USA site (ICICI, HDFC Credila, Avanse, Prodigy,
   MPOWER, …). Correct for the same audience, but confirm each partner covers UK study loans.

5. **`animate-fade-in`** appears in the markup but has no keyframes — that is true of the
   reference site too, so the class is inert on both. Add a rule if you want the fade.

6. **Two deliberate divergences from the reference**, both fixing dead UI rather than restyling:
   - Several section CTAs (`Evaluate Scholarship Profile`, `Check Loan Eligibility`,
     `Calculate Your UK ROI`, `Get Family Visa Help`), the footer logo/chevron scroll-to-top
     controls, and the directory's `Search` button had no handler at all. They are wired now; the
     builder asserts the expected count per label, so a copy change fails the build instead of
     silently producing a dead button.
   - **`cursor-pointer` is applied to every interactive button.** Browsers give `<button>` a
     `default` cursor and the reference never overrode it, so 57 of 66 buttons offered no hover
     affordance. This is the one intentional visual change — it affects the cursor only, nothing
     else. `verify_site.py` checks both properties and will fail on any button lacking a handler.

7. **Enquiry email.** The form and the chat post to our own Netlify function at `/api/enquiry`
   (`netlify/functions/enquiry.mjs`), which forwards each lead to the shared Website Leads Apps
   Script: a row in the "UK Leads" tab and an email to **business@tuteeconnect.com**. The script
   URL and this site's token are Netlify environment variables, so nothing secret is in the page.
   On a purely static host `/api/enquiry` 404s and the form shows its error message. Setup and env
   vars: `apps-script/README.md`.

## Running it locally

### Easiest: double-click `Start Local Server.command`

It opens a Terminal window, starts the server in this folder and launches your browser. Leave the
window open while you browse; close it (or press Ctrl+C) to stop. Nothing to install.

macOS may warn the first time because the file came from another machine — right-click it and
choose **Open**, then **Open** again. After that, double-clicking works.

### Or from a terminal

```bash
python3 serve.py
```

Then open <http://localhost:8000/>. Both routes use the same script, which:

- serves from the folder `serve.py` lives in, so your working directory doesn't matter
- binds **dual-stack**, so `localhost`, `127.0.0.1` and `[::1]` all work
- **moves to the next free port** (8001, 8002, …) if 8000 is taken, and tells you which it used
- sends no-cache headers, so a reload always shows your latest edit
- opens your browser automatically

Pass a port to override: `python3 serve.py 3000`.

Why not plain `python3 -m http.server`? It binds IPv4 only, and on macOS `localhost` resolves to
`::1` first — so some browsers simply fail to connect. It also dies with "Address already in use"
rather than picking another port. Those are the two usual reasons a local preview looks broken.

### Or open the file directly, with no server

Double-click `index.html`, or `open index.html`. Every path is relative so this works fine. The one
difference: `/api/enquiry` does not exist without a server, so form submissions fail —
so test **real form submissions over the server**, not by double-clicking.

### Deploying

There's no build step. Upload the folder as-is to Netlify, Vercel, Cloudflare Pages, S3 or any
static host — `index.html` at the root. `serve.py`, `Start Local Server.command` and
`README.md` are development-only and can be left out of the upload.

## Student reviews

The `#testimonials` postcards quote six genuine 5-star Google reviews from Tutee Connect's
Google Business listing, each about a UK move, word for word (spelling as written, "…" marks
a cut), each linked to the listing. All 99 reviews were checked on 19 December 2026; the
badge figure ("4.8", "99 Google reviews") is typed in by hand, so update it when the score
changes. The section and its menu links no longer carry `data-placeholder-content`.

- Best practice is still to ask each reviewer before featuring their words on the page.
- Do not add `Review` or `AggregateRating` structured data for these reviews (Google treats
  reviews a business shows about itself as self-serving).

## Analytics (off until configured)

`assets/js/analytics.js` loads GA4 only after the visitor accepts the consent banner, and
only once `GA_ID` is set. Before switching it on:

1. Create one GA4 property for all six sites and paste its measurement ID into `GA_ID`
   (the same file on every site; `data-country` tells the destinations apart).
2. Allow `https://www.googletagmanager.com` in `script-src` and
   `https://*.google-analytics.com https://*.analytics.google.com` in `connect-src` in `netlify.toml`.
3. Update the privacy policy to name Google Analytics, what it collects and how to withdraw consent.
4. Check in GA4 DebugView that `generate_lead` fires once per successful enquiry and never on a failed one.
