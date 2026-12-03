/* Pre-rendered 3D specimens (baked once with tools/sprites): the soda page's berries and leaves,
   lit offline and re-coloured with the brand palette only.
   Files: `assets/garden/berry-<variety>-<view>.webp` and `assets/garden/leaf-<variety>-<view>.webp`. */
import roseViolet from "../assets/rose-violet.webp";
import roseRosea from "../assets/rose-rosea.webp";

const files = import.meta.glob("../assets/garden/*.webp", { eager: true, import: "default" });
const pick = (name) => Object.keys(files)
  .filter((k) => k.includes(`/${name}-`))
  .sort((a, b) => +a.split("-").pop().split(".")[0] - +b.split("-").pop().split(".")[0])
  .map((k) => files[k]);

export const SPRITES = { atropa: pick("berry-atropa"), rosea: pick("berry-rosea") };
export const LEAVES = { atropa: pick("leaf-atropa"), rosea: pick("leaf-rosea") };
export const ROSES = { atropa: roseViolet, rosea: roseRosea };

/* Decode everything up-front so swapping a whole layer at the peak of the spin is instant. */
export function preloadSprites() {
  for (const src of [...SPRITES.atropa, ...SPRITES.rosea, ...LEAVES.atropa, ...LEAVES.rosea, roseViolet, roseRosea]) {
    const im = new Image(); im.src = src;
  }
}
