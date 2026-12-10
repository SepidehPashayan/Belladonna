import { useEffect, useMemo, useState } from "react";
import { Routes, Route, NavLink, Link, Navigate, useNavigate, useParams, useLocation, Outlet } from "react-router-dom";
import { supported, hasAny, has, enroll, authenticate } from "./biometric.js";
import { useDB, STATUSES, SECTIONS } from "./store.jsx";
import flower from "./assets/flower.png";
import vine from "./assets/vine.svg";
import rose from "./assets/rose.png";
import wordmark from "./assets/wordmark.webp";
import Landing from "./landing/Landing.jsx";
import "./shell.css";

const fa = (d) => new Date(d).toLocaleDateString("en-US");
const month = (d) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long" });
const num = (n) => Number(n).toLocaleString("en-US", { useGrouping: false });

/* ---------- Atmosphere ---------- */
const LEAF_COLORS = ["#1d3026", "#24382c", "#16241c", "#2a4234", "#5b1624", "#4a3560"];

function LeafRain({ n = 44, loop = false }) {
  const items = useMemo(() => Array.from({ length: n }, (_, i) => ({
    left: Math.random() * 100,
    d: Math.random() * (loop ? 16 : 1.4),
    t: loop ? 12 + Math.random() * 10 : 2.6 + Math.random() * 1.8,
    r0: Math.random() * 360,
    sway: (Math.random() - 0.5) * 240,
    s: 16 + Math.random() * 26,
    c: LEAF_COLORS[i % LEAF_COLORS.length],
  })), [n, loop]);

  return (
    <div className={"rain" + (loop ? " loop" : "")} aria-hidden="true">
      {items.map((l, i) => (
        <svg
          key={i}
          className="leaf"
          viewBox="-14 -60 28 62"
          style={{
            left: l.left + "%",
            width: l.s,
            "--d": l.d + "s",
            "--t": l.t + "s",
            "--r0": l.r0 + "deg",
            "--sway": l.sway + "px",
          }}
        >
          <path d="M0,0 C9,-8 11,-30 0,-56 C-11,-30 -9,-8 0,0Z" fill={l.c} stroke="#B9A9C4" strokeOpacity=".28" />
          <path d="M0,-3 L0,-48" stroke="#B9A9C4" strokeOpacity=".22" />
        </svg>
      ))}
    </div>
  );
}

const Decor = ({ top }) => (
  <>
    <div className="ambient" aria-hidden="true">
      <i className="glow g1" />
      <i className="glow g2" />
    </div>
    <img className={"vine " + (top ? "top" : "hang")} src={vine} alt="" />
    <img className="vine floor" src={vine} alt="" />
    <img className="rose l" src={rose} alt="" />
    <img className="rose r" src={rose} alt="" />
  </>
);

const tilt = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  e.currentTarget.style.setProperty("--ry", x * 16 + "deg");
  e.currentTarget.style.setProperty("--rx", -y * 16 + "deg");
  e.currentTarget.style.setProperty("--tx", x * -16 + "px");
  e.currentTarget.style.setProperty("--ty", y * -16 + "px");
};

const untilt = (e) => {
  e.currentTarget.style.setProperty("--ry", "0deg");
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--tx", "0px");
  e.currentTarget.style.setProperty("--ty", "0px");
};

/* ---------- Authentication ---------- */
const Petal = "M0 0 C-46 -60 -38 -150 0 -196 C38 -150 46 -60 0 0Z";

function Auth({ mode }) {
  const { login, register, loginAs, me } = useDB();
  const [bio, setBio] = useState(false);

  useEffect(() => {
    supported().then((ok) => setBio(ok && hasAny()));
  }, []);

  const [f, setF] = useState({ username: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [rain, setRain] = useState(false);

  if (me && !rain) {
    return <Navigate to={me.role === "admin" ? "/admin" : "/library"} replace />;
  }

  const submit = (e) => {
    e.preventDefault();

    setErr("");

    const r = mode === "login"
      ? login(f.email.trim(), f.password)
      : register(f.username.trim(), f.email.trim(), f.password);

    if (r.error) return setErr(r.error);

    setRain(true);
    setTimeout(() => setRain(false), 2600);
  };

  const fingerprint = async () => {
    try {
      const r = loginAs(await authenticate());

      if (r.error) return setErr(r.error);

      setRain(true);
      setTimeout(() => setRain(false), 2600);
    } catch {
      setErr("Fingerprint check was cancelled or failed.");
    }
  };

  const set = (k) => (e) =>
    setF((previous) => ({ ...previous, [k]: e.target.value }));

  return (
    <div className="stage auth">
      <Decor top />
      <img className="auth-mark" src={wordmark} alt="Belladonna" />

      <div className={"flower-form" + (rain ? " gone" : "")}>
        <svg className="petals" viewBox="-210 -210 420 420" aria-hidden="true">
          <defs>
            <linearGradient id="pg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-196">
              <stop offset="0" stopColor="#17121D" />
              <stop offset=".55" stopColor="#30243D" />
              <stop offset="1" stopColor="#80658F" />
            </linearGradient>
            <linearGradient id="pg2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-196">
              <stop offset="0" stopColor="#30243D" />
              <stop offset="1" stopColor="#B9A9C4" />
            </linearGradient>
          </defs>

          {Array.from({ length: 10 }, (_, i) => (
            <g key={"a" + i} transform={`rotate(${i * 36})`}>
              <path
                className="petal"
                style={{ "--i": i }}
                d={Petal}
                fill="url(#pg)"
                stroke="#B9A9C4"
                strokeOpacity=".35"
              />
            </g>
          ))}

          {Array.from({ length: 10 }, (_, i) => (
            <g key={"b" + i} transform={`rotate(${i * 36 + 18}) scale(.74)`}>
              <path
                className="petal in"
                style={{ "--i": i + 10 }}
                d={Petal}
                fill="url(#pg2)"
                fillOpacity=".5"
                stroke="#F2EFF3"
                strokeOpacity=".3"
              />
            </g>
          ))}

          <circle className="core" r="152" />
        </svg>

        <form onSubmit={submit}>
          <h1>{mode === "login" ? "Welcome back" : "Join Belladonna"}</h1>

          {mode === "register" && (
            <label>
              Username
              <input
                dir="ltr"
                type="text"
                value={f.username}
                onChange={set("username")}
                minLength={3}
                maxLength={30}
                autoComplete="username"
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              dir="ltr"
              type="email"
              value={f.email}
              onChange={set("email")}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              dir="ltr"
              type="password"
              value={f.password}
              onChange={set("password")}
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </label>

          {err && <p className="err" role="alert">{err}</p>}

          <button className="btn primary">
            {mode === "login" ? "Sign in" : "Sign up"}
          </button>

          <p className="small alt">
            {mode === "login"
              ? <>New here? <Link to="/register">Sign up</Link></>
              : <>Have an account? <Link to="/login">Sign in</Link></>}
          </p>
        </form>
      </div>

      <div className="below">
        {mode === "login" && bio && (
          <button type="button" className="btn ghost bio" onClick={fingerprint}>
            ☝ Use fingerprint
          </button>
        )}

        {mode === "login" && (
          <p className="hint tiny" dir="ltr">
            user@belladonna.dev / 12345678 · admin@belladonna.dev / admin1234
          </p>
        )}
      </div>

      {rain && <LeafRain n={80} />}
    </div>
  );
}

/* ---------- Layout ---------- */
let navCount = 0;

const LINES = [
  "M150 292 C150 240 146 200 150 160",
  "M150 245 C120 240 100 220 96 196 C122 198 144 214 150 245",
  "M150 220 C178 214 198 194 202 170 C176 172 154 190 150 220",
  "M150 160 C110 150 96 110 108 78 C126 90 144 116 150 160",
  "M150 160 C190 150 204 110 192 78 C174 90 156 116 150 160",
  "M150 160 C132 120 134 82 150 52 C166 82 168 120 150 160",
];

const FlowerLine = () => (
  <svg
    className="line-flower"
    viewBox="0 0 300 300"
    fill="none"
    stroke="#F2EFF3"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {LINES.map((d, i) => (
      <path key={i} pathLength="1" d={d} style={{ "--k": i }} />
    ))}
  </svg>
);

function Layout() {
  const {
    me,
    logout,
    connectDataFolder,
    storageStatus,
    storageError
  } = useDB();
  const { pathname } = useLocation();
  const nav = useNavigate();

  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || localStorage.getItem("bd-theme") || "dark"
  );
  const [veil, setVeil] = useState(true);
  const [v, setV] = useState(0);
  const [bio, setBio] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    setV(navCount++ % 3);
    setVeil(true);
  }, [pathname]);

  useEffect(() => {
    if (!veil) return;
    const t = setTimeout(() => setVeil(false), 1600);
    return () => clearTimeout(t);
  }, [veil, pathname]);

  useEffect(() => {
    supported().then(setBio).catch(() => setBio(false));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("bd-theme", theme);
  }, [theme]);

  const flip = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t);
    document.documentElement.dataset.theme = t;
    localStorage.setItem("bd-theme", t);
  };

  if (!me) return <Navigate to="/login" replace />;

  const enable = async () => {
    try {
      await enroll(me);
      setOn(true);
    } catch {}
  };

  return (
    <>
      <Decor />

      {veil && (
        <div
          key={pathname}
          className="veil"
          aria-hidden="true"
          onAnimationEnd={(e) => e.target === e.currentTarget && setVeil(false)}
        >
          <FlowerLine />
        </div>
      )}

      <header className="top">
        <div className="json-storage">
          <button
            className="btn ghost sm"
            type="button"
            onClick={connectDataFolder}
            disabled={
              storageStatus === "connecting" ||
              storageStatus === "saving"
            }
          >
            {storageStatus === "connecting"
              ? "Connecting..."
              : storageStatus === "saving"
              ? "Saving JSON..."
              : storageStatus === "connected"
              ? "Reconnect JSON folder"
              : "Connect JSON folder"}
          </button>

          <span
            className="small muted"
            role="status"
            title={storageError || ""}
          >
            {storageStatus === "connected"
              ? "JSON connected"
              : storageStatus === "saving"
              ? "Saving..."
              : storageStatus === "error"
              ? "Save error"
              : ""}
          </span>
        </div>

        <Link to="/library" className="brand">
          <img src={flower} alt="" />
          <b>Belladonna</b>
        </Link>

        <nav>
          {me.role === "user" ? (
            <>
              <NavLink to="/library" end>My articles</NavLink>
              <NavLink to="/shared">Shared with me</NavLink>
            </>
          ) : (
            <NavLink to="/admin">Admin panel</NavLink>
          )}
        </nav>

        <div className="grow" />

        {bio && !on && !has(me.id) && (
          <button className="btn ghost sm" onClick={enable}>
            ☝ Enable fingerprint
          </button>
        )}

        <button
          className="icon"
          onClick={flip}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "☾" : "☀"}
        </button>

        <span className="small muted">{me.username}</span>

        <button
          className="btn ghost sm"
          onClick={() => {
            nav("/", { replace: true });
            logout();
          }}
        >
          Sign out
        </button>
      </header>

      <main className={"wrap v" + v} key={pathname}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Belladonna</span>
        <span>Academic Reading Library</span>
      </footer>
    </>
  );
}

/* ---------- Articles ---------- */
function Form({ init, onClose }) {
  const { db, saveArticle } = useDB();

  const [f, setF] = useState(init || {
    title: "",
    authors: "",
    year: "",
    doi: "",
    cat: db.cats[0]?.id || "",
    link: "",
    pdfUrl: "",
  });

  const [err, setErr] = useState("");

  const set = (key) => (e) =>
    setF((previous) => ({ ...previous, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();

    const result = saveArticle(f, init?.id);

    if (result.error) {
      setErr(result.error);
      return;
    }

    onClose();
  };

  return (
    <div className="modal" onClick={onClose}>
      <form
        className="card sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2>{init ? "Edit article" : "New article"}</h2>

        <label>
          Title
          <input
            type="text"
            value={f.title}
            onChange={set("title")}
            maxLength={200}
            required
          />
        </label>

        <label>
          Authors
          <input
            type="text"
            value={f.authors}
            onChange={set("authors")}
            maxLength={150}
            required
          />
        </label>

        <div className="row2">
          <label>
            Year
            <input
              type="number"
              value={f.year}
              onChange={set("year")}
              min="1500"
              max={new Date().getFullYear()}
              step="1"
              required
            />
          </label>

          <label>
            Category
            <select value={f.cat} onChange={set("cat")} required>
              {db.cats.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          DOI (optional)
          <input
            dir="ltr"
            value={f.doi || ""}
            onChange={set("doi")}
            placeholder="10.xxxx/example"
          />
        </label>

        <label>
          Article link (optional)
          <input
            dir="ltr"
            type="url"
            value={f.link || ""}
            onChange={set("link")}
            placeholder="https://example.com/article"
          />
        </label>

        <label>
          PDF URL (optional)
          <input
            dir="ltr"
            type="url"
            value={f.pdfUrl || ""}
            onChange={set("pdfUrl")}
            placeholder="https://example.com/article.pdf"
          />
        </label>

        {err && <p className="err" role="alert">{err}</p>}

        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

function Card({ a, cat, mine, i = 0 }) {
  const { patchArticle } = useDB();

  return (
    <article
      className="card art tilt"
      style={{ animationDelay: i * 80 + "ms" }}
      onMouseMove={tilt}
      onMouseLeave={untilt}
    >
      <Link to={`/article/${a.id}`} className="thumb">
        <img src={flower} alt="" />
      </Link>

      <div className="body">
        <span className="chip">{cat}</span>
        <h3>
          <Link to={`/article/${a.id}`} dir="auto">{a.title}</Link>
        </h3>

        <p className="muted small" dir="auto">
          {a.authors} · {num(a.year)}
        </p>

        {mine ? (
          <select
            className="status"
            value={a.status}
            onChange={(e) => patchArticle(a.id, { status: e.target.value })}
          >
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        ) : (
          <span className="small muted">Shared by: {a.ownerName}</span>
        )}
      </div>
    </article>
  );
}

function Articles() {
  const { db, me } = useDB();

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [st, setSt] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(false);

  const mine = useMemo(
    () => db.articles.filter((a) => a.owner === me.id),
    [db.articles, me.id]
  );

  const list = useMemo(() => mine.filter((a) =>
    (!q || [a.title, a.authors, a.summary, a.doi].join(" ").toLowerCase().includes(q.toLowerCase())) &&
    (!cat || a.cat === +cat) &&
    (!st || a.status === st)
  ), [mine, q, cat, st]);

  const pages = Math.max(1, Math.ceil(list.length / 6));
  const cur = list.slice(
    (Math.min(page, pages) - 1) * 6,
    Math.min(page, pages) * 6
  );

  const catName = (id) => db.cats.find((c) => c.id === id)?.name;

  return (
    <>
      <div className="head">
        <div>
          <h1>My articles</h1>
          <p className="muted">Your personal reading library</p>
        </div>

        <button className="btn primary" onClick={() => setForm(true)}>
          + New article
        </button>
      </div>

      <div className="stats">
        {STATUSES.map((s) => (
          <button
            key={s}
            className={"stat" + (st === s ? " on" : "")}
            onClick={() => {
              setSt(st === s ? "" : s);
              setPage(1);
            }}
          >
            <b>{num(mine.filter((a) => a.status === s).length)}</b>
            <span>{s}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <input
          placeholder="Search titles, authors, DOI and summaries…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {db.cats.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {cur.length ? (
        <div className="grid">
          {cur.map((a, i) => (
            <Card
              i={i}
              key={a.id}
              a={a}
              cat={catName(a.cat)}
              mine
            />
          ))}
        </div>
      ) : (
        <div className="empty card">
          <img src={flower} alt="" />
          <p>No articles found.</p>
        </div>
      )}

      {pages > 1 && (
        <div className="pager">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              className={Math.min(page, pages) === i + 1 ? "on" : ""}
              onClick={() => setPage(i + 1)}
            >
              {num(i + 1)}
            </button>
          ))}
        </div>
      )}

      {form && <Form onClose={() => setForm(false)} />}
    </>
  );
}

function Shared() {
  const { db, me } = useDB();

  const list = db.articles
    .filter((a) => db.shares.some((s) => s.art === a.id && s.user === me.id))
    .map((a) => ({
      ...a,
      ownerName: db.users.find((u) => u.id === a.owner)?.username,
    }));

  return (
    <>
      <div className="head">
        <div>
          <h1>Shared articles</h1>
          <p className="muted">Articles others have shared with you</p>
        </div>
      </div>

      {list.length ? (
        <div className="grid">
          {list.map((a, i) => (
            <Card
              i={i}
              key={a.id}
              a={a}
              cat={db.cats.find((c) => c.id === a.cat)?.name}
            />
          ))}
        </div>
      ) : (
        <div className="empty card">
          <img src={flower} alt="" />
          <p>Nothing has been shared with you yet.</p>
        </div>
      )}
    </>
  );
}

/* ---------- Article detail ---------- */
function Detail() {
  const { id } = useParams();
  const nav = useNavigate();
  const api = useDB();

  const {
    db,
    me,
    canSee,
    patchArticle,
    addNote,
    delNote,
    share,
    unshare,
    comment,
    editComment,
    delComment,
    deleteArticle,
  } = api;

  const a = db.articles.find((x) => x.id === +id);

  const [tab, setTab] = useState("summary");
  const [sum, setSum] = useState(a?.summary || "");

  useEffect(() => {
    setSum(a?.summary || "");
  }, [a?.id, a?.summary]);
  const [note, setNote] = useState("");
  const [who, setWho] = useState("");
  const [c, setC] = useState({ section: SECTIONS[0], page: "", text: "" });
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(false);

  if (!a || !canSee(a)) {
    return (
      <div className="empty card">
        <img src={flower} alt="" />
        <p>This article doesn't exist or you don't have access.</p>
      </div>
    );
  }

  const mine = a.owner === me.id;
  const owner = db.users.find((u) => u.id === a.owner);
  const cms = db.comments.filter((x) => x.art === a.id);
  const rs = db.shares.filter((s) => s.art === a.id);

  const guard = (r, message = "") => {
    setErr(r.error || "");
    setSuccess(r.error ? "" : message);
    return !r.error;
  };

  const remove = () => {
    if (confirm("Deleting the article also deletes its summary, notes, shares and comments. Continue?")) {
      const result = deleteArticle(a.id);

      if (!result.error) nav("/library");
      else guard(result);
    }
  };

  return (
    <>
      <Link to={mine ? "/library" : "/shared"} className="back">
        ‹ Back
      </Link>

      <section
        className="card hero tilt"
        onMouseMove={tilt}
        onMouseLeave={untilt}
      >
        <img src={flower} alt="" />

        <div className="grow">
          <span className="chip">
            {db.cats.find((x) => x.id === a.cat)?.name}
          </span>

          <h1 dir="auto">{a.title}</h1>

          <p className="muted" dir="auto">
            {a.authors} · {num(a.year)}
            {!mine && <> · Shared by: {owner?.username}</>}
          </p>

          <p className="small links">
            {a.doi && <span dir="ltr">DOI: {a.doi}</span>}
            {a.link && (
              <a href={a.link} target="_blank" rel="noreferrer">
                Article link ↗
              </a>
            )}
          </p>

          {mine ? (
            <div className="actions start">
              <select
                className="status"
                value={a.status}
                onChange={(e) => patchArticle(a.id, { status: e.target.value })}
              >
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>

              <button className="btn ghost sm" onClick={() => setForm(true)}>
                Edit
              </button>

              <button className="btn danger sm" onClick={remove}>
                Delete
              </button>
            </div>
          ) : (
            <p className="small muted">
              You can view this article and comment on it.
            </p>
          )}
        </div>
      </section>

      <div className="tabs">
        <button
          className={tab === "summary" ? "on" : ""}
          onClick={() => {
            setTab("summary");
            setErr("");
            setSuccess("");
          }}
        >
          Summary
        </button>

        <button
          className={tab === "pdf" ? "on" : ""}
          onClick={() => {
            setTab("pdf");
            setErr("");
            setSuccess("");
          }}
          disabled={!a.pdfUrl}
        >
          PDF Reader
        </button>

        {mine && (
          <button
            className={tab === "notes" ? "on" : ""}
            onClick={() => {
              setTab("notes");
              setErr("");
              setSuccess("");
            }}
          >
            Personal notes
          </button>
        )}

        <button
          className={tab === "comments" ? "on" : ""}
          onClick={() => {
            setTab("comments");
            setErr("");
            setSuccess("");
          }}
        >
          Comments ({num(cms.length)})
        </button>

        {mine && (
          <button
            className={tab === "share" ? "on" : ""}
            onClick={() => {
              setTab("share");
              setErr("");
              setSuccess("");
            }}
          >
            Sharing ({num(rs.length)})
          </button>
        )}
      </div>

      {err && <p className="err" role="alert">{err}</p>}
      {success && <p className="success-message" role="status">{success}</p>}

      {tab === "pdf" && (
        <section className="card pad pdf-reader">
          <div className="head">
            <div>
              <h2>Article PDF</h2>
              <p className="muted small">Read the article inside Belladonna.</p>
            </div>

            {a.pdfUrl && (
              <a
                className="btn ghost sm"
                href={a.pdfUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open in new tab ↗
              </a>
            )}
          </div>

          {a.pdfUrl ? (
            <iframe
              className="pdf-frame"
              src={a.pdfUrl}
              title={`PDF reader: ${a.title}`}
              loading="lazy"
            />
          ) : (
            <p className="muted">No PDF URL has been added to this article.</p>
          )}
        </section>
      )}

      {tab === "summary" && (
        <section className="card pad">
          {mine ? (
            <>
              <textarea
                rows="7"
                maxLength={10000}
                placeholder="Write your summary…"
                value={sum}
                onChange={(e) => setSum(e.target.value)}
              />

              <div className="actions start">
                <button
                  className="btn primary sm"
                  onClick={() => guard(
                    patchArticle(a.id, { summary: sum }),
                    "Summary saved."
                  )}
                >
                  Save summary
                </button>
              </div>
            </>
          ) : (
            <p className="prose">
              {a.summary || "The owner hasn't written a summary yet."}
            </p>
          )}
        </section>
      )}

      {tab === "notes" && mine && (
        <section className="card pad">
          <p className="muted small">
            Notes are private. Nobody but you (not recipients, not admins) can see them.
          </p>

          {a.notes.map((n, i) => (
            <div className="note" key={i}>
              <p>{n}</p>
              <button
                className="icon"
                onClick={() => guard(delNote(a.id, i), "Note deleted.")}
                aria-label="Delete"
              >
                ✕
              </button>
            </div>
          ))}

          <textarea
            rows="3"
            maxLength={2000}
            placeholder="New note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <div className="actions start">
            <button
              className="btn primary sm"
              onClick={() => {
                const result = addNote(a.id, note);
                if (guard(result, "Note added.")) setNote("");
              }}
            >
              Add note
            </button>
          </div>
        </section>
      )}

      {tab === "comments" && (
        <section className="card pad">
          {cms.map((x) => {
            const au = db.users.find((u) => u.id === x.author);

            return (
              <div className="cm" key={x.id}>
                <div className="cm-h">
                  <b>{au?.username}</b>
                  <span className="chip">
                    {x.section}{x.page ? ` · p. ${num(x.page)}` : ""}
                  </span>
                  <span className="muted small">{fa(x.at)}</span>
                </div>

                {edit?.id === x.id ? (
                  <>
                    <textarea
                      rows="2"
                      value={edit.text}
                      onChange={(e) => setEdit({ ...edit, text: e.target.value })}
                    />

                    <div className="actions start">
                      <button
                        className="btn primary sm"
                        onClick={() => {
                          const result = editComment(x.id, edit.text);
                          if (guard(result, "Comment updated.")) setEdit(null);
                        }}
                      >
                        Save
                      </button>

                      <button
                        className="btn ghost sm"
                        onClick={() => setEdit(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <p>{x.text}</p>
                )}

                <div className="cm-a">
                  {x.author === me.id && edit?.id !== x.id && (
                    <button onClick={() => setEdit({ id: x.id, text: x.text })}>
                      Edit
                    </button>
                  )}

                  {(x.author === me.id || mine) && (
                    <button onClick={() => guard(delComment(x.id), "Comment deleted.")}>
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {!cms.length && <p className="muted">No comments yet.</p>}

          <div className="cform">
            <div className="row2">
              <label>
                About
                <select
                  value={c.section}
                  onChange={(e) => setC({ ...c, section: e.target.value })}
                >
                  {SECTIONS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>

              <label>
                Page number (optional)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={c.page}
                  onChange={(e) => setC({ ...c, page: e.target.value })}
                />
              </label>
            </div>

            <textarea
              rows="3"
              maxLength={1000}
              placeholder="Write your comment…"
              value={c.text}
              onChange={(e) => setC({ ...c, text: e.target.value })}
            />

            <div className="actions start">
              <button
                className="btn primary sm"
                onClick={() => {
                  const r = comment(a.id, c.section, c.page, c.text);
                  guard(r);

                  if (!r.error) {
                    setC({ ...c, text: "" });
                    setSuccess("Comment posted.");
                  }
                }}
              >
                Post comment
              </button>
            </div>
          </div>
        </section>
      )}

      {tab === "share" && mine && (
        <section className="card pad">
          <div className="filters">
            <input
              placeholder="Recipient's username or email"
              value={who}
              onChange={(e) => setWho(e.target.value)}
            />

            <button
              className="btn primary"
              onClick={() => {
                const r = share(a.id, who);
                guard(r);

                if (!r.error) {
                  setWho("");
                  setSuccess("Article shared.");
                }
              }}
            >
              Share
            </button>
          </div>

          {rs.map((s) => (
            <div className="note" key={s.user}>
              <p>
                {db.users.find((u) => u.id === s.user)?.username}
                <span className="muted small"> · {fa(s.at)}</span>
              </p>

              <button
                className="btn ghost sm"
                onClick={() => guard(unshare(a.id, s.user), "Sharing access revoked.")}
              >
                Revoke
              </button>
            </div>
          ))}

          {!rs.length && (
            <p className="muted">This article hasn't been shared with anyone.</p>
          )}
        </section>
      )}

      {form && (
        <Form
          init={{
            id: a.id,
            title: a.title,
            authors: a.authors,
            year: a.year,
            doi: a.doi,
            cat: a.cat,
            link: a.link,
            pdfUrl: a.pdfUrl || "",
          }}
          onClose={() => setForm(false)}
        />
      )}
    </>
  );
}

/* ---------- Admin ---------- */
const Bars = ({ rows }) => {
  const m = Math.max(1, ...rows.map((r) => r[1]));

  return (
    <div className="bars">
      {rows.map(([l, v]) => (
        <div key={l}>
          <span>{l}</span>
          <i style={{ "--w": `${(v / m) * 100}%` }} />
          <b>{num(v)}</b>
        </div>
      ))}
    </div>
  );
};

const group = (arr, f) =>
  Object.entries(
    arr.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {})
  );

function Admin() {
  const { db, me, toggleUser, addCat, delCat, delComment } = useDB();

  const [tab, setTab] = useState("reports");
  const [cat, setCat] = useState("");
  const [err, setErr] = useState("");

  if (me.role !== "admin") return <Navigate to="/" replace />;

  const catName = (id) => db.cats.find((c) => c.id === id)?.name;

  const top = db.users
    .filter((u) => u.role === "user")
    .map((u) => [
      u.username,
      db.articles.filter((a) => a.owner === u.id).length +
      db.comments.filter((c) => c.author === u.id).length,
    ])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const byShare = db.articles
    .map((a) => [
      `Article #${num(a.id)} · ${catName(a.cat)}`,
      db.shares.filter((s) => s.art === a.id).length,
    ])
    .filter((r) => r[1])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const mo = (rows) =>
    [...rows]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [month(`${k}-01T12:00:00`), v]);

  const R = [
    [
      "R-1 · Articles per category",
      db.cats.map((c) => [
        c.name,
        db.articles.filter((a) => a.cat === c.id).length,
      ]),
    ],
    [
      "R-2 · Articles per reading status",
      STATUSES.map((s) => [
        s,
        db.articles.filter((a) => a.status === s).length,
      ]),
    ],
    ["R-3 · Top 10 most active users (articles + comments)", top],
    ["R-4 · Shares per month", mo(group(db.shares, (s) => s.at.slice(0, 7)))],
    ["R-5 · Most-shared articles (no titles or content)", byShare],
    [
      "R-6 · New sign-ups per month",
      mo(group(
        db.users.filter((u) => u.role === "user"),
        (u) => u.at.slice(0, 7)
      )),
    ],
  ];

  return (
    <>
      <div className="head">
        <div>
          <h1>Admin panel</h1>
          <p className="muted">
            Admins see aggregated statistics only, never article content or notes.
          </p>
        </div>
      </div>

      <div className="tabs">
        {[
          ["reports", "Reports"],
          ["users", "Users"],
          ["cats", "Categories"],
          ["cms", "Comments"],
        ].map(([k, l]) => (
          <button
            key={k}
            className={tab === k ? "on" : ""}
            onClick={() => {
              setTab(k);
              setErr("");
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {err && <p className="err">{err}</p>}

      {tab === "reports" && (
        <div className="grid2">
          {R.map(([t, rows]) => (
            <section className="card pad" key={t}>
              <h3>{t}</h3>
              {rows.length
                ? <Bars rows={rows} />
                : <p className="muted">No data.</p>}
            </section>
          ))}
        </div>
      )}

      {tab === "users" && (
        <section className="card pad">
          {db.users
            .filter((u) => u.role === "user")
            .map((u) => (
              <div className="note" key={u.id}>
                <p>
                  {u.username}
                  <span className="muted small" dir="ltr"> {u.email}</span>
                  <span className="muted small"> · {fa(u.at)}</span>
                </p>

                <button
                  className={"btn sm " + (u.active ? "danger" : "ghost")}
                  onClick={() => setErr(toggleUser(u.id).error || "")}
                >
                  {u.active ? "Deactivate" : "Activate"}
                </button>
              </div>
            ))}
        </section>
      )}

      {tab === "cats" && (
        <section className="card pad">
          <div className="filters">
            <input
              placeholder="New category name"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            />

            <button
              className="btn primary"
              onClick={() => {
                const r = addCat(cat);
                setErr(r.error || "");
                if (!r.error) setCat("");
              }}
            >
              Add
            </button>
          </div>

          {db.cats.map((c) => (
            <div className="note" key={c.id}>
              <p>
                {c.name}
                <span className="muted small">
                  · {num(db.articles.filter((a) => a.cat === c.id).length)} articles
                </span>
              </p>

              <button
                className="btn ghost sm"
                onClick={() => setErr(delCat(c.id).error || "")}
              >
                Delete
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === "cms" && (
        <section className="card pad">
          {db.comments.map((c) => (
            <div className="note" key={c.id}>
              <p>
                {c.text}
                <span className="muted small">
                  · {db.users.find((u) => u.id === c.author)?.username}
                </span>
              </p>

              <button
                className="btn danger sm"
                onClick={() => delComment(c.id)}
              >
                Delete comment
              </button>
            </div>
          ))}

          {!db.comments.length && <p className="muted">No comments.</p>}
        </section>
      )}
    </>
  );
}

/* ---------- App ---------- */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />

      <Route element={<Layout />}>
        <Route path="/library" element={<Articles />} />
        <Route path="/article/:id" element={<Detail />} />
        <Route path="/shared" element={<Shared />} />
        <Route path="/admin" element={<Admin />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}