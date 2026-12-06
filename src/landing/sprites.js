import roseViolet from "../assets/rose-violet.webp";
import roseRosea from "../assets/rose-rosea.webp";

export const ROSES = { atropa: roseViolet, rosea: roseRosea };

/* Decode both roses up-front so swapping them at the peak of the spin is instant. */
export function preloadSprites() {
  for (const src of [roseViolet, roseRosea]) { const im = new Image(); im.src = src; }
}