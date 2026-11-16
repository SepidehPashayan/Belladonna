/**
 * BELLADONNA — hash router
 * Views are async-ish factories: render(ctx) -> { root, cleanup?, title? }
 * ctx = { path, params, query }
 */
import { bus } from './utils.js';

let outlet = null;
let routes = [];
let currentCleanup = null;
let currentPath = null;

export function navigate(path) {
  if (('#' + path) === location.hash) {
    render(); // allow re-render of the same route
  } else {
    location.hash = '#' + path;
  }
}

export function parseHash() {
  const raw = (location.hash || '#/').slice(1) || '/';
  const [pathPart, queryPart] = raw.split('?');
  return {
    path: pathPart.replace(/\/+$/, '') || '/',
    query: new URLSearchParams(queryPart || ''),
  };
}

function match(path) {
  for (const route of routes) {
    const matchResult = route.pattern.exec(path);
    if (matchResult) return { route, params: matchResult.slice(1) };
  }
  return null;
}

async function render() {
  const { path, query } = parseHash();

  if (currentCleanup) {
    try { currentCleanup(); } catch (err) { console.error('[router] cleanup failed', err); }
    currentCleanup = null;
  }

  const found = match(path) || { route: routes[routes.length - 1], params: [] }; // fallback = 404 view
  const ctx = { path, params: found.params, query };

  let view;
  try {
    view = await found.route.view(ctx);
  } catch (err) {
    console.error('[router] view crashed', err);
    view = { root: document.createElement('div') }; // graceful blank
  }

  outlet.replaceChildren(view.root);
  currentCleanup = view.cleanup || null;
  currentPath = path;

  document.title = view.title || 'BELLADONNA';
  window.scrollTo(0, 0);
  bus.emit('route:changed', { path, query });
}

export function initRouter(outletEl, routeTable) {
  outlet = outletEl;
  routes = routeTable;
  window.addEventListener('hashchange', render);
  render();
}

export function activePath() {
  return currentPath ?? parseHash().path;
}
