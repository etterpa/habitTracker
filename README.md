# React + TypeScript + Vite

original repository https://github.com/WebDevSimplified/react-habit-tracker/tree/main
original youtbe video https://www.youtube.com/watch?v=9aTRnV6g0eQ

## Sign-in and cross-device sync

Signed-in users store habits, stories, badges, and media in a **SQLite database** on the API server. Authentication is passwordless:

1. Enter **email** and **nickname**, then request a code.
2. Check email for an **8-digit verification code** (valid 15 minutes).
3. After verification, an **httpOnly session cookie** keeps you signed in on that browser for **30 days**.

While signed in, local changes sync to the server automatically. Opening the app on another device with the same account loads the merged data after you sign in there.

**Log out** ends the server session but keeps data in this browser. **Log out & clear browser** also wipes local app storage so you must sign in again.

### Run locally

```bash
cp .env.example .env   # optional SMTP settings
npm install
npm run dev            # Vite + API (proxy /api → :3001)
```

Without SMTP, verification codes are printed in the **API terminal** (`[auth] ... code: 12345678`).

### Production (e.g. pellegri.no)

The browser calls `/api/*` on the **same host** as the app. Static hosting only (S3/CloudFront without an API origin) returns **404** or **HTML** for those routes — sign-in will not work until the API is reachable at `https://pellegri.no/api/...`.

Recommended on the server that runs your mail (Postfix):

```bash
npm ci
npm run build
cp deploy/pellegri.no.env.example .env   # adjust paths
npm run start
```

Put nginx (see `deploy/nginx-pellegri.no.example`) or CloudFront in front so **all** traffic or at least `/api/*` reaches this Node process. Copy `deploy/pellegri.no.env.example` for `SMTP_TRANSPORT=sendmail` or `SMTP_HOST=127.0.0.1`.

If the UI stays on S3, add a CloudFront behavior for `/api/*` to your API origin — do not serve the SPA for `/api` paths.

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


