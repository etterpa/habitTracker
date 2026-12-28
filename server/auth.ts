import { createHash, randomBytes, randomInt } from "node:crypto"
import { db } from "./db.js"

const SESSION_DAYS = 30
const CODE_TTL_MS = 15 * 60 * 1000

export type UserRow = {
  id: string
  email: string
  nickname: string
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function createVerificationCode(): string {
  return String(randomInt(10_000_000, 100_000_000))
}

export function storeVerificationCode(
  email: string,
  nickname: string,
  code: string,
): void {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS).toISOString()

  db.prepare("DELETE FROM verification_codes WHERE email = ?").run(email)
  db.prepare(
    `INSERT INTO verification_codes (email, code, nickname, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(email, code, nickname.trim(), expiresAt, now.toISOString())
}

export function consumeVerificationCode(
  email: string,
  code: string,
): { nickname: string } | null {
  const row = db
    .prepare(
      `SELECT code, nickname, expires_at FROM verification_codes WHERE email = ?`,
    )
    .get(email) as
    | { code: string; nickname: string; expires_at: string }
    | undefined

  if (!row || row.code !== code) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM verification_codes WHERE email = ?").run(email)
    return null
  }

  db.prepare("DELETE FROM verification_codes WHERE email = ?").run(email)
  return { nickname: row.nickname }
}

export function upsertUser(email: string, nickname: string): UserRow {
  const existing = db
    .prepare(`SELECT id, email, nickname FROM users WHERE email = ?`)
    .get(email) as UserRow | undefined

  const trimmedNickname = nickname.trim().slice(0, 64)

  if (existing) {
    if (trimmedNickname && trimmedNickname !== existing.nickname) {
      db.prepare(`UPDATE users SET nickname = ? WHERE id = ?`).run(
        trimmedNickname,
        existing.id,
      )
      return { ...existing, nickname: trimmedNickname }
    }
    return existing
  }

  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()
  db.prepare(
    `INSERT INTO users (id, email, nickname, created_at) VALUES (?, ?, ?, ?)`,
  ).run(id, email, trimmedNickname || email.split("@")[0], createdAt)

  return {
    id,
    email,
    nickname: trimmedNickname || email.split("@")[0],
  }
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