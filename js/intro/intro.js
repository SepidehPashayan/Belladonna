/**
 * BELLADONNA — landing intro controller
 * Sequence: the GIF blooms at the exact centre → a glowing violet
 * pen hand-draws a thorned vine ring around it → glow rises → the
 * gothic wordmark fades in beneath, framed by branches and red
 * roses → tagline → smooth crossfade into the site.
 * Everything is cancellable (click / Enter / Esc / Skip), respects
 * prefers-reduced-motion, and shortens on repeat visits.
 */
import { BRAND, TAGLINE } from '../config.js';
import { garlandSVG } from './wordmark.js';

const SESSION_KEY = 'bella:intro-seen';
/* Play-once version (loop extension stripped at build). Falls back
   to the looping original if the build hasn't been run. */
const GIF_SRC = 'assets/belladonna-once.gif';
const GIF_FALLBACK = 'assets/belladonna.gif';

/* Base timeline (seconds, first visit). Everything scales together. */
const PHASES = {
  gif: 0.15,      // GIF blooms
  framed: 2.7,    // (reserved) vine phase
  glow: 3.0,      // halo rises behind the plate
  word: 3.5,      // first letter of the wordmark
  letterStagger: 0.065,
  enter: 10.6,    // auto-enter — a long, calm hold on the finished plate
};
/* Repeat visits are a little shorter, but never rushed. */
const REPEAT_SCALE = 0.72;

export function runIntro(mount) {
  return new Promise((resolve) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = (() => {
      try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch { return false; }
    })();

    const scale = reduced ? 0 : seen ? REPEAT_SCALE : 1;
    const at = (baseSeconds) => baseSeconds * scale * 1000;

    /* ---------- build ---------- */
    const overlay = document.createElement('div');
    overlay.className = 'intro';
    overlay.setAttribute('role', 'presentation');

    const spores = document.createElement('div');
    spores.className = 'intro-spores';
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement('i');
      dot.style.left = `${8 + ((i * 37 + 13) % 84)}%`;
      dot.style.top = `${18 + ((i * 53 + 29) % 64)}%`;
      dot.style.setProperty('--sd', `${(i * 1.1) % 6}s`);
      dot.style.animationDuration = `${7 + (i % 4) * 1.6}s`;
      spores.append(dot);
    }

    /* — the centrepiece: the reference GIF, large and blended — */
    const visual = document.createElement('div');
    visual.className = 'intro-visual';
    const gif = document.createElement('img');
    gif.src = GIF_SRC;
    gif.alt = 'Atropa belladonna — botanical illustration';
    gif.decoding = 'async';
    gif.addEventListener('error', () => {
      if (gif.src.endsWith(GIF_SRC)) gif.src = GIF_FALLBACK;
    });
    gif.style.setProperty('--d', `${(PHASES.gif * scale).toFixed(2)}s`);
    visual.append(gif);

    /* — the wordmark with its thorn-and-rose garland —
       uppercase blackletter, like the reference plate. */
    const wordmark = document.createElement('div');
    wordmark.className = 'wordmark';
    wordmark.setAttribute('aria-hidden', 'true');
    [...BRAND].forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 'wl';
      span.textContent = ch;
      span.style.setProperty('--d', `${((PHASES.word + i * PHASES.letterStagger) * scale).toFixed(2)}s`);
      wordmark.append(span);
    });

    const word = document.createElement('div');
    word.className = 'intro-word';
    const garland = document.createElement('div');
    garland.className = 'garland';
    garland.innerHTML = garlandSVG(scale);
    const rule = document.createElement('div');
    rule.className = 'intro-rule';
    rule.style.setProperty('--d', `${(1.15 * scale).toFixed(2)}s`); // relative to .worded
    const tagline = document.createElement('p');
    tagline.className = 'intro-tagline';
    tagline.textContent = TAGLINE;
    tagline.style.setProperty('--d', `${(1.55 * scale).toFixed(2)}s`); // relative to .worded
    word.append(garland, wordmark, rule, tagline);

    const stage = document.createElement('div');
    stage.className = 'intro-stage';
    stage.append(visual, word);

    const halo = document.createElement('div');
    halo.className = 'intro-halo';

    const hint = document.createElement('div');
    hint.className = 'intro-hint';
    hint.style.setProperty('--d', `${(2.35 * scale).toFixed(2)}s`); // relative to .worded
    hint.textContent = '— click anywhere, or press enter —';

    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'intro-skip';
    skip.textContent = 'Skip';
    skip.addEventListener('click', (e) => { e.stopPropagation(); enter(); });

    overlay.append(spores, halo, stage, hint, skip);
    mount.append(overlay);
    document.documentElement.classList.add('intro-active');

    /* ---------- timeline ---------- */
    const timers = [];
    const later = (ms, fn) => { if (ms > 0) timers.push(setTimeout(fn, ms)); };

    let entered = false;

    function enter() {
      if (entered) return;
      entered = true;
      timers.forEach(clearTimeout);
      overlay.classList.add('framed', 'glowing', 'worded');
      overlay.classList.add('is-leaving');
      try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* ignore */ }
      document.documentElement.classList.remove('intro-active');
      window.removeEventListener('keydown', onKey);

      /* Resolve immediately: the site rises *behind* the fading
         overlay for a true crossfade, then the overlay removes itself. */
      resolve();
      const done = () => overlay.remove();
      overlay.addEventListener('animationend', done, { once: true });
      setTimeout(done, 1200); // safety net
    }

    function onKey(e) {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        enter();
      }
    }

    overlay.addEventListener('click', enter);
    window.addEventListener('keydown', onKey);

    if (reduced) {
      /* Land on the finished still-frame, hold briefly, transition in. */
      overlay.classList.add('framed', 'glowing', 'worded');
      hint.style.setProperty('--d', '0.2s');
      setTimeout(enter, 1600);
    } else {
      later(at(PHASES.framed), () => overlay.classList.add('framed'));
      later(at(PHASES.glow), () => overlay.classList.add('glowing'));
      later(at(PHASES.word + 0.1), () => overlay.classList.add('worded'));
      later(at(PHASES.enter), enter);
    }
  });
}
