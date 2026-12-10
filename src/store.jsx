import { createContext, useContext, useRef, useState } from "react";

export const STATUSES = ["Queued", "Reading", "Finished"];

export const SECTIONS = [
  "Whole article",
  "Abstract",
  "Introduction",
  "Methods",
  "Results",
  "Discussion & conclusion",
  "Other"
];

const Ctx = createContext(null);

export const useDB = () => useContext(Ctx);

const clone = (value) => structuredClone(value);

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const isValidHttpUrl = (value) => {
  if (!value) return true;

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeDB = (saved = {}) => {
  const data = saved && typeof saved === "object" ? saved : {};

  const users = Array.isArray(data.users) ? data.users : [];
  const cats = Array.isArray(data.cats) ? data.cats : [];

  const articles = Array.isArray(data.articles)
    ? data.articles.map((article) => ({
        ...article,
        pdfUrl: article.pdfUrl || "",
        notes: Array.isArray(article.notes) ? article.notes : []
      }))
    : [];

  const shares = Array.isArray(data.shares) ? data.shares : [];
  const comments = Array.isArray(data.comments) ? data.comments : [];

  const ids = [
    ...users,
    ...cats,
    ...articles,
    ...comments
  ].map((item) => Number(item.id) || 0);

  return {
    users,
    cats,
    articles,
    shares,
    comments,
    seq: Number.isInteger(data.seq)
      ? data.seq
      : Math.max(100, ...ids),
    session: data.session ?? null
  };
};

export function Store({ children }) {
  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem("bd-db-en");

      return saved
        ? normalizeDB(JSON.parse(saved))
        : normalizeDB();
    } catch {
      return normalizeDB();
    }
  });

  const dbRef = useRef(db);
  dbRef.current = db;

  const directoryRef = useRef(null);
  const writeQueueRef = useRef(Promise.resolve());
  const writeRevisionRef = useRef(0);

  const [storageStatus, setStorageStatus] = useState("disconnected");
  const [storageError, setStorageError] = useState("");

  const readJsonFile = async (directory, filename, fallback) => {
    try {
      const fileHandle = await directory.getFileHandle(filename);
      const file = await fileHandle.getFile();
      const text = (await file.text()).trim();

      return text ? JSON.parse(text) : clone(fallback);
    } catch (error) {
      if (error.name === "NotFoundError") {
        return clone(fallback);
      }

      throw error;
    }
  };

  const writeJsonFile = async (directory, filename, data) => {
    const fileHandle = await directory.getFileHandle(filename, {
      create: true
    });

    const writable = await fileHandle.createWritable();

    try {
      await writable.write(JSON.stringify(data, null, 2));
      await writable.close();
    } catch (error) {
      await writable.abort().catch(() => {});
      throw error;
    }
  };

  const writeSnapshot = async (directory, data) => {
    await writeJsonFile(directory, "users.json", data.users);
    await writeJsonFile(directory, "articles.json", data.articles);
    await writeJsonFile(directory, "categories.json", data.cats);
    await writeJsonFile(directory, "comments.json", data.comments);
    await writeJsonFile(directory, "shares.json", data.shares);

    await writeJsonFile(directory, "config.json", {
      seq: data.seq,
      session: data.session
    });
  };

  const queueWrite = (snapshot) => {
    const directory = directoryRef.current;

    if (!directory) return;

    const revision = ++writeRevisionRef.current;

    setStorageStatus("saving");
    setStorageError("");

    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(() => writeSnapshot(directory, snapshot))
      .then(() => {
        if (revision === writeRevisionRef.current) {
          setStorageStatus("connected");
          setStorageError("");
        }
      })
      .catch((error) => {
        if (revision === writeRevisionRef.current) {
          setStorageStatus("error");
          setStorageError(
            error.message || "Could not save JSON files."
          );
        }
      });
  };

  const connectDataFolder = async () => {
    if (!window.showDirectoryPicker) {
      const message =
        "Your browser does not support direct JSON file access.";

      setStorageError(message);
      setStorageStatus("error");

      return { error: message };
    }

    setStorageStatus("connecting");
    setStorageError("");

    try {
      const directory = await window.showDirectoryPicker({
        mode: "readwrite"
      });

      const [
        users,
        articles,
        categories,
        comments,
        shares,
        config
      ] = await Promise.all([
        readJsonFile(directory, "users.json", []),
        readJsonFile(directory, "articles.json", []),
        readJsonFile(directory, "categories.json", []),
        readJsonFile(directory, "comments.json", []),
        readJsonFile(directory, "shares.json", []),
        readJsonFile(directory, "config.json", {
          seq: 100,
          session: null
        })
      ]);

      const folderHasData =
        users.length > 0 ||
        articles.length > 0 ||
        categories.length > 0 ||
        comments.length > 0 ||
        shares.length > 0;

      const currentNormalized = normalizeDB(dbRef.current);
      const currentHasData =
        currentNormalized.users.length > 0 ||
        currentNormalized.articles.length > 0 ||
        currentNormalized.cats.length > 0 ||
        currentNormalized.comments.length > 0 ||
        currentNormalized.shares.length > 0;

      const next = folderHasData
        ? normalizeDB({
            users,
            articles,
            cats: categories,
            comments,
            shares,
            seq: config?.seq,
            session: config?.session
          })
        : currentHasData
        ? currentNormalized
        : normalizeDB({
            users,
            articles,
            cats: categories,
            comments,
            shares,
            seq: config?.seq,
            session: config?.session
          });

      directoryRef.current = directory;

      dbRef.current = next;
      setDb(next);

      try {
        localStorage.setItem("bd-db-en", JSON.stringify(next));
      } catch {
        // Browser storage may be unavailable.
      }

      await writeSnapshot(directory, next);

      setStorageStatus("connected");
      setStorageError("");

      return {};
    } catch (error) {
      if (error.name === "AbortError") {
        setStorageStatus(directoryRef.current ? "connected" : "disconnected");

        return {
          error: "Folder selection was cancelled."
        };
      }

      setStorageStatus("error");

      const message =
        error.message || "Could not connect the JSON folder.";

      setStorageError(message);

      return { error: message };
    }
  };

  const commit = (next) => {
    dbRef.current = next;
    setDb(next);

    try {
      localStorage.setItem("bd-db-en", JSON.stringify(next));
    } catch {
      // Browser storage may be unavailable.
    }

    queueWrite(next);
  };

  const run = (operation) => {
    const next = clone(dbRef.current);
    const result = operation(next);

    if (result?.error) return result;

    commit(next);

    return result || {};
  };

  const nextId = (data) => ++data.seq;

  const me =
    db.users.find((user) => user.id === db.session) || null;

  const owns = (article, userId = me?.id) =>
    Boolean(article && article.owner === userId);

  const canSee = (article, userId = me?.id) =>
    owns(article, userId) ||
    db.shares.some(
      (share) =>
        share.art === article?.id &&
        share.user === userId
    );

  const api = {
    db,
    me,
    owns,
    canSee,

    connectDataFolder,
    storageStatus,
    storageError,

    register: (username, email, password) =>
      run((data) => {
        const cleanUsername = String(username || "").trim();
        const cleanEmail = String(email || "").trim().toLowerCase();
        const cleanPassword = String(password || "");

        if (
          cleanUsername.length < 3 ||
          cleanUsername.length > 30
        ) {
          return {
            error: "Username must contain 3 to 30 characters."
          };
        }

        if (!isValidEmail(cleanEmail)) {
          return { error: "Enter a valid email address." };
        }

        if (cleanPassword.length < 8) {
          return {
            error: "Password must contain at least 8 characters."
          };
        }

        const exists = data.users.some(
          (user) =>
            user.email.toLowerCase() === cleanEmail ||
            user.username.toLowerCase() ===
              cleanUsername.toLowerCase()
        );

        if (exists) {
          return {
            error: "This email or username is already registered."
          };
        }

        const id = nextId(data);

        data.users.push({
          id,
          username: cleanUsername,
          email: cleanEmail,
          password: cleanPassword,
          role: "user",
          active: true,
          at: new Date().toISOString()
        });

        data.session = id;
      }),

    login: (email, password) =>
      run((data) => {
        const cleanEmail = String(email || "").trim().toLowerCase();
        const cleanPassword = String(password || "");

        if (!isValidEmail(cleanEmail) || !cleanPassword) {
          return {
            error: "Enter a valid email and password."
          };
        }

        const user = data.users.find(
          (item) =>
            item.email.toLowerCase() === cleanEmail &&
            item.password === cleanPassword
        );

        if (!user) {
          return { error: "Incorrect email or password." };
        }

        if (!user.active) {
          return {
            error: "This account has been deactivated."
          };
        }

        data.session = user.id;
      }),

    loginAs: (id) =>
      run((data) => {
        const user = data.users.find((item) => item.id === id);

        if (!user || !user.active) {
          return {
            error: "This account is unavailable."
          };
        }

        data.session = id;
      }),

    logout: () =>
      run((data) => {
        data.session = null;
      }),

    saveArticle: (form, id) =>
      run((data) => {
        const activeUser = data.users.find((item) => item.id === data.session);

        if (!activeUser || activeUser.role !== "user") {
          return {
            error: "Only signed-in users can manage articles."
          };
        }

        const title = String(form.title || "").trim();
        const authors = String(form.authors || "").trim();
        const doi = String(form.doi || "").trim();
        const link = String(form.link || "").trim();
        const pdfUrl = String(form.pdfUrl || "").trim();
        const year = Number(form.year);
        const cat = Number(form.cat);

        if (!title || !authors) {
          return { error: "Title and authors are required." };
        }

        if (title.length > 200) {
          return {
            error: "Title cannot exceed 200 characters."
          };
        }

        if (authors.length > 150) {
          return {
            error: "Authors cannot exceed 150 characters."
          };
        }

        if (
          !Number.isInteger(year) ||
          year < 1500 ||
          year > new Date().getFullYear()
        ) {
          return { error: "Enter a valid publication year." };
        }

        if (!data.cats.some((category) => category.id === cat)) {
          return { error: "Select a valid category." };
        }

        if (doi && !/^10\.\d{4,9}\/\S+$/i.test(doi)) {
          return { error: "Enter a valid DOI." };
        }

        if (!isValidHttpUrl(link) || !isValidHttpUrl(pdfUrl)) {
          return {
            error: "Links must be valid HTTP or HTTPS URLs."
          };
        }

        const duplicate = data.articles.some(
          (article) =>
            article.owner === data.session &&
            article.id !== id &&
            doi &&
            String(article.doi || "").toLowerCase() ===
              doi.toLowerCase()
        );

        if (duplicate) {
          return {
            error: "You have already registered this DOI."
          };
        }

        const fields = {
          title,
          authors,
          year,
          doi,
          cat,
          link,
          pdfUrl
        };

        if (id) {
          const article = data.articles.find(
            (item) =>
              item.id === id &&
              item.owner === data.session
          );

          if (!article) {
            return {
              error: "Article not found or access denied."
            };
          }

          Object.assign(article, fields);
        } else {
          data.articles.unshift({
            id: nextId(data),
            owner: data.session,
            ...fields,
            status: STATUSES[0],
            summary: "",
            notes: [],
            at: new Date().toISOString()
          });
        }
      }),

    deleteArticle: (id) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        if (!article) {
          return {
            error: "Article not found or access denied."
          };
        }

        data.articles = data.articles.filter(
          (item) => item.id !== id
        );

        data.shares = data.shares.filter(
          (share) => share.art !== id
        );

        data.comments = data.comments.filter(
          (comment) => comment.art !== id
        );
      }),

    patchArticle: (id, patch) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        if (!article) {
          return {
            error: "Article not found or access denied."
          };
        }

        if (
          patch.status !== undefined &&
          !STATUSES.includes(patch.status)
        ) {
          return {
            error: "Select a valid reading status."
          };
        }

        if (
          patch.summary !== undefined &&
          String(patch.summary).length > 10000
        ) {
          return {
            error: "Summary cannot exceed 10000 characters."
          };
        }

        if (patch.status !== undefined) {
          article.status = patch.status;
        }

        if (patch.summary !== undefined) {
          article.summary = String(patch.summary);
        }
      }),

    addNote: (id, text) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        const value = String(text || "").trim();

        if (!article) {
          return {
            error: "Article not found or access denied."
          };
        }

        if (!value || value.length > 2000) {
          return {
            error: "A note must contain 1 to 2000 characters."
          };
        }

        article.notes.push(value);
      }),

    delNote: (id, index) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        if (
          !article ||
          !Number.isInteger(index) ||
          index < 0 ||
          index >= article.notes.length
        ) {
          return { error: "Note not found." };
        }

        article.notes.splice(index, 1);
      }),

    share: (id, recipient) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        if (!article) {
          return {
            error: "Article not found or access denied."
          };
        }

        const value = String(recipient || "")
          .trim()
          .toLowerCase();

        if (!value) {
          return {
            error: "Enter a username or email address."
          };
        }

        const user = data.users.find(
          (item) =>
            item.email.toLowerCase() === value ||
            item.username.toLowerCase() === value
        );

        if (!user || !user.active || user.role !== "user") {
          return {
            error: "No active user matches that name or email."
          };
        }

        if (user.id === data.session) {
          return {
            error: "You cannot share an article with yourself."
          };
        }

        if (
          data.shares.some(
            (item) =>
              item.art === id &&
              item.user === user.id
          )
        ) {
          return {
            error: "This article is already shared with that user."
          };
        }

        data.shares.push({
          art: id,
          user: user.id,
          at: new Date().toISOString()
        });
      }),

    unshare: (id, userId) =>
      run((data) => {
        const article = data.articles.find(
          (item) =>
            item.id === id &&
            item.owner === data.session
        );

        if (!article) {
          return {
            error: "Article not found or access denied."
          };
        }

        data.shares = data.shares.filter(
          (share) =>
            !(share.art === id && share.user === userId)
        );
      }),

    comment: (articleId, section, page, text) =>
      run((data) => {
        const article = data.articles.find(
          (item) => item.id === articleId
        );

        const allowed =
          article &&
          (
            article.owner === data.session ||
            data.shares.some(
              (share) =>
                share.art === articleId &&
                share.user === data.session
            )
          );

        if (!allowed) {
          return {
            error: "You do not have access to this article."
          };
        }

        const value = String(text || "").trim();

        if (!value || value.length > 1000) {
          return {
            error: "A comment must contain 1 to 1000 characters."
          };
        }

        if (!SECTIONS.includes(section)) {
          return {
            error: "Select a valid article section."
          };
        }

        if (
          page !== "" &&
          (
            !Number.isInteger(Number(page)) ||
            Number(page) < 1
          )
        ) {
          return {
            error: "Page number must be a positive integer."
          };
        }

        data.comments.push({
          id: nextId(data),
          art: articleId,
          author: data.session,
          section,
          page,
          text: value,
          at: new Date().toISOString()
        });
      }),

    editComment: (id, text) =>
      run((data) => {
        const comment = data.comments.find(
          (item) => item.id === id
        );

        if (!comment || comment.author !== data.session) {
          return {
            error: "Comment not found or access denied."
          };
        }

        const value = String(text || "").trim();

        if (!value || value.length > 1000) {
          return {
            error: "A comment must contain 1 to 1000 characters."
          };
        }

        comment.text = value;
      }),

    delComment: (id) =>
      run((data) => {
        const activeUser = data.users.find((item) => item.id === data.session);
        const comment = data.comments.find(
          (item) => item.id === id
        );

        const article = data.articles.find(
          (item) => item.id === comment?.art
        );

        if (
          !comment ||
          (
            comment.author !== data.session &&
            article?.owner !== data.session &&
            activeUser?.role !== "admin"
          )
        ) {
          return {
            error: "Comment not found or access denied."
          };
        }

        data.comments = data.comments.filter(
          (item) => item.id !== id
        );
      }),

    toggleUser: (id) =>
      run((data) => {
        const activeUser = data.users.find((item) => item.id === data.session);

        if (activeUser?.role !== "admin") {
          return { error: "Admin access required." };
        }

        const user = data.users.find(
          (item) => item.id === id
        );

        if (!user) {
          return { error: "User not found." };
        }

        if (user.id === data.session) {
          return {
            error: "You cannot deactivate your own account."
          };
        }

        user.active = !user.active;
      }),

    addCat: (name) =>
      run((data) => {
        const activeUser = data.users.find((item) => item.id === data.session);

        if (activeUser?.role !== "admin") {
          return { error: "Admin access required." };
        }

        const value = String(name || "").trim();

        if (!value || value.length > 50) {
          return {
            error: "Category name must contain 1 to 50 characters."
          };
        }

        if (
          data.cats.some(
            (item) =>
              item.name.toLowerCase() === value.toLowerCase()
          )
        ) {
          return {
            error: "This category already exists."
          };
        }

        data.cats.push({
          id: nextId(data),
          name: value
        });
      }),

    delCat: (id) =>
      run((data) => {
        const activeUser = data.users.find((item) => item.id === data.session);

        if (activeUser?.role !== "admin") {
          return { error: "Admin access required." };
        }

        if (data.articles.some((item) => item.cat === id)) {
          return {
            error:
              "This category still has articles and cannot be deleted."
          };
        }

        data.cats = data.cats.filter(
          (item) => item.id !== id
        );
      })
  };

  return (
    <Ctx.Provider value={api}>
      {children}
    </Ctx.Provider>
  );
}