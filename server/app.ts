import cookieParser from "cookie-parser"
import cors from "cors"
import express from "express"
import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  createAuthService,
  normalizeEmail,
  SESSION_COOKIE,
} from "./auth.js"
import { createLocalStore } from "./localStore.js"
import { MIN_PASSWORD_LENGTH } from "./password.js"
import type { DataStore } from "./store/types.js"

const __dirname = dirname(fileURLToPath(import.meta.url))
const distDir = join(__dirname, "..", "dist")
const distAvailable = existsSync(join(distDir, "index.html"))

const publicUrl =
  process.env.PUBLIC_URL?.replace(/\/$/, "") ??
  process.env.CLIENT_ORIGIN?.replace(/\/$/, "") ??
  "http://localhost:5173"

export function createApp(store: DataStore = createLocalStore()): express.Express {
  const auth = createAuthService(store)
  const app = express()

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
        const allowed = new Set([
          publicUrl,
          process.env.CLIENT_ORIGIN?.replace(/\/$/, ""),
        ])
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

  async function requireUser(req: express.Request, res: express.Response) {
    const user = await auth.getUserBySessionToken(readSessionCookie(req))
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

  async function issueAuthSession(
    res: express.Response,
    user: { email: string; nickname: string },
    userId: string,
  ) {
    const { token, expiresAt } = await auth.createSession(userId)
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(expiresAt))
    res.json({ user: { email: user.email, nickname: user.nickname } })
  }

  function readPassword(body: unknown): string {
    return typeof body === "object" &&
      body != null &&
      "password" in body &&
      typeof (body as { password: unknown }).password === "string"
      ? (body as { password: string }).password
      : ""
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  function validatePassword(password: string): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    }
    return null
  }

  app.get("/api/health", async (_req, res) => {
    try {
      await store.ping()
      const userCount = await store.countUsers()
      res.json({
        ok: true,
        database: true,
        store: process.env.DATA_STORE === "dynamodb" ? "dynamodb" : "sqlite",
        users: userCount,
      })
    } catch {
      res.status(503).json({ ok: false, database: false })
    }
  })

  app.get("/api/auth/me", async (req, res) => {
    const user = await auth.getUserBySessionToken(readSessionCookie(req))
    if (!user) {
      res.status(401).json({ error: "Not authenticated" })
      return
    }
    res.json({ user: { email: user.email, nickname: user.nickname } })
  })

  app.post("/api/auth/register", async (req, res) => {
    const email = normalizeEmail(
      typeof req.body.email === "string" ? req.body.email : "",
    )
    const nickname =
      typeof req.body.nickname === "string" ? req.body.nickname.trim() : ""
    const password = readPassword(req.body)

    if (!emailPattern.test(email)) {
      res.status(400).json({ error: "Enter a valid email address." })
      return
    }
    if (nickname.length < 2) {
      res.status(400).json({
        error: "Choose a nickname (at least 2 characters).",
      })
      return
    }
    const passwordError = validatePassword(password)
    if (passwordError) {
      res.status(400).json({ error: passwordError })
      return
    }
    if (await auth.getUserByEmail(email)) {
      res.status(409).json({
        error: "An account with this email already exists.",
      })
      return
    }

    try {
      const user = await auth.registerUser(email, nickname, password)
      console.info(`[auth] Account created ${user.email} (${user.id})`)
      await issueAuthSession(res, user, user.id)
    } catch (err) {
      const name = err && typeof err === "object" && "name" in err ? err.name : ""
      if (name === "ConditionalCheckFailedException") {
        res.status(409).json({
          error: "An account with this email already exists.",
        })
        return
      }
      throw err
    }
  })

  app.post("/api/auth/login", async (req, res) => {
    const email = normalizeEmail(
      typeof req.body.email === "string" ? req.body.email : "",
    )
    const password = readPassword(req.body)

    if (!emailPattern.test(email) || !password) {
      res.status(400).json({ error: "Enter your email and password." })
      return
    }

    const user = await auth.authenticateUser(email, password)
    if (!user) {
      res.status(401).json({ error: "Invalid email or password." })
      return
    }

    console.info(`[auth] Signed in ${user.email} (${user.id})`)
    await issueAuthSession(res, user, user.id)
  })

  app.post("/api/auth/logout", async (req, res) => {
    await auth.revokeSession(readSessionCookie(req))
    res.clearCookie(SESSION_COOKIE, {
      path: "/",
      domain: process.env.COOKIE_DOMAIN?.trim(),
    })
    res.json({ ok: true })
  })

  app.get("/api/data", async (req, res) => {
    const user = await requireUser(req, res)
    if (!user) return

    const payload = await store.getUserAppData(user.id)
    if (!payload) {
      res.json({ data: null })
      return
    }

    try {
      res.json({ data: JSON.parse(payload) })
    } catch {
      res.status(500).json({ error: "Stored data is corrupted." })
    }
  })

  app.put("/api/data", async (req, res) => {
    const user = await requireUser(req, res)
    if (!user) return

    if (req.body?.data == null || typeof req.body.data !== "object") {
      res.status(400).json({ error: "Missing data payload." })
      return
    }

    const payload = JSON.stringify(req.body.data)
    const updatedAt = new Date().toISOString()
    await store.putUserAppData(user.id, payload, updatedAt)

    console.info(`[data] Saved app data for ${user.email} (${user.id})`)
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

  return app
}