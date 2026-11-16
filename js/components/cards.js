/**
 * BELLADONNA — reusable cards & empty states
 */
import { el, fmtDate, readMinutes } from '../core/utils.js';
import { library } from '../core/store.js';
import { toast } from '../core/ui.js';
import { coverSVG } from './coverArt.js';

function iconBookmark(size = 16) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M6.5 3h11a1 1 0 0 1 1 1v17.1a.9.9 0 0 1-1.4.75L12 18.4l-5.1 3.45a.9.9 0 0 1-1.4-.75V4a1 1 0 0 1 1-1z"/></svg>`;
}

function bookmarkBtn(article, options = {}) {
  const saved = library.isBookmarked(article.slug);
  const btn = el('button', {
    class: `card-bookmark ${saved ? 'is-active' : ''}`,
    type: 'button',
    'aria-label': saved ? `Remove ${article.title} from bookmarks` : `Bookmark ${article.title}`,
    'aria-pressed': String(saved),
    html: iconBookmark(),
    onclick: (e) => {
      e.preventDefault();
      e.stopPropagation();
      const added = library.toggleBookmark(article.slug);
      btn.classList.toggle('is-active', added);
      btn.setAttribute('aria-pressed', String(added));
      btn.setAttribute('aria-label', added ? `Remove ${article.title} from bookmarks` : `Bookmark ${article.title}`);
      toast(added ? 'Kept in the greenhouse — bookmarked.' : 'Bookmark removed.', { icon: 'bookmark', tone: added ? '' : 'rose' });
      options.onChange?.();
    },
  });
  return btn;
}

/**
 * Standard grid card for an article.
 */
export function articleCard(article) {
  const minutes = readMinutes(article.body);
  const progress = library.progressOf(article.slug);
  const card = el('a', {
    class: 'card reveal',
    href: `#/article/${article.slug}`,
    'aria-label': article.title,
  },
    el('div', { class: 'card-cover' },
      el('span', { html: coverSVG(article.slug), style: { position: 'absolute', inset: 0 } }),
      el('span', { class: 'chip-tag' }, article.category),
      bookmarkBtn(article),
      progress > 0.02 ? el('div', { class: 'card-progress' }, el('i', { style: { width: `${Math.round(progress * 100)}%` } })) : null,
    ),
    el('div', { class: 'card-body' },
      el('h3', { class: 'card-title' }, article.title),
      el('p', { class: 'card-excerpt' }, article.excerpt),
      el('div', { class: 'card-meta' },
        el('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(article.author)),
        el('span', {}, article.author),
        el('span', { class: 'dot' }),
        el('span', {}, fmtDate(article.date)),
        el('span', { class: 'min' }, `${minutes} min read`),
      ),
    ),
  );
  return card;
}

export function initials(name = '?') {
  return name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

/**
 * Horizontal row item (library / studio).
 */
export function articleRow(article, { actions = [], showProgress = false } = {}) {
  const progress = library.progressOf(article.slug);
  return el('div', { class: 'lib-item reveal' },
    el('a', {
      class: 'cover',
      href: `#/article/${article.slug}?r=1`,
      'aria-label': `Read ${article.title}`,
      html: coverSVG(article.slug),
    }),
    el('div', { class: 'body' },
      el('a', { class: 'cat', href: `#/article/${article.slug}?r=1` }, article.category),
      el('a', { class: 't', href: `#/article/${article.slug}?r=1` }, article.title),
      el('span', { class: 'm' }, `${article.author} · ${fmtDate(article.date)} · ${readMinutes(article.body)} min`),
      showProgress && progress > 0.02
        ? el('div', { class: 'progress-line' },
            el('div', { class: 'bar' }, el('i', { style: { width: `${Math.round(progress * 100)}%` } })),
            el('span', { class: 'pct' }, library.isFinished(article.slug) ? 'Finished' : `${Math.round(progress * 100)}%`),
          )
        : null,
    ),
    el('div', { class: 'side' }, ...actions),
  );
}

/**
 * Empty state block.
 */
export function emptyState({ glyph = '❦', title = 'Nothing grows here yet', message = '' }) {
  return el('div', { class: 'empty reveal' },
    el('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph),
    el('h3', {}, title),
    message ? el('p', {}, message) : null,
  );
}

/**
 * Attach an IntersectionObserver that reveals `.reveal` children once.
 */
export function observeReveals(root) {
  const targets = root.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-visible'));
    return () => {};
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  targets.forEach((t) => io.observe(t));
  return () => io.disconnect();
}
