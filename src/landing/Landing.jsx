import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useDB } from "../store.jsx";
import flower from "../assets/flower.png";
import wordmark from "../assets/wordmark.webp";
import stillViolet from "../assets/rose-violet-still.webp";
import stillRosea from "../assets/rose-rosea-still.webp";
import { useFrame, pointer, reducedMotion } from "./motion";
import { createGarden } from "./garden";
import Floaters from "./Floaters";
import Bubbles from "./Bubbles";
import { SPRITES, LEAVES, ROSES, preloadSprites } from "./sprites";
import "./landing.css";

gsap.ticker.lagSmoothing(0); // follow the clock: a slow frame skips ahead instead of slowing the choreography

const TAU = Math.PI * 2;

/* Two varieties of the same flower. Every colour is a brand token or a mix of tokens only:
   inner = muted ⊕ violet (rose ⊕ violet for Rosea), mid = violet, outer = bg. */

const VARIETIES = {
  atropa: {
    label: "Atropa",
    tag: "Midnight violet",
    tilt: -14,
    bg: {
      inner: "#554269",
      mid: "#30243d",
      outer: "#17121d"
    }
  },

  rosea: {
    label: "Rosea",
    tag: "Crimson thorn",
    tilt: 14,
    bg: {
      inner: "#f2c5bd",
      mid: "#d98f82",
      outer: "#9d4d50"
    }
  }
};

const ORDER = ["atropa", "rosea"];
const STILLS = { atropa: stillViolet, rosea: stillRosea };

/* The header nav doubles as a tiny story: each item swaps the pitch in the left column. */
const CHAPTERS = [
  { id: "home", label: "Home", title: ["Dark", "Academia"], text: "A research library with teeth. Queue papers, distil them into private notes, and share only with the people who matter." },
  { id: "library", label: "Library", title: ["Tame", "The Pile"], text: "Every paper in one quiet place. Filter by category and reading status, search by title, author or DOI, and watch the queue shrink." },
  { id: "notes", label: "Notes", title: ["Private", "By Design"], text: "Annotations that stay yours. Not recipients, not admins — nobody reads your notes but you." },
  { id: "sharing", label: "Sharing", title: ["Share", "On Purpose"], text: "Pass a paper to a peer by name or email and revoke it any time. They see the article — never your notes." },
  { id: "reviews", label: "Reviews", title: ["Peer", "Reviews"], text: "Section-level comments on the abstract, methods or results, pinned to the exact page you mean." },
];

/* Specimens. s = box size in px on a 1440×900 stage (scaled to the viewport); x / y are positions in %
   for the compact stacked layout — on desktop, compose() below anchors every specimen instead. */
const FG = [
  { id: "b1", x: -3, y: 13, s: 220, view: 0 },
  { id: "b2", x: 62, y: 43, s: 110, view: 0, flip: true },
  { id: "b3", x: 75, y: 17, s: 270, view: 0, flip: true },
  { id: "b4", x: 2, y: 62, s: 150, view: 0, flip: true },
  { id: "b5", x: 5, y: 49, s: 130, view: 0 },
  { id: "b6", x: 63, y: 5, s: 180, view: 0, flip: true },
];
const BG = [
  { id: "b7", x: 30, y: 70, s: 90, view: 0, o: 0.7 },
  { id: "b8", x: 58, y: 8, s: 80, view: 0, o: 0.6 },
  { id: "b9", x: 84, y: 43, s: 90, view: 0, o: 0.7 },
];
const LEAF_ITEMS = [
  { id: "l1", kind: "leaf", x: 62, y: 5, s: 110, view: 0 },
  { id: "l2", kind: "leaf", x: 84, y: 50, s: 170, view: 1, o: 0.4 },
  { id: "l3", kind: "leaf", x: 8, y: 36, s: 120, view: 2 },
  { id: "l4", kind: "leaf", x: 34, y: 83, s: 150, view: 3, o: 0.3, flip: true },
];
const COMPACT = 900; // px: below this the stage stacks and the specimens use their % positions
const scaleFor = (w, h) => Math.min(1.2, Math.max(0.5, Math.min(w / 1440, h / 900)));

/* Desktop composition: each specimen is anchored to the copy, the lockup and the cards, so nothing
   covers a word at any viewport. (cx, cy) is the centre of the visible body — a berry's body sits at
   67% of its box height and is ~50% of it wide, the stem takes the top. */
function compose(root, k) {
  const q = (sel) => root.querySelector(sel);
  const box = (el) => { let x = 0, y = 0; for (let e = el; e && e !== root; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y, w: el.offsetWidth, b: y + el.offsetHeight, r: x + el.offsetWidth, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 }; };
  const T = box(q(".l-title")), D = box(q(".l-desc")), C = box(q(".l-cta")), W = box(q(".l-award"));
  const R = box(q(".rose-wrap")), M = box(q(".l-mark")), K = box(q(".l-cards")), N = box(q(".l-arrows")), S = box(q(".l-title.l-side"));
  const size = (id) => q(`[data-f="${id}"]`).offsetWidth;
  const half = (id) => 0.335 * size(id);
  const put = (id, cx, cy, body = 0.5) => { const el = q(`[data-f="${id}"]`), s = el.offsetWidth; el.style.left = `${cx - s / 2}px`; el.style.top = `${cy - body * s}px`; };
  const berry = (id, cx, cy) => put(id, cx, cy, 0.67);
  berry("b1", D.r + 25 * k, T.y - 45 * k + half("b1"));                                   // tucked at the rose's upper-left
  berry("b2", R.x + 0.25 * R.w, M.y - 10 * k - half("b2"));                               // under the rose's left leaf
  berry("b3", R.r + 0.78 * size("b3"), K.b + 55 * k + half("b3"));                        // right of the rose, under the cards
  berry("b4", C.x - 8 * k + 0.25 * size("b4"), W.y - 10 * k - half("b4"));                // bottom-left, above the award
  berry("b5", (C.r + M.x) / 2 + 20 * k, (C.b + W.y) / 2);                                 // between the button and the wordmark
  berry("b6", K.x - 30 * k - 0.25 * size("b6"), K.b - 115 * k + half("b6"));              // just left of the cards
  berry("b7", M.x - 58 * k, M.cy); berry("b8", R.r - 110 * k, R.y + 90 * k); berry("b9", K.r - 110 * k, N.b + 95 * k);
  put("l1", D.r - 115 * k, T.y - 40 * k); put("l2", K.r - 150 * k, (N.b + S.y) / 2); put("l3", M.cx + 6 * k, M.b + 12 * k); put("l4", M.x - 60 * k, M.b + 52 * k);
}

export default function Landing() {
  const { me, logout } = useDB();
  const nav = useNavigate();
  const [variety, setVariety] = useState(() => { const v = localStorage.getItem("bd-variety"); return ORDER.includes(v) ? v : "atropa"; });
  const [chapter, setChapter] = useState(0);
  const [vp, setVp] = useState(() => ({ w: innerWidth, h: innerHeight }));
  const k = scaleFor(vp.w, vp.h), compact = vp.w <= COMPACT;
  const kRef = useRef(k); kRef.current = k;
  const root = useRef(null), turn = useRef(null), roseWrap = useRef(null), center = useRef(null), copy = useRef(null), fgRef = useRef(null), bgRef = useRef(null), leavesRef = useRef(null);
  const st = useRef({ spin: 0, tilt: 0, busy: false, leaving: false, gardens: [], frame: null, ctx: null, chapterSeen: false }).current;
  st.tilt = VARIETIES[variety].tilt;

  const next = me ? (me.role === "admin" ? "/admin" : "/library") : "/login";
  const c = CHAPTERS[chapter];

  useEffect(() => {
    localStorage.setItem("bd-variety", variety);
    document.documentElement.dataset.variety = variety;
    // Atropa is the violet dark mode; Rosea is the warm rose-and-honey light mode.
    const theme = variety === "atropa" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bd-theme", theme);
  }, [variety]);
  useEffect(preloadSprites, []);
  useEffect(() => {
    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setVp({ w: innerWidth, h: innerHeight })); };
    addEventListener("resize", onResize);
    return () => { removeEventListener("resize", onResize); cancelAnimationFrame(raf); };
  }, []);

  /* ---- choreography: tilt, parallax, repulsion, variety switch, exit ---- */
  useLayoutEffect(() => {
    const el = root.current;
    el.classList.add("is-loading"); // holds everything in the dark until the reveal below
    const par = (k) => () => [pointer.sx * k, pointer.sy * k];
    const fg = createGarden(fgRef.current, { parallax: par(60) });
    const bg = createGarden(bgRef.current, { parallax: par(-30) });
    const leaves = createGarden(leavesRef.current, { repel: false, parallax: par(-15), spin: 0.08 });
    st.gardens = [fg, bg];
    st.layout = () => {
      if (innerWidth > COMPACT) compose(el, kRef.current);
      else el.querySelectorAll(".floater").forEach((f) => { f.style.left = f.dataset.x + "%"; f.style.top = f.dataset.y + "%"; }); // compact: back to % positions
      fg.measure(); bg.measure(); leaves.measure();
    };
    st.layout();

    // One tick per frame: the rose tracks the cursor (3D tilt + drift + bob), layers parallax, specimens float.
    st.frame = (time) => {
      const bob = Math.sin((time * TAU) / 6) * 14;
      turn.current.style.transform = `translate3d(${(pointer.sx * 34).toFixed(2)}px, ${(pointer.sy * 24 + bob).toFixed(2)}px, 0) perspective(1100px) rotateY(${(-pointer.sx * 28).toFixed(2)}deg) rotateX(${(-pointer.sy * 16).toFixed(2)}deg) rotate(${(st.tilt + st.spin).toFixed(2)}deg)`;
      fgRef.current.style.transform = `translate(${(pointer.sx * 60).toFixed(2)}px, ${(pointer.sy * 60).toFixed(2)}px)`;
      bgRef.current.style.transform = `translate(${(pointer.sx * -30).toFixed(2)}px, ${(pointer.sy * -30).toFixed(2)}px)`;
      leavesRef.current.style.transform = `translate(${(pointer.sx * -15).toFixed(2)}px, ${(pointer.sy * -15).toFixed(2)}px)`;
      fg.frame(time); bg.frame(time); leaves.frame(time);
    };

    // Reveal — starts once the fonts and images are decoded (capped at 1.6s), so on a slow machine it
    // doesn't play in slow motion: the rose blooms out of the dark, the wordmark lands under it,
    // the garden and the columns drift in.
    const decoded = Promise.all([document.fonts?.ready, ...[...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {}))]);
    let alive = true;
    Promise.race([decoded, new Promise((r) => setTimeout(r, 1600))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!alive) return;
      el.classList.remove("is-loading");
      st.ctx = gsap.context(() => {
        gsap.timeline({ defaults: { ease: "power3.out" } })
          .from(".aura", { opacity: 0, duration: 2.4 }, 0.05)
          .from(".rose-wrap", { opacity: 0, scale: 0.7, filter: "blur(26px)", duration: 2.1, clearProps: "filter" }, 0.2)
          .from([".layer", ".bubbles"], { opacity: 0, duration: 1.8 }, 0.5)
          .from(".l-top", { y: -26, opacity: 0, duration: 1 }, 0.35)
          .from(".l-mark", { opacity: 0, y: 14, duration: 1.5 }, 0.9)
          .from(".l-left > *", { opacity: 0, x: -44, stagger: 0.09, duration: 1, onComplete: () => { st.chapterSeen = true; } }, 0.55)
          .from(".l-right > *", { opacity: 0, x: 44, stagger: 0.12, duration: 1 }, 0.7);
      }, el);
    })));
    return () => {
      alive = false;
      if (st.ctx) st.ctx.revert();
      fg.kill(); bg.kill(); leaves.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((time) => st.frame && st.frame(time));
  useLayoutEffect(() => { st.layout && st.layout(); }, [k]); // the boxes were just re-sized: re-anchor and re-measure

  // Chapter swap: the pitch lifts out, the next one rises in.
  const study = (i) => {
    if (i === chapter || !st.chapterSeen) return;
    st.chapterSeen = false;
    st.ctx.add(() => gsap.to(copy.current, { opacity: 0, y: -16, duration: 0.22, ease: "power2.in", onComplete: () => setChapter(i) }));
  };
  const firstPaint = useRef(true);
  useLayoutEffect(() => {
    if (firstPaint.current) { firstPaint.current = false; return; } // the opening paint is part of the reveal
    st.ctx.add(() => gsap.fromTo(copy.current, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", onComplete: () => { st.chapterSeen = true; } }));
  }, [chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Variety switch: the ground morphs, the rose spins 720° behind a motion blur and swaps its colour at
     the peak, and every specimen implodes to the centre, changes species and bursts back out. */
  const switchVariety = (id) => {
    if (!st.ctx || st.busy || st.leaving || id === variety) return;
    st.busy = true;
    const v = VARIETIES[id];
    st.ctx.add(() => {
      gsap.to(root.current, { "--bg-inner": v.bg.inner, "--bg-mid": v.bg.mid, "--bg-outer": v.bg.outer, duration: 1.5, ease: "power2.inOut" });
      const o = { val: 0, blur: 0 };
      const paint = () => { st.spin = o.val; roseWrap.current.style.filter = o.blur > 0.05 ? `blur(${o.blur.toFixed(2)}px)` : "none"; };
      gsap.to(o, { val: 360, blur: 15, duration: 0.6, ease: "power2.in", onUpdate: paint, onComplete: () => {
        st.tilt = v.tilt;
        setVariety(id); // swap at the peak
        gsap.to(o, { val: 720, blur: 0, duration: 1.5, ease: "back.out(0.7)", onUpdate: paint, onComplete: paint });
      } });
      let pending = st.gardens.length;
      st.gardens.forEach((g) => g.burst(
        () => { center.current.style.zIndex = 120; }, // the new specimens pour out from behind the rose
        () => { if (!--pending) { st.busy = false; center.current.style.zIndex = ""; } },
      ));
    });
  };

  /* Exit: everything is pulled into the rose, which blooms out into a blur — then the next page opens. */
  const leave = (to) => {
    if (!st.ctx || st.leaving) return;
    st.leaving = true;
    st.ctx.add(() => {
      gsap.timeline()
        .to(".l-left > *", { opacity: 0, x: -60, duration: 0.4, ease: "power2.in", stagger: 0.03 }, 0)
        .to(".l-right > *", { opacity: 0, x: 60, duration: 0.4, ease: "power2.in", stagger: 0.03 }, 0)
        .to(".l-top", { y: -26, opacity: 0, duration: 0.4, ease: "power2.in" }, 0)
        .to(".l-mark", { opacity: 0, y: 24, duration: 0.35, ease: "power2.in" }, 0)
        .to(".rose-wrap", { scale: 2.6, opacity: 0, filter: "blur(30px)", duration: 0.9, ease: "power3.in" }, 0.1)
        .to(".aura", { opacity: 0, duration: 0.9 }, 0.15)
        .to([fgRef.current, bgRef.current, leavesRef.current, ".bubbles"], { opacity: 0, duration: 0.55 }, 0.25)
        .call(() => nav(to), null, 0.82);
      st.gardens.forEach((g) => g.burst());
    });
  };
  const enter = () => leave(next);
  const signOut = () => logout();
  const other = ORDER[(ORDER.indexOf(variety) + 1) % ORDER.length];
  useEffect(() => {
    const key = (e) => { if (e.key === "Enter" && !e.target.closest("input, textarea, select, button")) enter(); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  return (
    <div className="landing" ref={root} data-variety={variety}>
      <Bubbles />
      <Floaters className="leaves" ref={leavesRef} items={LEAF_ITEMS} berries={SPRITES} leaves={LEAVES} variety={variety} scale={k} compact={compact} />
      <Floaters className="bg" ref={bgRef} items={BG} berries={SPRITES} leaves={LEAVES} variety={variety} scale={k} compact={compact} />

      {/* Centre lockup: the crystal rose, turning, with the name resting under it */}
      <div className="l-center" ref={center}>
        <div className="lockup">
          <div className="aura" />
          <div className="rose-wrap" ref={roseWrap}>
            <div className="rose-turn" ref={turn}>
              <img className="l-rose v-atropa" src={ROSES.atropa} alt="Crystal rose" draggable={false} />
              <img className="l-rose v-rosea" src={ROSES.rosea} alt="" draggable={false} />
            </div>
          </div>
          <img className="l-mark" src={wordmark} alt="Belladonna" draggable={false} />
        </div>
      </div>

      <header className="l-top">
        <Link to="/" className="l-logo" aria-label="Belladonna home"><img src={flower} alt="" /><span>Belladonna</span></Link>
        <nav className="l-nav" aria-label="Highlights">
          {CHAPTERS.map((ch, i) => <button key={ch.id} type="button" className={i === chapter ? "on" : ""} aria-current={i === chapter ? "true" : undefined} onClick={() => study(i)}>{ch.label}</button>)}
        </nav>
        {me
          ? <button type="button" className="l-contact" onClick={signOut}>Sign out</button>
          : <Link className="l-contact" to="/login">Sign in</Link>}
      </header>

      <main className="l-hero">
        <section className="l-left">
          <div className="l-copy" ref={copy} key={chapter}>
            <h1 className="l-title"><span className="ghost">{c.title[0]}</span><br />{c.title[1]}</h1>
            <p className="l-desc">{c.text}</p>
          </div>
          <button type="button" className="l-cta" onClick={enter}>
            {me ? (me.role === "admin" ? "Open the panel" : "Open my library") : "Enter the library"}
            <span className="plus" aria-hidden="true">+</span>
          </button>
          <div className="l-award">
            <span className="l-award-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 15L15 18L19 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="l-award-text"><span>DESIGN AWARDS</span><span>Editorial experience 2026</span></span>
          </div>
        </section>

        <section className="l-right">
          <div className="l-carousel">
            <div className="l-cards" role="group" aria-label="Variety">
              {ORDER.map((id) => (
                <button key={id} type="button" data-variety={id} className={"l-card" + (id === variety ? " on" : "")} data-variety={id} aria-pressed={id === variety} onClick={() => switchVariety(id)}>
                  <img src={STILLS[id]} alt="" draggable={false} />
                  <span className="l-card-info"><span>{VARIETIES[id].label}</span><span>{VARIETIES[id].tag}</span></span>
                </button>
              ))}
            </div>
            <div className="l-arrows">
              <button type="button" aria-label="Previous variety" onClick={() => switchVariety(other)}>←</button>
              <button type="button" aria-label="Next variety" onClick={() => switchVariety(other)}>→</button>
            </div>
          </div>
          <h2 className="l-title l-side"><span className="ghost">Read</span><br />Deeper.</h2>
        </section>

        <Floaters className="fg" ref={fgRef} items={FG} berries={SPRITES} leaves={LEAVES} variety={variety} scale={k} compact={compact} />
      </main>
    </div>
  );
}
