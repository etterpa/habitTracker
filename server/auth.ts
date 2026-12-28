import { createHash, randomBytes } from "node:crypto"
import { db } from "./db.js"
import { hashPassword, verifyPassword } from "./password.js"

const SESSION_DAYS = 30

export type UserRow = {
  id: string
  email: string
  nickname: string
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function getUserByEmail(email: string): (UserRow & { password_hash: string }) | null {
  const row = db
    .prepare(
      `SELECT id, email, nickname, password_hash FROM users WHERE email = ?`,
    )
    .get(email) as (UserRow & { password_hash: string }) | undefined

  return row ?? null
}

export function registerUser(
  email: string,
  nickname: string,
  password: string,
): UserRow {
  const trimmedNickname = nickname.trim().slice(0, 64)
  const password_hash = hashPassword(password)
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()

  db.prepare(
    `INSERT INTO users (id, email, nickname, password_hash, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, email, trimmedNickname, password_hash, createdAt)

  return { id, email, nickname: trimmedNickname }
}

export function authenticateUser(
  email: string,
  password: string,
): UserRow | null {
  const row = getUserByEmail(email)
  if (!row || !row.password_hash) return null
  if (!verifyPassword(password, row.password_hash)) return null
  return { id: row.id, email: row.email, nickname: row.nickname }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export function createSession(userId: string): {
  token: string
  expiresAt: Date
} {
  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SESSION_DAYS)

  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    crypto.randomUUID(),
    userId,
    hashToken(token),
    expiresAt.toISOString(),
    new Date().toISOString(),
  )

  return { token, expiresAt }
}

export function getUserBySessionToken(token: string | undefined): UserRow | null {
  if (!token) return null

  const row = db
    .prepare(
      `SELECT u.id, u.email, u.nickname, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(hashToken(token)) as
    | (UserRow & { expires_at: string })
    | undefined

  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    revokeSession(token)
    return null
  }

  return { id: row.id, email: row.email, nickname: row.nickname }
}

export function revokeSession(token: string | undefined): void {
  if (!token) return
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token))
}

export const SESSION_COOKIE = "ht_session"