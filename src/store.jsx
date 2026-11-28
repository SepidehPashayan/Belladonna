// Mock data layer: every rule here mirrors the business rules (BR-*) of phase 1.
// Later phases: replace these functions with calls to the FastAPI backend.
import { createContext, useContext, useRef, useState } from "react";

export const STATUSES = ["Queued", "Reading", "Finished"];
export const SECTIONS = ["Whole article", "Abstract", "Introduction", "Methods", "Results", "Discussion & conclusion", "Other"];
const d = (s) => new Date(s).toISOString();
const SEED = {
  seq: 100,
  users: [
    { id: 1, username: "Sepideh", email: "user@belladonna.dev", password: "12345678", role: "user", active: true, at: d("2026-08-12") },
    { id: 2, username: "Arian", email: "ario@belladonna.dev", password: "12345678", role: "user", active: true, at: d("2026-09-03") },
    { id: 3, username: "Admin", email: "admin@belladonna.dev", password: "admin1234", role: "admin", active: true, at: d("2026-08-01") },
  ],
  cats: [{ id: 1, name: "Machine Learning" }, { id: 2, name: "Computer Networks" }, { id: 3, name: "Databases" }, { id: 4, name: "Web Design" }],
  articles: [
    { id: 1, owner: 1, title: "Attention Is All You Need", authors: "Vaswani et al.", year: 2017, doi: "10.48550/arXiv.1706.03762", cat: 1, link: "https://arxiv.org/abs/1706.03762", status: "Finished", summary: "The Transformer architecture drops recurrence and convolution and relies on attention alone, which makes training highly parallelisable.", notes: ["Re-read the Multi-Head Attention section for the class presentation."], at: d("2026-09-10") },
    { id: 2, owner: 1, title: "OpenFlow: Enabling Innovation in Campus Networks", authors: "McKeown et al.", year: 2008, doi: "10.1145/1355734.1355746", cat: 2, link: "", status: "Reading", summary: "", notes: [], at: d("2026-10-02") },
    { id: 3, owner: 1, title: "The Part-Time Parliament", authors: "Leslie Lamport", year: 1998, doi: "", cat: 3, link: "", status: "Queued", summary: "", notes: [], at: d("2026-10-20") },
    { id: 4, owner: 2, title: "A Relational Model of Data for Large Shared Data Banks", authors: "E. F. Codd", year: 1970, doi: "10.1145/362384.362685", cat: 3, link: "", status: "Finished", summary: "Introduces the relational data model and explains data independence from the storage structure.", notes: ["Private: review for the exam"], at: d("2026-10-11") },
  ],
  shares: [{ art: 4, user: 1, at: d("2026-10-25") }],
  comments: [{ id: 1, art: 4, author: 1, section: "Abstract", page: "", text: "The idea of data independence is explained very well.", at: d("2026-10-26") }],
  session: null,
};

const Ctx = createContext(null);
export const useDB = () => useContext(Ctx);

export function Store({ children }) {
  const [db, setDb] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bd-db-en")) || SEED; } catch { return SEED; }
  });
  const ref = useRef(db); ref.current = db;
  const commit = (n) => { ref.current = n; setDb(n); try { localStorage.setItem("bd-db-en", JSON.stringify(n)); } catch {} };
  const run = (fn) => { const n = structuredClone(ref.current); const r = fn(n); if (r?.error) return r; commit(n); return r || {}; };
  const nid = (n) => ++n.seq;
  const me = db.users.find((u) => u.id === db.session) || null;
  const owns = (a, uid = me?.id) => a.owner === uid;
  const canSee = (a, uid = me?.id) => owns(a, uid) || db.shares.some((s) => s.art === a.id && s.user === uid);

  const api = {
    db, me, owns, canSee,
    register: (username, email, password) => run((n) => {
      if (!username.trim() || !/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid username and email." };
      if (password.length < 8) return { error: "Password must be at least 8 characters." };
      if (n.users.some((u) => u.email === email || u.username === username)) return { error: "This email or username is already registered." };
      const id = nid(n); n.users.push({ id, username, email, password, role: "user", active: true, at: new Date().toISOString() }); n.session = id;
    }),
    login: (email, password) => run((n) => {
      const u = n.users.find((x) => x.email === email && x.password === password);
      if (!u) return { error: "Incorrect email or password." };
      if (!u.active) return { error: "This account has been deactivated." };
      n.session = u.id;
    }),
    loginAs: (id) => run((n) => { const u = n.users.find((x) => x.id === id); if (!u || !u.active) return { error: "This account is unavailable." }; n.session = id; }),
    logout: () => run((n) => { n.session = null; }),
    saveArticle: (f, id) => run((n) => {
      if (!f.title.trim() || !f.authors.trim() || !f.year || !f.cat) return { error: "Title, authors, year and category are required." };
      const doi = f.doi.trim().toLowerCase();
      if (doi && n.articles.some((a) => a.owner === n.session && a.id !== id && a.doi.toLowerCase() === doi)) return { error: "You have already registered this DOI." };
      if (id) Object.assign(n.articles.find((a) => a.id === id), { ...f, doi: f.doi.trim(), year: +f.year, cat: +f.cat });
      else n.articles.unshift({ id: nid(n), owner: n.session, ...f, doi: f.doi.trim(), year: +f.year, cat: +f.cat, status: STATUSES[0], summary: "", notes: [], at: new Date().toISOString() });
    }),
    // BR-17: deleting an article cascades to shares and comments
    deleteArticle: (id) => run((n) => { n.articles = n.articles.filter((a) => a.id !== id); n.shares = n.shares.filter((s) => s.art !== id); n.comments = n.comments.filter((c) => c.art !== id); }),
    patchArticle: (id, p) => run((n) => Object.assign(n.articles.find((a) => a.id === id), p)),
    addNote: (id, t) => run((n) => { n.articles.find((a) => a.id === id).notes.push(t); }),
    delNote: (id, i) => run((n) => { n.articles.find((a) => a.id === id).notes.splice(i, 1); }),
    share: (id, who) => run((n) => {
      const u = n.users.find((x) => x.email === who.trim() || x.username === who.trim());
      if (!u || !u.active || u.role !== "user") return { error: "No active user matches that name or email." };
      if (u.id === n.session) return { error: "You can't share an article with yourself." };
      if (n.shares.some((s) => s.art === id && s.user === u.id)) return { error: "This article is already shared with that user." };
      n.shares.push({ art: id, user: u.id, at: new Date().toISOString() });
    }),
    unshare: (id, uid) => run((n) => { n.shares = n.shares.filter((s) => !(s.art === id && s.user === uid)); }),
    comment: (art, section, page, text) => run((n) => {
      if (!text.trim() || text.length > 1000) return { error: "A comment must be between 1 and 1000 characters." };
      n.comments.push({ id: nid(n), art, author: n.session, section, page, text: text.trim(), at: new Date().toISOString() });
    }),
    editComment: (id, text) => run((n) => { n.comments.find((c) => c.id === id).text = text; }),
    delComment: (id) => run((n) => { n.comments = n.comments.filter((c) => c.id !== id); }),
    toggleUser: (id) => run((n) => { const u = n.users.find((x) => x.id === id); if (u.id === n.session) return { error: "You can't deactivate your own account." }; u.active = !u.active; }),
    addCat: (name) => run((n) => { if (!name.trim() || n.cats.some((c) => c.name === name.trim())) return { error: "Category name is empty or already exists." }; n.cats.push({ id: nid(n), name: name.trim() }); }),
    delCat: (id) => run((n) => { if (n.articles.some((a) => a.cat === id)) return { error: "This category still has articles and can't be deleted." }; n.cats = n.cats.filter((c) => c.id !== id); }),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
