/**
 * BELLADONNA — build script (zero dependencies, plain Node)
 *
 * 1. Bundles the ES modules in js/ into one classic script (js/app.js)
 *    so the site works even when index.html is opened directly (file://).
 * 2. Rewrites assets/belladonna.gif into assets/belladonna-once.gif with
 *    the NETSCAPE2.0 loop extension stripped, so the GIF plays exactly
 *    once and rests on its final frame.
 *
 * Run:  node tools/build.mjs     (after editing anything in js/)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---------------- 1 · GIF: strip the loop extension ---------------- */

function buildOnceGif() {
  const src = path.join(root, 'assets', 'belladonna.gif');
  const out = path.join(root, 'assets', 'belladonna-once.gif');
  const buf = fs.readFileSync(src);
  const marker = Buffer.from([0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0', 'latin1')]);
  const at = buf.indexOf(marker);
  if (at === -1) {
    fs.copyFileSync(src, out); // already single-play
    return { stripped: false, bytes: buf.length };
  }
  // App extension: 21 FF 0B "NETSCAPE2.0" [sub-blocks] 00 — drop it whole.
  let i = at + marker.length;
  while (i < buf.length && buf[i] !== 0x00) i += buf[i] + 1; // skip sub-blocks
  i += 1; // block terminator
  const once = Buffer.concat([buf.subarray(0, at), buf.subarray(i)]);
  fs.writeFileSync(out, once);
  return { stripped: true, bytes: once.length, framesRemoved: buf.length - once.length };
}

/* ---------------- 2 · JS: modules → one classic script ---------------- */

const MODULES = [
  { name: 'config',         file: 'js/config.js' },
  { name: 'dataArticles',   file: 'js/data/articles.js' },
  { name: 'utils',          file: 'js/core/utils.js' },
  { name: 'store',          file: 'js/core/store.js' },
  { name: 'router',         file: 'js/core/router.js' },
  { name: 'markup',         file: 'js/core/markup.js' },
  { name: 'ui',             file: 'js/core/ui.js' },
  { name: 'coverArt',       file: 'js/components/coverArt.js' },
  { name: 'cards',          file: 'js/components/cards.js' },
  { name: 'chrome',         file: 'js/components/chrome.js' },
  { name: 'commandPalette', file: 'js/components/commandPalette.js' },
  { name: 'wordmark',       file: 'js/intro/wordmark.js' },
  { name: 'intro',          file: 'js/intro/intro.js' },
  { name: 'home',           file: 'js/views/home.js' },
  { name: 'article',        file: 'js/views/article.js' },
  { name: 'library',        file: 'js/views/library.js' },
  { name: 'studio',         file: 'js/views/studio.js' },
  { name: 'notFound',       file: 'js/views/notFound.js' },
  { name: 'main',           file: 'js/main.js' },
];

const nameToFile = new Map(MODULES.map((m) => [m.file, m.name]));

function resolveImport(fromFile, spec) {
  const norm = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), spec)).replace(/^\.\//, '');
  const mod = nameToFile.get(norm);
  if (!mod) throw new Error(`build: cannot resolve import "${spec}" in ${fromFile} (→ ${norm})`);
  return mod;
}

function transform(name, file, source) {
  const header = (imports) => `const ${name} = (() => {\n${imports ? imports + '\n' : ''}`;
  const imports = [];
  let out = source;

  // import * as X from '...'   /   import { a, b as c } from '...'
  out = out.replace(/^import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)';?[ \t]*$/gm,
    (_m, local, spec) => { imports.push(`const ${local} = ${resolveImport(file, spec)};`); return ''; });

  out = out.replace(/^import\s+\{([^}]+)\}\s+from\s+'([^']+)';?[ \t]*$/gm,
    (_m, names, spec) => {
      const renamed = names.split(',').map((n) => n.trim()).filter(Boolean)
        .map((n) => n.replace(/\s+as\s+/, ': '));
      imports.push(`const { ${renamed.join(', ')} } = ${resolveImport(file, spec)};`);
      return '';
    });

  // collect export names, then strip the `export` keyword only
  const exports = [];
  out = out.replace(/^export\s+(async\s+)?(const|function)\s+([A-Za-z_$][\w$]*)/gm,
    (_m, asyncKw, kind, id) => {
      exports.push(id);
      return `${asyncKw ? asyncKw + ' ' : ''}${kind} ${id}`;
    });

  if (/^import\s/m.test(out)) throw new Error(`build: unhandled import form in ${file}`);
  if (/^export\s/m.test(out)) throw new Error(`build: unhandled export form in ${file}`);
  if (/import\(/.test(out)) throw new Error(`build: dynamic import left in ${file}`);

  const uniq = [...new Set(exports)];
  return `${header(imports.join('\n'))}\n${out.trim()}\nreturn { ${uniq.join(', ')} };\n})();\n`;
}

function buildBundle() {
  /* Topologically order modules so every dependency's IIFE has already
     run (and its const initialised) when importers dereference it. */
  const source = new Map(MODULES.map((m) => [m.name, fs.readFileSync(path.join(root, m.file), 'utf8')]));
  const deps = new Map(MODULES.map((m) => {
    const specRe = /^import\s+(?:\*\s+as\s+\w+|\{[^}]+\})\s+from\s+'([^']+)'/gm;
    const list = [];
    let hit;
    while ((hit = specRe.exec(source.get(m.name)))) list.push(resolveImport(m.file, hit[1]));
    return [m.name, list];
  }));

  const order = [];
  const state = new Map(); // name → 'visiting' | 'done'
  const visit = (name) => {
    if (state.get(name) === 'done') return;
    if (state.get(name) === 'visiting') return; // cycle: keep declaration order
    state.set(name, 'visiting');
    for (const d of deps.get(name)) visit(d);
    state.set(name, 'done');
    order.push(name);
  };
  MODULES.forEach((m) => visit(m.name));
  if (order.length !== MODULES.length) throw new Error('build: topological sort lost modules');

  const parts = [
    '/* BELLADONNA — single-file bundle, generated by tools/build.mjs.\n' +
    '   Source of truth: the ES modules under js/. Edit those, then rebuild. */\n',
  ];
  for (const name of order) {
    const m = MODULES.find((x) => x.name === name);
    parts.push(`\n/* ── ${m.file} ── */\n`);
    parts.push(transform(m.name, m.file, source.get(m.name)));
  }
  const out = path.join(root, 'js', 'app.js');
  fs.writeFileSync(out, parts.join(''));
  return { out, size: fs.statSync(out).size };
}

const gif = buildOnceGif();
const bundle = buildBundle();
console.log(`gif     → assets/belladonna-once.gif  ${gif.stripped ? '(loop extension stripped)' : '(copied as-is)'}  ${gif.bytes} bytes`);
console.log(`bundle  → js/app.js  ${(bundle.size / 1024).toFixed(1)} kB  (${MODULES.length} modules)`);
