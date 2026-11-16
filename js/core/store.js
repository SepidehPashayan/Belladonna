/**
 * BELLADONNA — persistent store (localStorage)
 * Namespaced under `bella:v1:`. Everything the reader does
 * (bookmarks, likes, progress, drafts, custom articles) lives here.
 */
import { STORAGE_PREFIX } from '../config.js';
import { SEED_ARTICLES } from '../data/articles.js';
import { bus, uid, slugify } from './utils.js';

const NS = `${STORAGE_PREFIX}:v1:`;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(NS + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch { /* storage full / disabled */ }
}

/* ---------- Library (reader activity) ---------- */

const LIBRARY_DEFAULT = Object.freeze({
  bookmarks: [],
  likes: [],
  progress: {},     // slug -> 0..1
  progressPx: {},   // slug -> px offset for resume
  finished: [],
  history: [],      // most-recent-first slugs
  views: {},        // slug -> count
  fontSize: 'm',
});

export function getLibrary() {
  const lib = readJSON('library', {});
  return { ...LIBRARY_DEFAULT, ...lib };
}

function saveLibrary(lib) {
  writeJSON('library', lib);
  bus.emit('library:changed', lib);
}

export const library = {
  get: getLibrary,

  isBookmarked(slug) { return getLibrary().bookmarks.includes(slug); },
  isLiked(slug) { return getLibrary().likes.includes(slug); },
  isFinished(slug) { return getLibrary().finished.includes(slug); },
  progressOf(slug) { return getLibrary().progress[slug] || 0; },

  toggleBookmark(slug) {
    const lib = getLibrary();
    const has = lib.bookmarks.includes(slug);
    lib.bookmarks = has ? lib.bookmarks.filter((s) => s !== slug) : [slug, ...lib.bookmarks];
    saveLibrary(lib);
    return !has;
  },

  toggleLike(slug) {
    const lib = getLibrary();
    const has = lib.likes.includes(slug);
    lib.likes = has ? lib.likes.filter((s) => s !== slug) : [slug, ...lib.likes];
    saveLibrary(lib);
    return !has;
  },

  setProgress(slug, ratio, px) {
    const lib = getLibrary();
    const r = Math.min(1, Math.max(0, ratio));
    if ((lib.progress[slug] || 0) >= r - 0.001 && r < 1) return; // only move forward
    lib.progress[slug] = r;
    if (px != null) lib.progressPx[slug] = Math.round(px);
    if (r >= 0.95 && !lib.finished.includes(slug)) lib.finished.push(slug);
    saveLibrary(lib);
  },

  setFontSize(size) {
    const lib = getLibrary();
    lib.fontSize = size;
    saveLibrary(lib);
  },

  visit(slug) {
    const lib = getLibrary();
    lib.views[slug] = (lib.views[slug] || 0) + 1;
    lib.history = [slug, ...lib.history.filter((s) => s !== slug)].slice(0, 40);
    saveLibrary(lib);
  },
};

/* ---------- Custom articles (Studio) ---------- */

export function getCustomArticles() {
  return readJSON('customArticles', []);
}

export function saveCustomArticles(list) {
  writeJSON('customArticles', list);
  bus.emit('articles:changed', list);
}

export function upsertCustomArticle(data) {
  const list = getCustomArticles();
  const now = new Date().toISOString();
  let article;
  let next;
  if (data.id && list.some((a) => a.id === data.id)) {
    article = { ...list.find((a) => a.id === data.id), ...data, updated: now };
    next = list.map((a) => (a.id === data.id ? article : a));
  } else {
    article = {
      featured: false,
      views: 0,
      tags: [],
      ...data,
      id: data.id || uid(),
      slug: data.slug || `${slugify(data.title || 'untitled')}-${uid(4)}`,
      created: now,
      updated: now,
    };
    next = [article, ...list];
  }
  saveCustomArticles(next);
  return article;
}

export function deleteCustomArticle(id) {
  const list = getCustomArticles().filter((a) => a.id !== id);
  saveCustomArticles(list);
  return list;
}

/* ---------- Composite reads ---------- */

export function getAllArticles() {
  const custom = getCustomArticles();
  return [...custom, ...SEED_ARTICLES];
}

export function getArticleBySlug(slug) {
  return getAllArticles().find((a) => a.slug === slug) || null;
}

export function getFeedArticles() {
  return getAllArticles()
    .filter((a) => a.status === undefined || a.status === 'published')
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function viewsOf(article) {
  return (library.get().views[article.slug] || 0) + (article.seedViews || 0);
}

/* ---------- Danger zone ---------- */

export function resetAllData() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(NS))
      .forEach((k) => localStorage.removeItem(k));
  } catch { /* ignore */ }
  bus.emit('library:changed', getLibrary());
  bus.emit('articles:changed', []);
}
