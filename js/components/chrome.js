/**
 * BELLADONNA — site chrome: fixed header + footer
 */
import { BRAND, TAGLINE, ESTABLISHED } from '../config.js';
import { el, bus } from '../core/utils.js';
import { openPalette } from './commandPalette.js';

/* The belladonna mark — cropped from the landing GIF's own final frame */
export function brandMark(cls = 'brand-mark') {
  return `<img class="${cls}" src="assets/flower.png" alt="" aria-hidden="true" draggable="false" />`;
}

function iconSearch() {
  return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>`;
}

const NAV_LINKS = [
  { href: '#/', match: /^\/(article)?$/, label: 'Journal' },
  { href: '#/library', match: /^\/library/, label: 'Library' },
  { href: '#/studio', match: /^\/studio/, label: 'Studio' },
];

function renderHeader() {
  const nav = el('nav', { class: 'main-nav', 'aria-label': 'Primary' },
    ...NAV_LINKS.map((link) =>
      el('a', { href: link.href, 'data-nav': link.label.toLowerCase() }, link.label),
    ),
  );

  const searchBtn = el('button', {
    class: 'search-trigger',
    type: 'button',
    'aria-label': 'Search articles (Ctrl+K)',
    onclick: () => openPalette(),
  },
    el('span', { style: { display: 'inline-grid', placeItems: 'center' }, html: iconSearch() }),
    el('span', { class: 'search-label' }, 'Search'),
    el('kbd', {}, 'Ctrl K'),
  );

  /* The identity is one endless night — no theme toggle by design. */

  const burger = el('button', {
    class: 'burger',
    type: 'button',
    'aria-label': 'Toggle navigation menu',
    'aria-expanded': 'false',
    onclick: () => {
      const open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', String(open));
    },
  },
    el('span'), el('span'), el('span'),
  );

  const bar = el('header', { class: 'app-bar', id: 'site-header' },
    el('div', { class: 'app-bar-inner' },
      el('a', { class: 'brand', href: '#/', 'aria-label': `${BRAND} — home` },
        el('span', { html: brandMark() }),
        el('span', { class: 'brand-name' }, BRAND),
      ),
      nav,
      el('div', { class: 'bar-actions' }, searchBtn, burger),
    ),
  );

  // Active link + scrolled shadow
  const setActive = (path) => {
    nav.querySelectorAll('a').forEach((a) => {
      const link = NAV_LINKS.find((l) => l.label.toLowerCase() === a.dataset.nav);
      if (link && link.match.test(path)) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  bus.on('route:changed', ({ path }) => { setActive(path); document.body.classList.remove('nav-open'); });

  let lastY = 0;
  const onScroll = () => {
    bar.classList.toggle('is-scrolled', window.scrollY > 12);
    lastY = window.scrollY;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return bar;
}

function renderFooter() {
  return el('footer', { class: 'app-foot' },
    el('div', { class: 'foot-grid' },
      el('div', { class: 'foot-brand' },
        el('a', { class: 'brand', href: '#/' },
          el('span', { html: brandMark() }),
          el('span', { class: 'brand-name' }, BRAND),
        ),
        el('p', { class: 'foot-blurb' }, `${TAGLINE}. A journal of botany, poison, prose and the pleasure of taking your time.`),
      ),
      el('div', { class: 'foot-col' },
        el('h3', {}, 'Explore'),
        el('ul', {},
          el('li', {}, el('a', { href: '#/' }, 'The Journal')),
          el('li', {}, el('a', { href: '#/library' }, 'My Library')),
          el('li', {}, el('a', { href: '#/studio' }, 'The Studio')),
          el('li', {}, el('a', { href: '#/article/folklore-of-the-forest-floor' }, 'From the Archive')),
        ),
      ),
      el('div', { class: 'foot-col' },
        el('h3', {}, 'The Garden'),
        el('ul', {},
          el('li', {}, el('a', { href: '#/article/the-queen-of-poisons' }, 'On Belladonna')),
          el('li', {}, el('a', { href: '#/article/a-field-guide-to-beautiful-hazards' }, 'Beautiful Hazards')),
          el('li', {}, el('a', { href: '#/article/reading-in-the-dark' }, 'Slow Reading')),
        ),
      ),
    ),
    el('div', { class: 'foot-bottom' },
      el('div', { class: 'foot-bottom-inner' },
        el('span', {}, `© ${ESTABLISHED} — ${BRAND}. Grown in the dark garden, not generated.`),
        el('span', { class: 'foot-rose', 'aria-hidden': 'true' }, '❦'),
        el('span', {}, 'Handle with care — some pages intoxicate.'),
      ),
    ),
  );
}

export function renderChrome(host) {
  host.prepend(renderHeader());   // header first…
  host.append(renderFooter());    // …footer after <main>
}
