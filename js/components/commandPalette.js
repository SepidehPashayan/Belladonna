/**
 * BELLADONNA — command palette (Ctrl/⌘ + K)
 * Searches every article and exposes quick actions.
 */
import { el, fmtDate } from '../core/utils.js';
import { getFeedArticles, viewsOf } from '../core/store.js';
import { navigate } from '../core/router.js';
import { BRAND } from '../config.js';

let open = false;
let closeFn = null;

function icon(kind) {
  const paths = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>',
    leaf: '<path d="M5 19C5 9 12 4 20 4c0 9-5 15-15 15z"/><path d="M5 19c3-5 7-8 11-10"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 19H6.5A2.5 2.5 0 0 0 4 21.5"/>',
    pen: '<path d="M4 20l1.2-4.2L16.4 4.6a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.2 18.8z"/>',
    moon: '<path d="M20.4 14.2A8.6 8.6 0 0 1 9.8 3.6a8.6 8.6 0 1 0 10.6 10.6z"/>',
  };
  return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[kind] || paths.search}</svg>`;
}

function buildItems(query) {
  const q = query.trim().toLowerCase();
  const items = [];

  /* Quick actions first */
  const actions = [
    { group: 'Actions', title: 'Go to the Journal', sub: 'Home feed', icon: 'book', run: () => navigate('/') },
    { group: 'Actions', title: 'Open my Library', sub: 'Bookmarks & history', icon: 'leaf', run: () => navigate('/library') },
    { group: 'Actions', title: 'Open the Studio', sub: 'Write & manage articles', icon: 'pen', run: () => navigate('/studio') },
    { group: 'Actions', title: 'Write a new article', sub: 'Studio · editor', icon: 'pen', run: () => navigate('/studio/new') },
  ];

  for (const a of actions) {
    if (!q || a.title.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)) items.push(a);
  }

  /* Articles */
  const articles = getFeedArticles();
  for (const a of articles) {
    const haystack = `${a.title} ${a.author} ${a.category} ${a.excerpt}`.toLowerCase();
    if (!q || haystack.includes(q)) {
      items.push({
        group: 'Articles',
        title: a.title,
        sub: `${a.author} · ${a.category}`,
        meta: fmtDate(a.date),
        icon: 'book',
        run: () => navigate(`/article/${a.slug}`),
      });
    }
  }

  return items.slice(0, 24);
}

export function openPalette() {
  if (open) return;
  open = true;

  let selected = 0;
  let items = [];
  let listEl;

  const close = () => {
    if (!open) return;
    open = false;
    closeFn = null;
    scrim.classList.add('is-leaving');
    scrim.addEventListener('animationend', () => scrim.remove(), { once: true });
    document.removeEventListener('keydown', onKey, true);
  };

  const renderList = () => {
    const groups = [];
    for (const item of items) {
      if (!groups.length || groups[groups.length - 1].label !== item.group) {
        groups.push({ label: item.group, items: [] });
      }
      groups[groups.length - 1].items.push(item);
    }
    listEl.replaceChildren();
    if (!items.length) {
      listEl.append(el('div', { class: 'palette-empty' }, `Nothing in the garden matches “${input.value}”.`));
      return;
    }
    let idx = 0;
    for (const group of groups) {
      listEl.append(el('div', { class: 'palette-group' }, group.label));
      for (const item of group.items) {
        const i = idx++;
        const node = el('button', {
          class: `palette-item ${i === selected ? 'is-selected' : ''}`,
          type: 'button',
          onclick: () => { item.run(); close(); },
          onmousemove: () => { if (selected !== i) { selected = i; paint(); } },
        },
          el('span', { class: 'p-icon', html: icon(item.icon) }),
          el('span', { class: 'p-main' },
            el('span', { class: 'p-title' }, item.title),
            el('span', { class: 'p-sub' }, item.sub),
          ),
          item.meta ? el('span', { class: 'p-meta' }, item.meta) : null,
        );
        listEl.append(node);
      }
    }
  };

  const paint = () => {
    listEl.querySelectorAll('.palette-item').forEach((n, i) => {
      n.classList.toggle('is-selected', i === selected);
    });
    listEl.querySelector('.palette-item.is-selected')?.scrollIntoView({ block: 'nearest' });
  };

  const refresh = () => {
    items = buildItems(input.value);
    selected = 0;
    renderList();
  };

  const input = el('input', {
    class: 'palette-input',
    type: 'text',
    placeholder: `Search ${BRAND} — articles, authors, actions…`,
    'aria-label': 'Search',
    oninput: refresh,
  });

  listEl = el('div', { class: 'palette-list', role: 'listbox', 'aria-label': 'Results' });

  const scrim = el('div', {
    class: 'palette-scrim',
    onclick: (e) => { if (e.target === scrim) close(); },
  },
    el('div', { class: 'palette', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Command palette' },
      el('div', { class: 'palette-input-row' },
        el('span', { html: icon('search'), style: { display: 'grid', placeItems: 'center' } }),
        input,
      ),
      listEl,
      el('div', { class: 'palette-foot' },
        el('span', {}, el('kbd', {}, '↑↓'), ' navigate'),
        el('span', {}, el('kbd', {}, '↵'), ' open'),
        el('span', {}, el('kbd', {}, 'esc'), ' close'),
      ),
    ),
  );

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); selected = Math.min(items.length - 1, selected + 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selected = Math.max(0, selected - 1); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); items[selected]?.run(); close(); }
  };

  document.addEventListener('keydown', onKey, true);
  closeFn = close;
  document.body.append(scrim);
  refresh();
  requestAnimationFrame(() => input.focus());
}

/** Global wiring — call once from main.js */
export function mountPalette() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (open) closeFn?.();
      else openPalette();
    }
  });
}
