/**
 * BELLADONNA — toasts & confirmation modal
 */
import { el } from './utils.js';

/* ---------- Toasts ---------- */

let toastRoot = null;

function ensureToastRoot() {
  if (!toastRoot || !toastRoot.isConnected) {
    toastRoot = el('div', { class: 'toast-root', role: 'status', 'aria-live': 'polite' });
    document.body.append(toastRoot);
  }
  return toastRoot;
}

const ICONS = {
  bookmark: '<path d="M6 3h12v18l-9-5-9 5V3z" transform="scale(0.92) translate(1 -1)"/>',
  heart: '<path d="M12 21s-7.5-4.7-10-9.3C.6 8 2.4 4.5 6 4.5c2.2 0 3.7 1.2 6 3.8 2.3-2.6 3.8-3.8 6-3.8 3.6 0 5.4 3.5 4 7.2C19.5 16.3 12 21 12 21z"/>',
  check: '<path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  publish: '<path d="M5 12h14M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  theme: '<path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/>',
  info: '<path d="M12 10v6M12 6.5v.01" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
};

function iconSvg(name) {
  return `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`;
}

export function toast(message, { icon = 'check', tone = '' } = {}) {
  const root = ensureToastRoot();
  const node = el('div', { class: `toast ${tone ? `t-${tone}` : ''}` },
    el('span', { class: 't-icon', html: iconSvg(icon) }),
    el('span', { text: message }),
  );
  root.append(node);
  setTimeout(() => {
    node.classList.add('is-leaving');
    node.addEventListener('animationend', () => node.remove(), { once: true });
    setTimeout(() => node.remove(), 600); // safety
  }, 2600);
}

/* ---------- Confirm modal ---------- */

let modalRoot = null;

function ensureModalRoot() {
  if (!modalRoot || !modalRoot.isConnected) {
    modalRoot = el('div', { class: 'modal-root' });
    document.body.append(modalRoot);
  }
  return modalRoot;
}

/**
 * confirmModal({ title, message, confirmText, danger }) -> Promise<boolean>
 */
export function confirmModal({
  title = 'Are you sure?',
  message = '',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    const root = ensureModalRoot();

    const finish = (result) => {
      scrim.classList.add('is-leaving');
      scrim.addEventListener('animationend', () => { scrim.remove(); lastFocus?.focus?.(); }, { once: true });
      document.removeEventListener('keydown', onKey, true);
      resolve(result);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); finish(false); }
      if (e.key === 'Enter') { e.stopPropagation(); finish(true); }
    };

    const lastFocus = document.activeElement;

    const scrim = el('div', {
      class: 'modal-scrim',
      role: 'presentation',
      onclick: (e) => { if (e.target === scrim) finish(false); },
    },
      el('div', {
        class: 'modal',
        role: 'alertdialog',
        'aria-modal': 'true',
        'aria-label': title,
      },
        el('h3', { text: title }),
        message ? el('p', { text: message }) : null,
        el('div', { class: 'modal-actions' },
          el('button', { class: 'btn btn-ghost btn-sm', onclick: () => finish(false) }, cancelText),
          el('button', {
            class: `btn btn-sm ${danger ? 'btn-rose' : 'btn-primary'}`,
            onclick: () => finish(true),
          }, confirmText),
        ),
      ),
    );

    root.append(scrim);
    document.addEventListener('keydown', onKey, true);
    scrim.querySelector('button.btn-primary, button.btn-rose')?.focus();
  });
}
