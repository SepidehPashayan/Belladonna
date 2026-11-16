/**
 * BELLADONNA — Studio
 * Article management: list (status, views, publish/unpublish,
 * delete) and a two-pane editor with live preview.
 */
import { el, fmtDate, readMinutes, slugify, esc } from '../core/utils.js';
import { getCustomArticles, getAllArticles, upsertCustomArticle, deleteCustomArticle, viewsOf } from '../core/store.js';
import { renderBody } from '../core/markup.js';
import { coverSVG } from '../components/coverArt.js';
import { emptyState } from '../components/cards.js';
import { toast, confirmModal } from '../core/ui.js';
import { navigate } from '../core/router.js';
import { CATEGORIES } from '../data/articles.js';
import { BRAND } from '../config.js';

const STATUS_BADGE = { published: 'badge-published', draft: 'badge-draft', scheduled: 'badge-scheduled' };
const STATUS_LABEL = { published: 'Published', draft: 'Draft', scheduled: 'Scheduled' };

/* ============================================================
   List
   ============================================================ */

function listView() {
  const FILTERS = ['All', 'Published', 'Drafts', 'Scheduled'];
  const matchesFilter = (a, f) => {
    const status = a.status || 'published';
    if (f === 'All') return true;
    if (f === 'Published') return status === 'published';
    if (f === 'Drafts') return status === 'draft';
    if (f === 'Scheduled') return status === 'scheduled';
    return false;
  };

  const listEl = el('div', { class: 'studio-list' });

  const iconBtn = (label, svg, fn, tone = '') => el('button', {
    class: `icon-btn ${tone}`,
    type: 'button',
    'aria-label': label,
    title: label,
    onclick: fn,
    html: svg,
  });

  const svgEdit = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.2-4.2L16.4 4.6a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.2 18.8z"/></svg>';
  const svgTrash = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  const svgEye = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const svgUp = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>';
  const svgDown = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 19l-7-7 7-7"/></svg>';

  const renderList = (filter) => {
    listEl.replaceChildren();
    const everything = getAllArticles();   // re-read: publish/delete must reflect instantly
    const custom = getCustomArticles();
    const items = everything.filter((a) => matchesFilter(a, filter));

    if (!items.length) {
      listEl.append(emptyState({
        glyph: '✒',
        title: 'Nothing filed here',
        message: filter === 'All'
          ? 'The journal is empty — write the first essay.'
          : 'No articles with this status yet.',
      }));
      return;
    }

    for (const a of items) {
      const isCustom = custom.some((c) => c.id === a.id);
      const status = a.status || 'published';

      const actions = [iconBtn(`Read ${a.title}`, svgEye, () => navigate(`/article/${a.slug}`))];

      if (isCustom) {
        actions.push(iconBtn(`Edit ${a.title}`, svgEdit, () => navigate(`/studio/edit/${a.id}`)));
        actions.push(
          status === 'published'
            ? iconBtn(`Unpublish ${a.title}`, svgDown, () => {
                upsertCustomArticle({ ...a, status: 'draft' });
                toast('Unpublished — back to drafts.', { icon: 'info' });
                renderList(currentFilter());
              })
            : iconBtn(`Publish ${a.title}`, svgUp, () => {
                upsertCustomArticle({ ...a, status: 'published' });
                toast('Published to the journal.', { icon: 'publish' });
                renderList(currentFilter());
              }, 't-accent'),
        );
        actions.push(iconBtn(`Delete ${a.title}`, svgTrash, async () => {
          const sure = await confirmModal({
            title: 'Compost this essay?',
            message: `“${a.title}” will be deleted permanently. Seed essays of the journal cannot be deleted, but yours can — this one is yours.`,
            confirmText: 'Delete',
            danger: true,
          });
          if (sure) {
            deleteCustomArticle(a.id);
            toast('Essay composted.', { icon: 'trash', tone: 'rose' });
            renderList(currentFilter());
          }
        }, 't-rose'));
      }

      listEl.append(el('div', { class: 'studio-item' },
        el('span', { class: 'cover', html: coverSVG(a.slug) }),
        el('div', { class: 'body' },
          el('span', { class: 't' }, a.title),
          el('span', { class: 'm' },
            el('span', { class: `badge ${STATUS_BADGE[status]}` }, STATUS_LABEL[status]),
            isCustom ? el('span', { class: 'badge badge-mine' }, 'Yours') : el('span', {}, 'Journal seed'),
            el('span', {}, a.category),
            el('span', {}, `Updated ${fmtDate(a.updated || a.date)}`),
          ),
        ),
        el('div', { class: 'actions' },
          el('span', { class: 'views' }, `${viewsOf(a).toLocaleString()} views · ${readMinutes(a.body)} min`),
          ...actions,
        ),
      ));
    }
  };

  let activeFilter = 'All';
  const currentFilter = () => activeFilter;

  const tabs = el('div', { class: 'tabs', role: 'tablist' },
    ...FILTERS.map((f, i) => el('button', {
      class: `tab ${i === 0 ? 'is-active' : ''}`,
      type: 'button',
      role: 'tab',
      'aria-selected': String(i === 0),
      onclick: (e) => {
        activeFilter = f;
        tabs.querySelectorAll('.tab').forEach((t) => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
        e.currentTarget.classList.add('is-active');
        e.currentTarget.setAttribute('aria-selected', 'true');
        renderList(f);
      },
    }, f)),
  );
  renderList('All');

  return el('div', { class: 'view container' },
    el('div', { class: 'page-head' },
      el('span', { class: 'kicker' }, 'Cultivation room'),
      el('h1', {}, 'The Studio'),
      el('p', { class: 'sub' },
        'Manage the journal: draft, schedule, publish, compost. Your writing lives in this browser — private as a diary, portable as a pressed flower.'),
    ),
    el('div', { class: 'studio-head-row' },
      tabs,
      el('a', { class: 'btn btn-primary', href: '#/studio/new' }, '✒ New essay'),
    ),
    listEl,
  );
}

/* ============================================================
   Editor (new / edit)
   ============================================================ */

function editorView(ctx) {
  const mode = ctx.params[0] || null; // 'new' | 'edit'
  const editingId = mode === 'edit' ? (ctx.params[1] || null) : null;
  const existing = editingId ? getCustomArticles().find((a) => a.id === editingId) : null;

  const state = {
    id: existing?.id,
    title: existing?.title || '',
    excerpt: existing?.excerpt || '',
    author: existing?.author || 'The Gardener',
    authorRole: existing?.authorRole || 'Contributor',
    category: existing?.category || 'Essays',
    status: existing?.status || 'draft',
    tags: existing?.tags || [],
    body: existing?.body || '',
    coverSeed: existing?.coverSeed || slugify(existing?.title || '') + '-' + Math.floor(Math.random() * 9999),
    slug: existing?.slug,
  };

  /* ---- live preview ---- */
  const previewTitle = el('div', { class: 'preview-title' }, state.title || 'Untitled essay');
  const previewExcerpt = el('div', { class: 'preview-excerpt' }, state.excerpt || 'A short excerpt will appear here…');
  const previewBody = el('div', { class: 'prose', 'data-size': 's', html: renderBody(state.body || '_Begin writing and the page will bloom here._') });

  const refreshPreview = () => {
    previewTitle.textContent = state.title || 'Untitled essay';
    previewExcerpt.textContent = state.excerpt || 'A short excerpt will appear here…';
    previewBody.innerHTML = renderBody(state.body || '_Begin writing and the page will bloom here._');
    coverBox.innerHTML = coverSVG(state.coverSeed, { w: 400, h: 480 });
  };

  /* ---- inputs ---- */
  const input = (key, opts = {}) => {
    const node = el('input', {
      class: 'input',
      type: 'text',
      value: state[key],
      ...opts,
      oninput: (e) => { state[key] = e.target.value; refreshPreview(); },
    });
    return node;
  };

  const titleField = field('Title', input('title', { placeholder: 'The name of this essay…' }),
    'Shown everywhere — make it seductive.');
  const excerptField = field('Excerpt', input('excerpt', { placeholder: 'One breath that sums it up…' }),
    'Used on cards and previews.');
  const authorField = field('Author', input('author', { placeholder: 'Pen name' }));

  const categorySelect = el('select', { class: 'select', onchange: (e) => { state.category = e.target.value; } },
    ...CATEGORIES.map((c) => el('option', { value: c, selected: c === state.category ? '' : null }, c)),
  );

  const statusSelect = el('select', { class: 'select', onchange: (e) => { state.status = e.target.value; } },
    ...['draft', 'scheduled', 'published'].map((s) =>
      el('option', { value: s, selected: s === state.status ? '' : null }, STATUS_LABEL[s])),
  );

  const bodyArea = el('textarea', {
    class: 'textarea',
    rows: '16',
    placeholder: 'Write here…\n\n## A heading\n\nA paragraph with *italic* and **bold**.\n\n> A pull-quote worth pressing between pages.\n\n---\n\n- A list of thorns',
    oninput: (e) => { state.body = e.target.value; refreshPreview(); },
  }, state.body);

  const coverBox = el('div', { class: 'cp-art', html: coverSVG(state.coverSeed, { w: 400, h: 480 }) });
  const shuffleBtn = el('button', {
    class: 'btn btn-sm',
    type: 'button',
    onclick: () => {
      state.coverSeed = `seed-${Math.floor(Math.random() * 1e6)}`;
      refreshPreview();
    },
  }, '⟳ Shuffle plate');

  /* ---- save ---- */
  const save = (statusOverride) => {
    const errors = [];
    if (!state.title.trim()) errors.push('A title is required.');
    if (!state.body.trim() || state.body.trim().length < 40) errors.push('The body needs at least a few sentences.');

    if (errors.length) {
      toast(errors[0], { icon: 'info', tone: 'rose' });
      return;
    }

    const status = statusOverride || state.status;
    upsertCustomArticle({
      ...state,
      id: state.id || undefined,
      status,
      excerpt: state.excerpt.trim() || state.body.replace(/[#>*`-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) + '…',
      date: existing?.date || new Date().toISOString(),
      seedViews: 0,
      custom: true,
    });
    toast(status === 'published' ? 'Published to the journal.' : 'Saved — safely pressed between pages.', { icon: status === 'published' ? 'publish' : 'check' });
    navigate('/studio');
  };

  const form = el('form', { class: 'editor-pane', onsubmit: (e) => { e.preventDefault(); save(); } },
    titleField,
    excerptField,
    el('div', { class: 'row-2' }, authorField, field('Category', categorySelect)),
    field('Status', statusSelect, 'Drafts stay private. Published essays join the journal feed.'),
    field('Cover plate', el('div', { class: 'cover-picker' },
      coverBox,
      el('div', { class: 'cp-body' },
        el('div', { style: { fontSize: 'var(--fs-xs)', color: 'var(--ink-4)', lineHeight: '1.6' } },
          'Each essay grows a unique botanical plate from its seed. Shuffle until one feels right.'),
        shuffleBtn,
      ),
    )),
    field('Body', bodyArea,
      'Mini-markup: ## heading · ### sub · > quote · - list · **bold** · *italic* · --- divider'),
    el('div', { class: 'editor-actions' },
      el('a', { class: 'btn btn-ghost btn-sm', href: '#/studio' }, 'Discard'),
      el('button', { class: 'btn btn-sm', type: 'button', onclick: () => save('draft') }, 'Save draft'),
      el('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, existing ? 'Update' : 'Publish'),
    ),
  );

  return el('div', { class: 'view container' },
    el('div', { class: 'page-head', style: { paddingBottom: '1rem' } },
      el('span', { class: 'kicker' }, editingId ? 'Revising' : 'First planting'),
      el('h1', {}, editingId ? 'Edit essay' : 'Write a new essay'),
      el('p', { class: 'sub' }, 'Everything stays in this browser. No accounts, no clouds — just you and the soil.'),
    ),
    el('div', { class: 'editor-grid' },
      form,
      el('div', { class: 'preview-pane' },
        el('div', { class: 'preview-label' }, 'Live preview'),
        el('div', { class: 'preview-scroll' },
          el('span', { class: 'chip-tag', style: { marginBottom: '1rem' } }, state.category),
          previewTitle,
          previewExcerpt,
          previewBody,
        ),
      ),
    ),
  );
}

function field(label, control, hint) {
  return el('div', { class: 'field' },
    el('label', {}, label),
    control,
    hint ? el('span', { class: 'field-hint' }, hint) : null,
  );
}

/* ============================================================ */

export function render(ctx) {
  const isEditor = ctx.path.startsWith('/studio/new') || ctx.path.startsWith('/studio/edit');
  const root = isEditor ? editorView(ctx) : listView();
  return {
    root,
    title: isEditor ? `Studio · Editor — ${BRAND}` : `Studio — ${BRAND}`,
  };
}
