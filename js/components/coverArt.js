/**
 * BELLADONNA — cover plates
 * Clean, minimal, deterministic: a soft violet gradient, one large
 * brand flower mark inked at the centre, and a quiet vignette.
 * No random scatter — every plate looks like the same press.
 */
import { hashStr, mulberry32 } from '../core/utils.js';

let counter = 0;

/* The brand flower — cropped from the landing GIF's final frame. */
function brandMark(w, h) {
  const side = Math.min(w, h) * 0.52;
  const x = (w - side) / 2;
  const y = (h - side) / 2;
  return `<image href="assets/flower.png" x="${x.toFixed(0)}" y="${y.toFixed(0)}"
    width="${side.toFixed(0)}" height="${side.toFixed(0)}" opacity="0.92"/>`;
}

/**
 * coverSVG(seed, { w, h }) -> svg string
 */
export function coverSVG(seed = 'belladonna', { w = 800, h = 1000 } = {}) {
  const rnd = mulberry32(hashStr(String(seed)));
  const id = `cv${(counter++).toString(36)}${hashStr(String(seed) + counter).toString(36).slice(0, 5)}`;

  // Quiet hue drift within the violet family
  const hue = 258 + rnd() * 30;
  const hue2 = hue + 16 + rnd() * 18;
  const bg1 = `hsl(${hue.toFixed(0)} 32% 10%)`;
  const bg2 = `hsl(${hue2.toFixed(0)} 36% 17%)`;

  // One soft glow behind the mark
  const gx = (0.36 + rnd() * 0.28) * w;
  const gy = (0.38 + rnd() * 0.2) * h;

  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="${bg1}"/>
      <stop offset="1" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="${id}glow">
      <stop offset="0" stop-color="hsl(${(hue2 + 12).toFixed(0)} 46% 36%)" stop-opacity="0.5"/>
      <stop offset="1" stop-color="hsl(${(hue2 + 12).toFixed(0)} 46% 36%)" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}vig" cx="0.5" cy="0.45" r="0.9">
      <stop offset="0.6" stop-color="#0B0710" stop-opacity="0"/>
      <stop offset="1" stop-color="#0B0710" stop-opacity="0.5"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${id}bg)"/>
  <circle cx="${gx.toFixed(0)}" cy="${gy.toFixed(0)}" r="${(w * 0.34).toFixed(0)}" fill="url(#${id}glow)"/>
  ${brandMark(w, h)}
  <rect width="${w}" height="${h}" fill="url(#${id}vig)"/>
  <rect width="${w}" height="${h}" fill="none" stroke="rgba(185,169,196,0.12)" stroke-width="2"/>
</svg>`;
}
