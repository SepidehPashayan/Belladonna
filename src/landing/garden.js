import gsap from "gsap";
import { pointer } from "./motion";

const TAU = Math.PI * 2;
/* Float period per specimen, seconds (index-based, as the original). */
const FLOAT_DUR = [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10];

/* Attach the float + pointer-repulsion engine to the `.floater` nodes React rendered inside `layer`.
   Repulsion: 400px radius, 80px strength, 0.1 lerp; the closer the cursor, the faster the spin (up to 6x).
   `parallax()` returns the layer's current parallax shift so screen positions stay exact. */
export function createGarden(layer, { repel = true, parallax = () => [0, 0], amp = 15, sway = 6, spin = 0.2 } = {}) {
  const items = [...layer.querySelectorAll(".floater")].map((el, i) => ({
    el, inner: el.firstElementChild, i,
    rx: 0, ry: 0, a: Math.random() * 360, bx: 0, by: 0, // repulsion offset, spin angle, base offset
    o: parseFloat(el.style.opacity) || 1, ox: 0, oy: 0, w: 0, // own opacity + untransformed layout box
  }));
  let hold = false; // true while GSAP owns the nodes (implode / explode)
  const tls = [];

  const measure = () => items.forEach((b) => { b.ox = b.el.offsetLeft; b.oy = b.el.offsetTop; b.w = b.el.offsetWidth; });
  measure();

  const frame = (time) => {
    const [px, py] = parallax();
    for (const b of items) {
      let speed = 1;
      if (!hold) {
        let tx = 0, ty = 0;
        if (repel) {
          const dx = pointer.px - (b.ox + b.w / 2 + b.rx + b.bx + px);
          const dy = pointer.py - (b.oy + b.w / 2 + b.ry + b.by + py);
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < 400) {
            const force = (400 - d) / 400;
            tx = (dx / d) * force * -80;
            ty = (dy / d) * force * -80;
            speed = 1 + force * 5;
          }
        }
        b.rx += (tx - b.rx) * 0.1;
        b.ry += (ty - b.ry) * 0.1;
        b.el.style.transform = `translate(${b.rx + b.bx}px, ${b.ry + b.by}px)`;
      }
      b.a += spin * speed;
      const phase = (time + b.i * 0.7) * (TAU / FLOAT_DUR[b.i % 9]);
      b.inner.style.transform = `translateY(${Math.sin(phase) * amp}px) rotate(${b.a + Math.cos(phase) * sway}deg)`;
    }
  };

  /* Impode every specimen to the centre of the screen (0.5s), call `onPeak` once while they are
     invisible, hold 0.3s, then explode to new random offsets (+-100px) with an elastic settle (0.9s). */
  const burst = (onPeak, onDone) => {
    if (hold || !items.length) { onPeak && onPeak(); onDone && onDone(); return; }
    hold = true;
    let peak = 0, done = 0;
    for (const b of items) {
      const cx = innerWidth / 2 - b.ox - b.w / 2, cy = innerHeight / 2 - b.oy - b.w / 2;
      const nx = (Math.random() - 0.5) * 200, ny = (Math.random() - 0.5) * 200;
      gsap.set(b.el, { x: b.rx + b.bx, y: b.ry + b.by, rotation: 0 });
      tls.push(gsap.timeline()
        .to(b.el, { x: cx, y: cy, rotation: 45, scale: 0.1, opacity: 0, duration: 0.5, ease: "power2.in", onComplete: () => { if (!peak++) onPeak && onPeak(); } })
        .to(b.el, { duration: 0.3 })
        .to(b.el, { x: nx, y: ny, rotation: 0, scale: 1, opacity: b.o, duration: 0.9, ease: "back.out(1.5)", onComplete: () => {
          b.rx = b.ry = 0; b.bx = nx; b.by = ny;
          if (++done === items.length) { hold = false; onDone && onDone(); }
        } }));
    }
  };

  const kill = () => { tls.forEach((t) => t.kill()); hold = false; };
  return { frame, burst, measure, kill, get busy() { return hold; } };
}
