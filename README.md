# React + TypeScript + Vite

original repository https://github.com/WebDevSimplified/react-habit-tracker/tree/main
original youtbe video https://www.youtube.com/watch?v=9aTRnV6g0eQ

## Sign-in and cross-device sync

Signed-in users store habits, stories, badges, and media in a **SQLite database** on the API server. Create an account with **email**, **nickname**, and **password** (only a salted **scrypt hash** is stored). Sign in with email and password; an **httpOnly session cookie** keeps you signed in on that browser for **30 days**.

While signed in, local changes sync to the server automatically. Opening the app on another device with the same account loads the merged data after you sign in there.

**Log out** ends the server session but keeps data in this browser. **Log out & clear browser** also wipes local app storage so you must sign in again.

### Run locally

```bash
cp .env.example .env
npm install
npm run dev            # Vite + API (proxy /api → :3001)
```

### Production (e.g. pellegri.no)

The browser calls `/api/*` on the **same host** as the app (unless you set `VITE_API_URL` for a separate API host). **Uploading `dist/` to S3 alone is not enough** — CloudFront currently returns the SPA `index.html` for `/api/health`, which triggers the in-app “Cannot reach the API” banner.

**Full steps (S3 vs single server vs split API):** [`deploy/DEPLOY-PELLEGRI.md`](deploy/DEPLOY-PELLEGRI.md)

```bash
npm ci
npm run build
cp deploy/pellegri.no.env.example .env   # adjust paths
npm run start
npm run verify:api -- https://pellegri.no   # must print OK, not HTML
```

Put nginx (see `deploy/nginx-pellegri.no.example`) or CloudFront in front so **all** traffic or at least `/api/*` reaches this Node process.

## 🚀 Key Changes and Architecture Update

Habit and life-tracker data can stay in **localStorage** for guests, or sync to the **API + SQLite** when signed in.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:


