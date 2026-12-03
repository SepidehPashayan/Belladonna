import { memo, useLayoutEffect, useRef } from "react";
import { createGarden } from "./garden";
import { useFrame, pointer } from "./motion";
import Floaters from "./Floaters";
import Bubbles from "./Bubbles";
import { SPRITES, LEAVES } from "./sprites";

/* The sign-in page keeps a few specimens of the chosen variety drifting around its edges,
   with the same cursor repulsion as the landing. x / y in % of the viewport, s in px. */
const ITEMS = [
  { id: "s1", kind: "leaf", x: 3, y: 33, s: 96, view: 1 },
  { id: "s2", x: 90, y: 29, s: 86, view: 0, flip: true },
  { id: "s3", kind: "leaf", x: 91, y: 60, s: 110, view: 2, flip: true },
  { id: "s4", x: 5, y: 63, s: 78, view: 3 },
];
const K = -14; // parallax, opposite to the cursor

function StageGarden() {
  const layer = useRef(null), garden = useRef(null);
  useLayoutEffect(() => {
    const g = createGarden(layer.current, { parallax: () => [pointer.sx * K, pointer.sy * K], spin: 0.12 });
    garden.current = g;
    const resize = () => g.measure();
    addEventListener("resize", resize);
    return () => { removeEventListener("resize", resize); g.kill(); };
  }, []);
  useFrame((time) => {
    if (!garden.current) return;
    layer.current.style.transform = `translate(${(pointer.sx * K).toFixed(2)}px, ${(pointer.sy * K).toFixed(2)}px)`;
    garden.current.frame(time);
  });
  const variety = localStorage.getItem("bd-variety") === "rosea" ? "rosea" : "atropa";
  return (
    <>
      <Bubbles />
      <Floaters ref={layer} className="edge" items={ITEMS} berries={SPRITES} leaves={LEAVES} variety={variety} />
    </>
  );
}
export default memo(StageGarden);
