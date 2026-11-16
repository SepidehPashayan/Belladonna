/**
 * BELLADONNA — Home / Journal feed
 */
import { el, fmtDate, readMinutes, bus } from '../core/utils.js';
import { getFeedArticles, library } from '../core/store.js';
import { CATEGORIES, FEATURED_SLUG, INTERLUDE } from '../data/articles.js';
import { articleCard, observeReveals, emptyState } from '../components/cards.js';
import { coverSVG } from '../components/coverArt.js';
import { BRAND, TAGLINE } from '../config.js';

export function render() {
  const feed = getFeedArticles();
  const featured = feed.find((a) => a.slug === FEATURED_SLUG) || feed[0];
  const lib = library.get();

  /* ---- Hero: everything centred, the GIF plate at the heart ---- */
  const hero = el('section', { class: 'hero', 'aria-label': 'Featured essay' },
    el('div', { class: 'hero-inner container' },
      el('a', {
        class: 'hero-art',
        href: `#/article/${featured.slug}`,
        'aria-label': `Open featured article: ${featured.title}`,
      },
        el('img', {
          class: 'hero-plate',
          src: 'assets/belladonna-once.gif',
          onerror: (e) => { e.currentTarget.src = 'assets/belladonna.gif'; },
          alt: '',
          'aria-hidden': 'true',
        }),
      ),
      el('div', { class: 'hero-copy' },
        el('div', { class: 'hero-brand', 'aria-label': BRAND },
          BRAND,
        ),
        el('span', { class: 'hero-issue' },
          el('span', { class: 'live', 'aria-hidden': 'true' }),
          'Issue I — The Nightshade Papers',
        ),
        el('h1', { class: 'hero-title' },
          'Where stories take ', el('em', {}, 'root'),
          ' — and some of them ',
          el('em', {}, 'bite'),
          '.',
        ),
        el('p', { class: 'hero-excerpt' },
          `${BRAND} is ${TAGLINE.toLowerCase()}: long-form essays on botany, poison, folklore and the craft of paying attention. Featured this week — ${featured.title.replace(/^The Queen of Poisons: /, '')}.`,
        ),
        el('div', { class: 'hero-meta' },
          el('span', { class: 'avatar avatar-lg', 'aria-hidden': 'true' }, initialsOf(featured.author)),
          el('span', {},
            el('div', { style: { fontWeight: 700, fontSize: '0.95rem' } }, featured.author),
            el('div', { class: 'meta' }, `${fmtDate(featured.date)} · ${readMinutes(featured.body)} min read`),
          ),
        ),
        el('div', { class: 'hero-actions' },
          el('a', { class: 'btn btn-primary', href: `#/article/${featured.slug}` }, 'Read the featured essay'),
          el('a', { class: 'btn', href: '#/library' }, 'My library'),
        ),
      ),
    ),
  );

  /* ---- Continue reading strip ---- */
  let continueStrip = null;
  const inProgress = Object.entries(lib.progress)
    .filter(([slug, p]) => p > 0.04 && p < 0.95 && !lib.finished.includes(slug))
    .map(([slug, p]) => ({ article: feed.find((a) => a.slug === slug), p }))
    .filter((x) => x.article)
    .sort((a, b) => b.p - a.p)[0];

  if (inProgress) {
    continueStrip = el('a', { class: 'continue-strip reveal', href: `#/article/${inProgress.article.slug}?r=1` },
      el('span', { class: 'cs-glyph', 'aria-hidden': 'true', html: thornGlyph() }),
      el('span', {},
        el('div', { class: 'cs-title' }, inProgress.article.title),
        el('div', { class: 'cs-sub' }, 'Pick up where you left off'),
      ),
      el('span', { class: 'cs-progress' },
        el('span', { class: 'bar' }, el('i', { style: { width: `${Math.round(inProgress.p * 100)}%` } })),
        el('span', { class: 'pct' }, `${Math.round(inProgress.p * 100)}%`),
      ),
    );
  }

  /* ---- Feed with category filter ---- */
  const grid = el('div', { class: 'grid-cards' });

  const renderGrid = (category) => {
    const list = category === 'All'
      ? feed
      : feed.filter((a) => a.category === category);
    grid.replaceChildren();
    if (!list.length) {
      grid.append(emptyState({
        glyph: '✿',
        title: 'Nothing in this bed yet',
        message: 'No essays filed under this category — try another, or write one in the Studio.',
      }));
      return;
    }
    list.forEach((a) => grid.append(articleCard(a)));
    observeReveals(grid);
  };

  const chips = el('div', { class: 'filter-row', role: 'group', 'aria-label': 'Filter by category' },
    el('span', { class: 'label' }, 'Browse'),
  );
  ['All', ...CATEGORIES].forEach((cat) => {
    const count = cat === 'All' ? feed.length : feed.filter((a) => a.category === cat).length;
    chips.append(el('button', {
      class: `chip ${cat === 'All' ? 'is-active' : ''}`,
      type: 'button',
      onclick: (e) => {
        chips.querySelectorAll('.chip').forEach((c) => c.classList.remove('is-active'));
        e.currentTarget.classList.add('is-active');
        renderGrid(cat);
      },
    }, cat, el('span', { class: 'count' }, String(count))));
  });

  const feedSection = el('section', { class: 'home-section container', 'aria-label': 'Latest essays' },
    el('div', { class: 'section-head' },
      el('h2', {}, 'Latest from the journal'),
      el('a', { class: 'more', href: '#/studio' }, 'Write for us'),
    ),
    chips,
    grid,
  );
  renderGrid('All');

  /* ---- Quote interlude ---- */
  const interlude = el('section', { class: 'interlude' },
    el('div', { class: 'container' },
      el('span', { class: 'q-mark', 'aria-hidden': 'true' }, '“'),
      el('blockquote', {}, INTERLUDE.quote),
      el('cite', {}, INTERLUDE.cite),
    ),
  );

  /* ---- Archive ---- */
  const archive = feed.slice(4);
  const archiveSection = el('section', { class: 'home-section container', 'aria-label': 'From the archive' },
    el('div', { class: 'section-head' },
      el('h2', {}, 'From the archive'),
      el('a', { class: 'more', href: '#/library' }, 'Your saved essays'),
    ),
    el('div', { class: 'archive-grid' },
      ...archive.map((a) =>
        el('a', { class: 'archive-item reveal', href: `#/article/${a.slug}` },
          el('span', { class: 'date' }, fmtDate(a.date)),
          el('span', { class: 't' }, a.title),
          el('span', { class: 'cat' }, a.category),
        ),
      ),
    ),
  );

  const root = el('div', { class: 'view' }, hero,
    continueStrip ? el('div', { class: 'container' }, continueStrip) : null,
    feedSection, interlude, archiveSection,
  );

  const offReveal = observeReveals(root);

  return {
    root,
    cleanup() { offReveal(); },
    title: `${BRAND} — ${TAGLINE}`,
  };
}

function initialsOf(name = '?') {
  return name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

function thornGlyph() {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 19C8 12 13 8 20 5"/><path d="M9 14c1-3 1-6 0-8M13 11c2-2 3-4 3-7"/></svg>`;
}
