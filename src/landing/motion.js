import { useEffect } from "react";

/* One shared pointer + one requestAnimationFrame loop for every ambient layer
   (rose tilt, parallax, floaters), so the page runs a single tick per frame. */
export const pointer = { x: 0, y: 0, px: -9e3, py: -9e3, sx: 0, sy: 0 };
const fns = new Set();
let raf = 0;
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function tick(t) {
  raf = requestAnimationFrame(tick);
  pointer.sx += (pointer.x - pointer.sx) * 0.05; // cursor smoothing (lerp 0.05)
  pointer.sy += (pointer.y - pointer.sy) * 0.05;
  const time = t * 0.001;
  fns.forEach((fn) => fn(time));
}

export function useFrame(fn) {
  useEffect(() => {
    if (reducedMotion()) return;
    const move = (e) => {
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
      pointer.px = e.clientX; pointer.py = e.clientY;
    };
    const out = () => { pointer.px = pointer.py = -9e3; };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", out);
    fns.add(fn);
    if (!raf) raf = requestAnimationFrame(tick);
    return () => {
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", out);
      fns.delete(fn);
      if (!fns.size) { cancelAnimationFrame(raf); raf = 0; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
