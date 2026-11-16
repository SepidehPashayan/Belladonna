/**
 * BELLADONNA — 404
 */
import { el } from '../core/utils.js';
import { BRAND } from '../config.js';

export function render() {
  const root = el('div', { class: 'view container' },
    el('div', { class: 'empty', style: { margin: '6rem auto', maxWidth: '560px' } },
      el('span', { class: 'glyph', 'aria-hidden': 'true' }, '❦'),
      el('h3', {}, 'This path grows nowhere'),
      el('p', {}, 'The page you were looking for withered, or never took root. Follow a living trail below.'),
      el('div', { style: { display: 'flex', gap: '0.7rem', marginTop: '1.4rem', flexWrap: 'wrap', justifyContent: 'center' } },
        el('a', { class: 'btn btn-primary btn-sm', href: '#/' }, 'Back to the journal'),
        el('a', { class: 'btn btn-sm', href: '#/library' }, 'My library'),
      ),
    ),
  );
  return { root, title: `Lost in the garden — ${BRAND}` };
}
