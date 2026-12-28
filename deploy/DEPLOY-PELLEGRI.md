# Deploy Life Tracker on pellegri.no

## Why you see “Cannot reach the API”

Today **https://pellegri.no** is served from **S3 + CloudFront** (static files only).  
A request to `https://pellegri.no/api/health` returns **`index.html`**, not JSON, because no Node process handles `/api`.

Verify from your machine:

```bash
curl -sS https://pellegri.no/api/health | head -1
# Bad: <!doctype html>
# Good: {"ok":true,"database":true,...}
```

Sign-in and sync **require** a running API. Choose **one** of the options below.

---

## Option A — Recommended: one server (UI + API)

Run the app from this repo on a VPS (same machine as Postfix if you use it later).

### 1. On the server

```bash
git clone <your-repo-url> /opt/habit-tracker
cd /opt/habit-tracker
npm ci
npm run build
sudo mkdir -p /var/lib/habit-tracker
sudo chown "$USER" /var/lib/habit-tracker
cp deploy/pellegri.no.env.example .env
# edit .env: DATABASE_PATH, paths, secrets
npm run start   # or use systemd below — listens on PORT (3001)
```

### 2. nginx (TLS terminates here)

See `deploy/nginx-pellegri.no.example` — proxy **all** of `pellegri.no` to `http://127.0.0.1:3001`.

### 3. DNS / CloudFront

Either:

- Point **pellegri.no** DNS **A/AAAA** at the VPS and **stop** using S3 as the site root, **or**
- Keep CloudFront but set the **default origin** to this nginx host (not S3), **or**
- Keep S3 for `/` and add a CloudFront behavior (Option B).

### 4. systemd (optional)

```bash
sudo cp deploy/habit-tracker.service.example /etc/systemd/system/habit-tracker.service
# edit WorkingDirectory, User, EnvironmentFile
sudo systemctl daemon-reload
sudo systemctl enable --now habit-tracker
```

### 5. Verify

```bash
npm run verify:api -- https://pellegri.no
```

---

## Option B — Static UI on S3, API on your server

Keep uploading `dist/` to S3 for the SPA, but route **`/api/*`** to Node.

### CloudFront

1. **Origin** — your VPS (or ALB) where `npm run start` runs behind nginx on 443.
2. **Behavior** — path pattern `/api/*`, origin = API host, **CachingDisabled**, forward **all** cookies and `Authorization` headers.
3. **Order** — `/api/*` must rank **above** the default `*` behavior that serves S3.
4. Do **not** create `api/health` objects in the S3 bucket.

### On the API host

```bash
cp deploy/pellegri.no.env.example .env
PUBLIC_URL=https://pellegri.no
CLIENT_ORIGIN=https://pellegri.no
COOKIE_DOMAIN=pellegri.no
```

Rebuild is **not** required for Option B if the browser still calls `https://pellegri.no/api/...` (same origin).

---

## Option C — UI on pellegri.no, API on api.pellegri.no

Use when you cannot change CloudFront behaviors on the apex domain.

### API server

```bash
cp deploy/pellegri.no.env.example .env
PUBLIC_URL=https://pellegri.no
CLIENT_ORIGIN=https://pellegri.no
# Do not set COOKIE_DOMAIN unless you know you need cross-subdomain cookies
```

Run Node behind nginx for **`api.pellegri.no`** → `127.0.0.1:3001`.

### Build static UI (CI or locally)

```bash
cp deploy/pellegri-no-split-api.env.example .env.production.local
npm run build
# upload dist/ to S3 as today
```

`VITE_API_URL=https://api.pellegri.no` makes the browser call the API host directly (CORS + credentials are already configured via `CLIENT_ORIGIN`).

---

## Checklist

| Check | Command / expectation |
|--------|------------------------|
| API returns JSON | `curl -sS https://pellegri.no/api/health` → `{"ok":true,"database":true}` |
| Not HTML | First bytes must not be `<!doctype` |
| Process running | `systemctl status habit-tracker` or `curl http://127.0.0.1:3001/api/health` on server |
| DB writable | `DATABASE_PATH` directory exists and is owned by the service user |

Guest mode (localStorage only) works without the API; **sign-in never will** until the table above passes.