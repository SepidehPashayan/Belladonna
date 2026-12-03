import { memo, forwardRef } from "react";

/* A parallax layer of floating crystal specimens. `scale` sizes the boxes for the viewport; `compact` = stacked layout.
   `items`: { id, x, y (% of the layer), s (px box), view (sprite angle), kind: "leaf" | berry, flip, o (opacity) } */
const Floaters = forwardRef(function Floaters({ className = "", items, berries, leaves, variety, scale = 1, compact }, ref) {
  return (
    <div className={"layer " + className} ref={ref} aria-hidden="true">
      {items.map((f) => {
        const set = (f.kind === "leaf" ? leaves : berries)[variety] || [];
        const src = set.length ? set[f.view % set.length] : null; // `view` wraps, so a set may hold 1 or many angles
        return (
          <div key={f.id} className="floater" data-f={f.id} data-x={f.x} data-y={f.y} style={{ left: f.x + "%", top: f.y + "%", width: Math.round(f.s * scale), height: Math.round(f.s * scale), opacity: f.o }}>
            <div className="floater-in">
              {src && <img src={src} alt="" draggable={false} style={f.flip ? { transform: "scaleX(-1)" } : undefined} />}
            </div>
          </div>
        );
      })}
    </div>
  );
});
export default memo(Floaters);
