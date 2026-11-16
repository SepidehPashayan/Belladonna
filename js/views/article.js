/**
 * BELLADONNA — article reader
 * Progress tracking, TOC scrollspy, font sizing, appreciation
 * & bookmark actions, next-essay handoff.
 */
import { el, clamp, fmtDate, readMinutes, esc } from '../core/utils.js';
import { getArticleBySlug, getFeedArticles, library } from '../core/store.js';
import { renderBody, extractHeadings } from '../core/markup.js';
import { coverSVG } from '../components/coverArt.js';
import { initials } from '../components/cards.js';
import { toast } from '../core/ui.js';
import { BRAND } from '../config.js';
import * as NotFound from './notFound.js';

const ICONS = {
  heart: '<path d="M12 21s-7.5-4.7-10-9.3C.6 8 2.4 4.5 6 4.5c2.2 0 3.7 1.2 6 3.8 2.3-2.6 3.8-3.8 6-3.8 3.6 0 5.4 3.5 4 7.2C19.5 16.3 12 21 12 21z"/>',
  bookmark: '<path d="M6.5 3h11a1 1 0 0 1 1 1v17.1a.9.9 0 0 1-1.4.75L12 18.4l-5.1 3.45a.9.9 0 0 1-1.4-.75V4a1 1 0 0 1 1-1z"/>',
  share: '<path d="M12 3v12M12 3l-4 4M12 3l4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
};

function icon(name, size = 17) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;
}

export function render(ctx) {
  const slug = ctx.params[0];
  const article = getArticleBySlug(slug);

  if (!article) {
    return NotFound.render(ctx);
  }

  library.visit(slug);

  const minutes = readMinutes(article.body);
  const headings = extractHeadings(article.body);
  const lib = library.get();

  /* ---------- fixed progress bar ---------- */
  const progressBar = el('i');
  const progressTrack = el('div', { class: 'reading-progress', 'aria-hidden': 'true' }, progressBar);

  /* ---------- hero ---------- */
  const hero = el('header', { class: 'article-hero' },
    el('span', { class: 'chip-tag' }, article.category),
    el('h1', { class: 'article-title' }, article.title),
    el('p', { class: 'article-dek' }, article.excerpt),
    el('div', { class: 'article-byline' },
      el('span', { class: 'avatar avatar-lg', 'aria-hidden': 'true' }, initials(article.author)),
      el('span', { class: 'who' }, article.author),
      article.authorRole ? el('span', { class: 'role' }, article.authorRole) : null,
      el('span', { class: 'sep', 'aria-hidden': 'true' }),
      el('span', { class: 'meta' }, fmtDate(article.date)),
      el('span', { class: 'sep', 'aria-hidden': 'true' }),
      el('span', { class: 'meta' }, `${minutes} min read`),
    ),
  );

  const figure = el('figure', { class: 'article-figure' },
    el('span', { html: coverSVG(article.slug, { w: 1200, h: 560 }) }),
    el('figcaption', {}, `Plate I — a field sketch generated for “${esc(article.title)}”. ${BRAND} botanical press, MMXXVI.`),
  );

  /* ---------- TOC ---------- */
  const tocLinks = headings.map((h) =>
    el('a', { href: `#${h.id}`, onclick: (e) => {
      e.preventDefault();
      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } }, h.text),
  );
  const toc = el('nav', { class: 'toc', 'aria-label': 'Table of contents' },
    el('h4', {}, 'Contents'),
    ...tocLinks,
  );

  /* ---------- font size control ---------- */
  const prose = el('div', {
    class: 'prose',
    'data-size': lib.fontSize || 'm',
    html: renderBody(article.body),
  });

  const sizeButtons = ['s', 'm', 'l'].map((size) => {
    const label = { s: 'Small', m: 'Medium', l: 'Large' }[size];
    return el('button', {
      class: prose.dataset.size === size ? 'is-active' : '',
      type: 'button',
      'aria-label': `${label} text size`,
      'aria-pressed': String(prose.dataset.size === size),
      onclick: (e) => {
        prose.dataset.size = size;
        library.setFontSize(size);
        sizeButtons.forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
        e.currentTarget.classList.add('is-active');
        e.currentTarget.setAttribute('aria-pressed', 'true');
      },
    }, { s: 'A', m: 'A', l: 'A' }[size]);
  });
  const tools = el('div', { class: 'reader-tools', role: 'group', 'aria-label': 'Reading comfort' },
    el('span', { class: 'rt-label' }, 'Text'),
    ...sizeButtons,
  );

  /* ---------- end actions ---------- */
  const likeBtn = el('button', {
    class: `action-pill appreciate ${lib.likes.includes(slug) ? 'is-active' : ''}`,
    type: 'button',
    'aria-pressed': String(lib.likes.includes(slug)),
    html: `${icon('heart')} <span>Appreciate</span>`,
    onclick: () => {
      const liked = library.toggleLike(slug);
      likeBtn.classList.toggle('is-active', liked);
      likeBtn.setAttribute('aria-pressed', String(liked));
      toast(liked ? 'The author feels appreciated.' : 'Appreciation withdrawn.', { icon: 'heart', tone: liked ? '' : 'rose' });
    },
  });

  const markBtn = el('button', {
    class: `action-pill ${lib.bookmarks.includes(slug) ? 'is-active' : ''}`,
    type: 'button',
    'aria-pressed': String(lib.bookmarks.includes(slug)),
    html: `${icon('bookmark')} <span>Keep</span>`,
    onclick: () => {
      const added = library.toggleBookmark(slug);
      markBtn.classList.toggle('is-active', added);
      markBtn.setAttribute('aria-pressed', String(added));
      toast(added ? 'Kept in the greenhouse — bookmarked.' : 'Bookmark removed.', { icon: 'bookmark', tone: added ? '' : 'rose' });
    },
  });

  const shareBtn = el('button', {
    class: 'action-pill',
    type: 'button',
    html: `${icon('share')} <span>Share</span>`,
    onclick: async () => {
      const url = location.href;
      try {
        if (navigator.share) {
          await navigator.share({ title: article.title, text: article.excerpt, url });
        } else {
          await navigator.clipboard.writeText(url);
          toast('Link copied — spread the pollen.');
        }
      } catch {
        toast('Could not share this link here.', { tone: 'rose' });
      }
    },
  });

  /* ---------- next article ---------- */
  const feed = getFeedArticles();
  const idx = feed.findIndex((a) => a.slug === slug);
  const next = feed[(idx + 1) % feed.length];
  const nextCard = el('a', { class: 'next-article reveal', href: `#/article/${next.slug}` },
    el('span', { class: 'next-cover', html: coverSVG(next.slug) }),
    el('span', {},
      el('span', { class: 'nk' }, 'Read next'),
      el('div', { class: 'nt' }, next.title),
      el('div', { class: 'nm' }, `${next.author} · ${readMinutes(next.body)} min read`),
    ),
  );

  /* ---------- assembly ---------- */
  const root = el('div', { class: 'view article-shell' },
    progressTrack,
    hero,
    figure,
    el('div', { class: 'container reader-layout' },
      el('article', { class: 'reader-col' },
        tools,
        prose,
        el('div', { class: 'article-end' },
          el('div', { class: 'fleuron', 'aria-hidden': 'true' }, '❦'),
          el('div', { class: 'article-actions' }, likeBtn, markBtn, shareBtn),
          nextCard,
        ),
      ),
      toc.length ? toc : null,
    ),
  );

  /* ---------- scroll: progress + spy ---------- */
  let rafPending = false;
  let lastPersisted = 0;

  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? clamp(window.scrollY / max, 0, 1) : 1;
      progressBar.style.transform = `scaleX(${ratio})`;

      if (ratio - lastPersisted > 0.05 || (ratio >= 0.97 && lastPersisted < 0.97)) {
        lastPersisted = ratio;
        library.setProgress(slug, ratio, window.scrollY);
      }

      /* TOC scrollspy */
      let activeId = null;
      for (const h of headings) {
        const node = document.getElementById(h.id);
        if (node && node.getBoundingClientRect().top < window.innerHeight * 0.4) activeId = h.id;
      }
      tocLinks.forEach((a, i) => a.classList.toggle('is-active', headings[i]?.id === activeId));
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- resume reading ---------- */
  if (ctx.query.get('r') === '1' && lib.progressPx[slug]) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: lib.progressPx[slug] });
      onScroll();
    });
  }

  return {
    root,
    cleanup() {
      window.removeEventListener('scroll', onScroll);
    },
    title: `${article.title} — ${BRAND}`,
  };
}
