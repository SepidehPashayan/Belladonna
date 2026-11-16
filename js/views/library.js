/**
 * BELLADONNA — personal library
 * Bookmarks, in-progress reading, finished essays, stats.
 */
import { el, readMinutes } from '../core/utils.js';
import { getAllArticles, library } from '../core/store.js';
import { articleRow, emptyState, observeReveals } from '../components/cards.js';
import { toast } from '../core/ui.js';
import { BRAND } from '../config.js';

export function render() {
  const lib = library.get();
  const articles = getAllArticles();

  const bySlug = (slug) => articles.find((a) => a.slug === slug);

  const bookmarked = lib.bookmarks.map(bySlug).filter(Boolean);
  const inProgress = Object.entries(lib.progress)
    .filter(([slug, p]) => p > 0.04 && p < 0.95 && !lib.finished.includes(slug))
    .map(([slug]) => bySlug(slug))
    .filter(Boolean);
  const finished = lib.finished.map(bySlug).filter(Boolean);

  const minutesRead =
    finished.reduce((sum, a) => sum + readMinutes(a.body), 0) +
    inProgress.reduce((sum, a) => sum + Math.round(readMinutes(a.body) * (lib.progress[a.slug] || 0)), 0);

  /* ---- stats ---- */
  const stats = el('div', { class: 'stats-row' },
    stat(bookmarked.length, 'Kept essays'),
    stat(inProgress.length, 'In progress'),
    stat(finished.length, 'Finished'),
    stat(minutesRead, 'Minutes read'),
  );

  /* ---- tabs ---- */
  const listEl = el('div', { class: 'lib-list' });
  const TABS = [
    { key: 'bookmarks', label: 'Bookmarks', items: bookmarked, showProgress: true },
    { key: 'progress', label: 'Reading', items: inProgress, showProgress: true },
    { key: 'finished', label: 'Finished', items: finished, showProgress: false },
  ];

  const tabRow = el('div', { class: 'tabs lib-tabs', role: 'tablist' });

  const removeAction = (article) => el('button', {
    class: 'icon-btn',
    type: 'button',
    'aria-label': `Remove ${article.title} from bookmarks`,
    onclick: (e) => {
      library.toggleBookmark(article.slug);
      e.currentTarget.closest('.lib-item')?.remove();
      toast('Bookmark removed.', { icon: 'trash', tone: 'rose' });
    },
    html: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>`,
  });

  const renderTab = (tab) => {
    listEl.replaceChildren();
    if (!tab.items.length) {
      const copy = {
        bookmarks: { glyph: '❦', title: 'Your greenhouse is empty', message: 'Keep essays here with the bookmark button on any article — they will be waiting under this roof.' },
        progress: { glyph: '✿', title: 'Nothing mid-bloom', message: 'Open an essay and scroll; your place in it is kept automatically, like a pressed flower between the pages.' },
        finished: { glyph: '❧', title: 'No finished essays yet', message: 'Read any piece to the end — the last five percent counts — and it will be filed here.' },
      }[tab.key];
      listEl.append(emptyState(copy));
      return;
    }
    tab.items.forEach((a) => {
      listEl.append(articleRow(a, {
        showProgress: tab.showProgress,
        actions: [removeAction(a)],
      }));
    });
    observeReveals(listEl);
  };

  TABS.forEach((tab, i) => {
    tabRow.append(el('button', {
      class: `tab ${i === 0 ? 'is-active' : ''}`,
      type: 'button',
      role: 'tab',
      'aria-selected': String(i === 0),
      onclick: (e) => {
        tabRow.querySelectorAll('.tab').forEach((t) => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
        e.currentTarget.classList.add('is-active');
        e.currentTarget.setAttribute('aria-selected', 'true');
        renderTab(tab);
      },
    }, tab.label, el('span', { class: 'count' }, String(tab.items.length))));
  });
  renderTab(TABS[0]);

  const root = el('div', { class: 'view container' },
    el('div', { class: 'page-head' },
      el('span', { class: 'kicker' }, 'Your reading greenhouse'),
      el('h1', {}, 'My Library'),
      el('p', { class: 'sub' },
        'Everything you keep, everything half-read, everything finished. Watered by your own attention.'),
    ),
    stats,
    tabRow,
    listEl,
  );

  return {
    root,
    title: `My Library — ${BRAND}`,
  };
}

function stat(value, label) {
  return el('div', { class: 'stat reveal' },
    el('span', { class: 'num' }, String(value)),
    el('span', { class: 'lbl' }, label),
  );
}
