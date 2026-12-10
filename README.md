# Belladonna: Frontend (React + Vite)



Belladonna — Academic Reading & Research Library (Frontend)

Belladonna is a client-side web application built with React and Vite for managing academic articles, tracking reading progress, writing summaries and private notes, sharing papers with peers, leaving section-pinned comments, and viewing aggregated admin reports.

Why We Connect to a JSON Folder

Because this phase is a pure client-side React application running in the browser without a backend server or direct filesystem/database access, React cannot automatically read from or write directly to project JSON files on disk on its own.

To keep data structured in JSON and persist changes across sessions beyond browser storage alone:

The app manages its state and business rules in src/store.jsx and mirrors snapshots to localStorage.

Using the Connect JSON folder button in the top bar (via the browser's File System Access API), you can connect a local folder to read and write JSON files (users.json, categories.json, articles.json, shares.json, comments.json, and config.json) directly during your session.

Tech Stack

React (^18.3.1) & React Router DOM (^6.26.2)

Vite (^5.4.8)

GSAP (^3.12.2) for landing page motion and transitions

CSS3 (styles.css, shell.css, landing/landing.css) with dark (Atropa) and light (Rosea) themes

Getting Started

npm install
npm run dev        # Start development server (http://localhost:5173)
npm run build      # Create production bundle
npm run preview    # Preview production bundle locally


Demo Accounts

Standard User: user@belladonna.dev / 12345678

Admin: admin@belladonna.dev / admin1234


for PDF Reader : sepanta.pashayan@gmail.com / 12344321

Project Structure

src/App.jsx — Routing, authentication views, layout shell, library/shared views, article detail view, and admin panel.

src/store.jsx — Application state, business rules validation, localStorage persistence, and JSON folder synchronization.

src/biometric.js — Optional WebAuthn / passkey sign-in support.

src/landing/ — Landing page choreography, variety switcher, and styles.

src/shell.css & src/styles.css — Shared UI and theme styles.