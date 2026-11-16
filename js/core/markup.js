/**
 * BELLADONNA — article body mini-markup → HTML
 *
 * Supported syntax (kept intentionally small, like old web zines):
 *   ##  Heading 2      ###  Heading 3
 *   >   Blockquote line (consecutive lines join)
 *   --- Section divider (renders a fleuron)
 *   **bold**   *italic*   `code`
 *   Blank line separates blocks; single newlines become <br>.
 */
import { esc, slugify } from './utils.js';

function inline(s) {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function renderBody(src = '') {
  const blocks = src.trim().split(/\n{2,}/);
  const html = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const first = lines[0];

    if (first.startsWith('## ')) {
      const text = first.slice(3);
      html.push(`<h2 id="${slugify(text)}">${inline(text)}</h2>`);
    } else if (first.startsWith('### ')) {
      html.push(`<h3>${inline(first.slice(4))}</h3>`);
    } else if (first.startsWith('> ')) {
      const quote = lines.map((l) => inline(l.replace(/^>\s?/, ''))).join('<br>');
      html.push(`<blockquote>${quote}</blockquote>`);
    } else if (first === '---') {
      html.push('<div class="fleuron" aria-hidden="true">❦</div>');
    } else if (first.startsWith('- ')) {
      const items = lines.map((l) => l.replace(/^-\s?/, ''));
      html.push(`<ul>${items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`);
    } else {
      html.push(`<p>${lines.map(inline).join('<br>')}</p>`);
    }
  }
  return html.join('\n');
}

/** Extract { id, text } pairs for the reader's table of contents. */
export function extractHeadings(src = '') {
  return src.trim().split(/\n{2,}/)
    .map((b) => b.split('\n')[0].trim())
    .filter((l) => l.startsWith('## '))
    .map((l) => {
      const text = l.slice(3);
      return { id: slugify(text), text };
    });
}
