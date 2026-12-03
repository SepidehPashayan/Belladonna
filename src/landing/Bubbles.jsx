import { useEffect, useRef } from "react";
import { reducedMotion } from "./motion";

/* Endless lilac bubbles rising from the bottom edge: one every 400ms, 10-30px, 4-10s rise. */
export default function Bubbles({ className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const box = ref.current;
    if (!box || reducedMotion()) return;
    let id = 0;
    const spawn = (warm) => {
      if (document.hidden || box.childElementCount > 34) return;
      const b = document.createElement("i");
      const t = 4 + Math.random() * 6, s = Math.round(10 + Math.random() * 20);
      b.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;--o:${(0.2 + Math.random() * 0.4).toFixed(2)};--t:${t.toFixed(2)}s;animation-delay:${warm ? (-Math.random() * t).toFixed(2) : 0}s`;
      b.addEventListener("animationend", () => b.remove(), { once: true });
      box.appendChild(b);
    };
    for (let i = 0; i < 9; i++) spawn(true); // pre-warm so the screen is alive on first paint
    id = setInterval(spawn, 400);
    return () => { clearInterval(id); box.replaceChildren(); };
  }, []);
  return <div className={"bubbles " + className} ref={ref} aria-hidden="true" />;
}
