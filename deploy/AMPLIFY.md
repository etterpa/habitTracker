# Everything on AWS Amplify

```text
Browser → Amplify Hosting (dist/)
       → /api/* rewrite (customHttp.yml) → Lambda (Express) → DynamoDB
```

Local development still uses **SQLite** (`npm run dev`). Amplify production uses **DynamoDB** (managed, persistent).

## Build note

Amplify uses `npm install` (not `npm ci`) because Amplify Gen 2/CDK nested dependencies do not always produce a lockfile `npm ci` accepts. `.npmrc` sets `legacy-peer-deps=true`.

## One-time setup

1. In the [Amplify console](https://console.aws.amazon.com/amplify/), open your app → **Deploy settings** → ensure **Full-stack (Gen 2)** / backend deployments are enabled for the branch.
2. Set **Environment variables** for the backend (Lambda):
   - `CLIENT_ORIGIN` = `https://pellegri.no` (or your Amplify domain)
   - `PUBLIC_URL` = same
   - `COOKIE_DOMAIN` = `pellegri.no` (optional, for cookies on custom domain)
3. Commit this repo’s root **`amplify.yml`** (replaces console-only frontend spec).
4. Deploy. First backend deploy creates DynamoDB + Lambda and writes **`amplify_outputs.json`**.
5. Frontend build runs `scripts/write-amplify-custom-http.mjs`, which generates **`customHttp.yml`** so `/api/*` proxies to the Lambda URL.

Verify:

```bash
npm run verify:api -- https://pellegri.no
```

## How it maps to the code

| Piece | Location |
|--------|-----------|
| UI build | `amplify.yml` → `npm run build:amplify` |
| API routes | `server/app.ts` (shared) |
| Lambda entry | `amplify/functions/api/handler.ts` |
| DynamoDB | `amplify/backend.ts` + `server/store/dynamodb.ts` |
| Local SQLite | `server/store/sqlite.ts` + `npm run dev` |

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `/api/health` returns HTML | Backend not deployed or `customHttp.yml` missing — redeploy after `amplify_outputs.json` exists |
| `ampx pipeline-deploy` fails | Install deps; ensure Gen 2 enabled; check IAM role for Amplify build |
| Cookies not sticking | Set `COOKIE_DOMAIN` + `CLIENT_ORIGIN` to your real site URL |

No VPS required — UI, API, and database all live in Amplify/AWS.