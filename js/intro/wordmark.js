/**
 * BELLADONNA — the garland
 * Thorn branches that flank the wordmark, with sharp protruding
 * spikes and deep-red roses nested at their ends. Drawn with the
 * same hand-ink technique as the flower.
 */

/* Thorn: a curved fang pointing up-right from its base point. */
export const THORN = 'M 0 0 C 5 -3 8 -8 9 -14 C 3 -10 0 -5 0 0 Z';

/* Small foliage leaf, filled. */
export const LEAF = 'M 0 0 C 9 -13 24 -18 35 -13 C 31 -2 17 7 4 8 C 2 5 0 2 0 0 Z';

/* A stylized rose: outer petals, inner corolla, spiral heart.
   `cls` gates when it blooms: bloom-el (wordmark, on .worded)
   or sprout-el (vine ring, on .framed). */
export function rose(x, y, sc, rot, bloomDelay, s, cls = 'bloom-el') {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">
    <path class="${cls}" style="--d:${s(bloomDelay)}s" d="M 14 20 C 26 10 42 6 52 10 C 48 21 32 30 18 29 Z" fill="#30243D" opacity="0"/>
    <path class="${cls}" style="--d:${s(bloomDelay + 0.1)}s" d="M 12 -14 C 20 -24 34 -26 42 -18 C 46 -8 40 4 28 6 C 20 7 14 2 12 -14 Z" fill="#30243D" opacity="0"/>
    <path class="${cls}" style="--d:${s(bloomDelay)}s" d="M 0 -26 C 15 -26 27 -14 27 1 C 27 16 14 27 -1 26 C -16 25 -27 13 -26 -2 C -25 -15 -13 -26 0 -26 Z" fill="url(#bellaRose)" opacity="0"/>
    <path class="${cls}" style="--d:${s(bloomDelay + 0.15)}s" d="M 0 -17 C 10 -17 18 -9 18 1 C 18 11 9 18 -1 17 C -11 16 -18 7 -17 -3 C -16 -12 -9 -17 0 -17 Z" fill="url(#bellaRoseIn)" opacity="0"/>
    <path class="${cls}" style="--d:${s(bloomDelay + 0.3)}s" d="M 0 1 C 5 -4 11 -1 10 4 C 9 9 2 12 -3 9 C -8 6 -8 -2 -3 -6 C 2 -10 9 -8 11 -3" fill="none" stroke="#D7D4DA" stroke-width="1.6" stroke-linecap="round" opacity="0"/>
  </g>`;
}

/* Thorn cluster: spikes along a branch, alternating sides. */
function thorns(list, baseDelay, s) {
  return list.map(([x, y, rot, flip], i) =>
    `<path class="bloom-el" style="--d:${s(baseDelay + i * 0.09)}s"
      d="${THORN}" fill="#30243D" stroke="rgba(185,169,196,0.35)" stroke-width="0.8"
      transform="translate(${x} ${y}) rotate(${rot}) ${flip ? 'scale(-1 1)' : ''} scale(0.9)" opacity="0"/>`
  ).join('');
}

/**
 * garlandSVG(scale) -> string  — one wide composition placed behind
 * the wordmark; the right half is a mirror of the left.
 */
export function garlandSVG(scale = 1) {
  const s = (v) => (v * scale).toFixed(2);

  const spineLow = 'M 52 168 C 150 138 250 148 350 128 C 390 120 410 118 424 114';
  const spineHigh = 'M 72 78 C 162 56 262 74 358 98 C 382 103 400 107 414 110';

  const D = 4.3;     // garland spines start drawing (as the wordmark letters land)
  const T = 1.3;     // thorns pop — relative to .worded
  const R = 1.5;     // roses bloom — relative to .worded

  const left = `
    <path class="dp" pathLength="1" d="${spineLow}" style="--d:${s(D)}s;--dur:${s(1.05)}s"/>
    <path class="dp" pathLength="1" d="${spineHigh}" style="--d:${s(D + 0.2)}s;--dur:${s(1.0)}s"/>
    ${thorns([
      [130, 146, -18, 0], [205, 141, 14, 1], [282, 132, -12, 0],
      [335, 126, 10, 1], [96, 156, -30, 0], [246, 137, -20, 1],
    ], T, s)}
    ${thorns([
      [150, 66, -14, 0], [230, 82, 12, 1], [306, 96, -10, 0],
    ], T + 0.25, s)}
    ${rose(64, 158, 1.0, -8, R, s)}
    ${rose(84, 86, 0.62, 10, R + 0.2, s)}
    <path class="bloom-el" style="--d:${s(R + 0.1)}s" d="${LEAF}" fill="#30243D"
      transform="translate(96 168) rotate(24) scale(0.9)" opacity="0"/>
  `;

  return `<svg viewBox="0 0 820 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="bellaRose" cx="0.5" cy="0.4" r="0.8">
      <stop offset="0" stop-color="#C44F68"/>
      <stop offset="1" stop-color="#8E2C44"/>
    </radialGradient>
    <radialGradient id="bellaRoseIn" cx="0.5" cy="0.4" r="0.8">
      <stop offset="0" stop-color="#D96A82"/>
      <stop offset="1" stop-color="#8E2C44"/>
    </radialGradient>
  </defs>
  <g class="garland-art">${left}</g>
  <g class="garland-art" transform="translate(820 0) scale(-1 1)">${left}</g>
</svg>`;
}
