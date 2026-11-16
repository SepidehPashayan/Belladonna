# Belladonna: Frontend (React + Vite)

    npm install
    npm run dev        # http://localhost:5173
    npm run build

Demo accounts: user@belladonna.dev / 12345678 , admin@belladonna.dev / admin1234

Data lives in `src/store.jsx` (localStorage mock (UI language: English)). Each function there mirrors a business rule of phase 1
(BR-4 duplicate DOI, BR-13/14 sharing, BR-16/17 cascade). In the next phases replace them with calls to the FastAPI backend.
Intro: `src/assets/bloom-once.gif` (loop stripped, so it plays once and rests on its last frame).
