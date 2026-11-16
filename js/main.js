/**
 * BELLADONNA — application bootstrap
 * Order matters: chrome + router first so the site is fully rendered
 * *behind* the intro, then the intro hands over with a smooth reveal.
 * The theme is a single endless night — dark, always.
 */
import { initRouter } from './core/router.js';
import { renderChrome } from './components/chrome.js';
import { mountPalette } from './components/commandPalette.js';
import { runIntro } from './intro/intro.js';
import * as Home from './views/home.js';
import * as Article from './views/article.js';
import * as Library from './views/library.js';
import * as Studio from './views/studio.js';
import * as NotFound from './views/notFound.js';

/* Signals the inline fallback-check in index.html that modules booted. */
window.__BellaBooted = true;

const routes = [
  { pattern: /^\/article\/([\w-]+)$/, view: (ctx) => Article.render(ctx) },
  { pattern: /^\/library\/?$/, view: (ctx) => Library.render(ctx) },
  { pattern: /^\/studio(\/new|\/edit(\/[\w-]+)?)?\/?$/, view: (ctx) => Studio.render(ctx) },
  { pattern: /^\/?$/, view: (ctx) => Home.render(ctx) },
  { pattern: /.*/, view: (ctx) => NotFound.render(ctx) }, // fallback → 404
];

async function boot() {
  const app = document.getElementById('app');

  renderChrome(app);
  mountPalette();
  initRouter(document.getElementById('main'), routes);

  /* Skip-link must not touch the hash (the router owns it). */
  document.querySelector('.skip-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  });

  /* Warm the display fonts while the intro draws its first strokes,
     so the gothic wordmark never swaps mid-animation. */
  let fontsWarm = Promise.resolve();
  if ('fonts' in document) {
    fontsWarm = Promise.race([
      Promise.all([
        document.fonts.load('500 40px "Grenze Gotisch"'),
        document.fonts.load('500 40px "Cormorant Garamond"'),
      ]).catch(() => {}),
      new Promise((r) => setTimeout(r, 1600)),
    ]);
  }
  await fontsWarm;

  await runIntro(document.getElementById('intro-mount'));

  app.removeAttribute('aria-hidden');
  document.body.classList.add('app-revealed');
  document.getElementById('intro-mount')?.remove();
}

boot();
