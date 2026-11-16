# BELLADONNA

*A dark-botanical editorial platform — where stories take root, and some of them bite.*

Pure front-end. No build step, no framework, no backend — vanilla ES modules, hand-crafted SVG, and CSS. Open it with any static server and it just works.

---

## Run it

**Just open `index.html` — double-click works.** The app ships as a single classic script (`js/app.js`), so no server is required. Serving it over HTTP works exactly the same:

```bash
npx serve .        # optional
```

### After editing anything in `js/`

The source of truth is the ES-module tree under `js/`. Rebuild the bundle (and the play-once GIF) with:

```bash
node tools/build.mjs
```

Zero dependencies — plain Node. It topologically bundles the modules into `js/app.js` and rewrites `assets/belladonna-once.gif` (the landing GIF with its loop extension stripped, so it plays once and rests on its final frame).

## What's inside

| Area | Details |
|---|---|
| **Landing intro** | The reference GIF blooms **large at the exact centre** — edges dissolve into the dark background, it **plays once and freezes on its final frame** (loop extension stripped at build). Then the violet glow rises and the **BELLADONNA** wordmark (Grenze Gotisch — gothic, but readable) fades in beneath, framed by hand-drawn thorn branches and crimson roses. Skippable (click / Enter / Esc), shortens on repeat visits, respects `prefers-reduced-motion`. |
| **Journal (home)** | Featured essay hero — the belladonna GIF plate, edges dissolved into the page — plus category filters, quote interlude, archive. |
| **Reader** | Drop caps, pull quotes, sticky TOC with scrollspy, reading-progress bar, font-size control, resume-where-you-left-off, appreciate / keep / share. |
| **Library** | Bookmarks, in-progress (auto-tracked), finished, and reading stats. |
| **Studio** | Full article management: draft → schedule → publish, live-preview editor with mini-markup, procedural cover plates, view counts. |
| **Command palette** | `Ctrl/⌘ + K` — fuzzy search articles + quick actions. |
| **Themes** | Dark (default) & light, persisted, no flash on reload. |

## Project structure

```
├── index.html              shell — loads js/app.js (works from file:// too)
├── assets/
│   ├── belladonna.gif          the original looping GIF (keep as master)
│   ├── belladonna-once.gif     generated: same GIF, plays once (build output)
│   └── flower.png              the brand mark & favicon — cropped from the GIF's final frame
├── tools/build.mjs          bundle + once-GIF generator — node tools/build.mjs
├── css/
│   ├── tokens.css          palette / typography / motion (dark + light)
│   ├── base.css            reset, utilities, grain, reveals
│   ├── layout.css          header / footer / shell
│   ├── components.css      buttons, cards, palette, modals, toasts…
│   ├── views.css           home / reader / library / studio
│   └── intro.css           landing animation (self-contained)
└── js/
    ├── main.js             bootstrap order: theme → chrome → router → intro
    ├── config.js           BRAND / TAGLINE — change the name in one place
    ├── core/               utils, store (localStorage), router, theme,
    │                       markup (mini-markup), ui (toasts & modals)
    ├── components/         chrome, cards, coverArt (procedural SVG), palette
    ├── data/articles.js    the journal's eight seed essays
    ├── views/              home, article, library, studio, notFound
    └── intro/              wordmark.js (thorn garland SVG) + intro.js
                            (controller) — the whole landing animation
    └── app.js              generated single-file bundle (what index.html loads)
```

### The intro is a module

Everything for the landing lives in `js/intro/` + `css/intro.css`. Remove the `runIntro(...)` call in `js/main.js` (then rebuild) and the site boots straight to the journal. Timings live in the `PHASES` object in `js/intro/intro.js`; the garland drawing is pure CSS (`stroke-dashoffset` with `pathLength="1"` normalization). The GIF is a plain `<img>` with a radial mask that melts its edges into the page — swap `assets/belladonna.gif` (master) and re-run the build to change the centrepiece.

### Customizing

- **Brand name** — `BRAND` in `js/config.js` (flows into the wordmark, titles, footer).
- **Palette** — `css/tokens.css`; both themes are defined there.
- **Wordmark font** — `--font-gothic` in `css/tokens.css` (currently Pinyon Script) + the Google Fonts link in `index.html`.
- **Content** — `js/data/articles.js`; the Studio writes to the same shape in `localStorage`.
- **Reset everything** — clear the site's localStorage (keys under `bella:v1:`).
- **Any change under `js/`** — run `node tools/build.mjs` afterwards.

### Article mini-markup

```
## Heading        ### Sub-heading
> Pull quote
**bold**  *italic*  `code`
- list item
---               (fleuron divider)
```

## Notes

- All state (bookmarks, progress, drafts) is local to the browser — deliberately. No accounts, no cloud.
- Cover art is generated deterministically from each article's slug — zero image assets ship with the app.
- Typography: Cormorant Garamond (display), EB Garamond (reading), Manrope (UI), Pinyon Script (the brand wordmark — flowing copperplate calligraphy).
