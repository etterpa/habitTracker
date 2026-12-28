import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"
import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  SESSION_COOKIE,
  consumeVerificationCode,
  createSession,
  createVerificationCode,
  getUserBySessionToken,
  normalizeEmail,
  revokeSession,
  storeVerificationCode,
  upsertUser,
} from "./auth.js"
import { db } from "./db.js"
import { sendVerificationEmail } from "./email.js"

const __dirname = dirname(fileURLToPath(import.meta.url))
const distDir = join(__dirname, "..", "dist")
const distAvailable = existsSync(join(distDir, "index.html"))

const app = express()
const port = Number(process.env.PORT ?? 3001)
const publicUrl =
  process.env.PUBLIC_URL?.replace(/\/$/, "") ??
  process.env.CLIENT_ORIGIN?.replace(/\/$/, "") ??
  "http://localhost:5173"

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1)
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true)
        return
      }
      const allowed = new Set([publicUrl, process.env.CLIENT_ORIGIN?.replace(/\/$/, "")])
      allowed.delete(undefined as unknown as string)
      if (allowed.has(origin)) {
        callback(null, true)
        return
      }
      callback(null, false)
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: "2mb" }))
app.use(cookieParser())

function readSessionCookie(req: express.Request): string | undefined {
  return req.cookies[SESSION_COOKIE] as string | undefined
}

function requireUser(
  req: express.Request,
  res: express.Response,
): ReturnType<typeof getUserBySessionToken> {
  const user = getUserBySessionToken(readSessionCookie(req))
  if (!user) {
    res.status(401).json({ error: "Not authenticated" })
    return null
  }
  return user
}

function sessionCookieOptions(expiresAt: Date) {
  const options: express.CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  }
  const domain = process.env.COOKIE_DOMAIN?.trim()
  if (domain) options.domain = domain
  return options
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true })
})

app.get("/api/auth/me", (req, res) => {
  const user = getUserBySessionToken(readSessionCookie(req))
  if (!user) {
    res.status(401).json({ error: "Not authenticated" })
    return
  }
  res.json({ user: { email: user.email, nickname: user.nickname } })
})

app.post("/api/auth/request-code", async (req, res) => {
  const emailRaw = typeof req.body.email === "string" ? req.body.email : ""
  const nicknameRaw =
    typeof req.body.nickname === "string" ? req.body.nickname : ""

  const email = normalizeEmail(emailRaw)
  const nickname = nicknameRaw.trim()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Enter a valid email address." })
    return
  }
  if (nickname.length < 2) {
    res.status(400).json({ error: "Choose a nickname (at least 2 characters)." })
    return
  }

  const code = createVerificationCode()
  storeVerificationCode(email, nickname, code)

  try {
    await sendVerificationEmail(email, code, nickname)
  } catch (error) {
    console.error("Failed to send verification email:", error)
    res.status(503).json({
      error:
        error instanceof Error
          ? error.message
          : "Could not send verification email. Try again later.",
    })
    return
  }

  res.json({ ok: true })
})

app.post("/api/auth/verify", (req, res) => {
  const email = normalizeEmail(
    typeof req.body.email === "string" ? req.body.email : "",
  )
  const code = typeof req.body.code === "string" ? req.body.code.trim() : ""

  if (!email || !/^\d{8}$/.test(code)) {
    res.status(400).json({ error: "Enter your email and the 8-digit code." })
    return
  }

  const pending = consumeVerificationCode(email, code)
  if (!pending) {
    res.status(401).json({ error: "Invalid or expired code." })
    return
  }

  const user = upsertUser(email, pending.nickname)
  const { token, expiresAt } = createSession(user.id)

  res.cookie(SESSION_COOKIE, token, sessionCookieOptions(expiresAt))

  res.json({ user: { email: user.email, nickname: user.nickname } })
})

app.post("/api/auth/logout", (req, res) => {
  revokeSession(readSessionCookie(req))
  res.clearCookie(SESSION_COOKIE, {
    path: "/",
    domain: process.env.COOKIE_DOMAIN?.trim(),
  })
  res.json({ ok: true })
})

app.get("/api/data", (req, res) => {
  const user = requireUser(req, res)
  if (!user) return

  const row = db
    .prepare(`SELECT payload FROM user_app_data WHERE user_id = ?`)
    .get(user.id) as { payload: string } | undefined

  if (!row) {
    res.json({ data: null })
    return
  }

  try {
    res.json({ data: JSON.parse(row.payload) })
  } catch {
    res.status(500).json({ error: "Stored data is corrupted." })
  }
})

app.put("/api/data", (req, res) => {
  const user = requireUser(req, res)
  if (!user) return

  if (req.body?.data == null || typeof req.body.data !== "object") {
    res.status(400).json({ error: "Missing data payload." })
    return
  }

  const payload = JSON.stringify(req.body.data)
  const updatedAt = new Date().toISOString()

  db.prepare(
    `INSERT INTO user_app_data (user_id, payload, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
  ).run(user.id, payload, updatedAt)

  res.json({ ok: true, updatedAt })
})

const serveStatic =
  process.env.SERVE_STATIC !== "false" && distAvailable

if (serveStatic) {
  app.use(express.static(distDir, { index: false }))
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(join(distDir, "index.html"))
  })
}

app.listen(port, () => {
  console.info(`Listening on http://localhost:${port}`)
  if (serveStatic) {
    console.info(`Serving web app from ${distDir}`)
  } else if (process.env.NODE_ENV === "production") {
    console.warn(
      "dist/ not found — API only. Run npm run build or set SERVE_STATIC=false if intentional.",
    )
  }
  console.info(`Public URL (CORS): ${publicUrl}`)
})