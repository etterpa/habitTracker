import { createHash, randomBytes } from "node:crypto"
import { hashPassword, verifyPassword } from "./password.js"
import type { DataStore, UserRow } from "./store/types.js"

const SESSION_DAYS = 30

export type { UserRow }

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function createAuthService(store: DataStore) {
  async function getUserByEmail(
    email: string,
  ): Promise<(UserRow & { password_hash: string }) | null> {
    return store.getUserByEmail(email)
  }

  async function registerUser(
    email: string,
    nickname: string,
    password: string,
  ): Promise<UserRow> {
    const trimmedNickname = nickname.trim().slice(0, 64)
    const password_hash = hashPassword(password)
    const id = crypto.randomUUID()
    const createdAt = new Date().toISOString()

    await store.insertUser({
      id,
      email,
      nickname: trimmedNickname,
      password_hash,
      created_at: createdAt,
    })

    return { id, email, nickname: trimmedNickname }
  }

  async function authenticateUser(
    email: string,
    password: string,
  ): Promise<UserRow | null> {
    const row = await store.getUserByEmail(email)
    if (!row || !row.password_hash) return null
    if (!verifyPassword(password, row.password_hash)) return null
    return { id: row.id, email: row.email, nickname: row.nickname }
  }

  function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex")
  }

  async function createSession(userId: string): Promise<{
    token: string
    expiresAt: Date
  }> {
    const token = randomBytes(32).toString("hex")
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + SESSION_DAYS)

    await store.insertSession({
      id: crypto.randomUUID(),
      user_id: userId,
      token_hash: hashToken(token),
      expires_at: expiresAt.toISOString(),
      created_at: new Date().toISOString(),
    })

    return { token, expiresAt }
  }

  async function getUserBySessionToken(
    token: string | undefined,
  ): Promise<UserRow | null> {
    if (!token) return null

    const session = await store.getSessionByTokenHash(hashToken(token))
    if (!session) return null
    if (new Date(session.expires_at).getTime() < Date.now()) {
      await revokeSession(token)
      return null
    }

    return store.getUserProfile(session.user_id)
  }

  async function revokeSession(token: string | undefined): Promise<void> {
    if (!token) return
    await store.deleteSessionByTokenHash(hashToken(token))
  }

  return {
    getUserByEmail,
    registerUser,
    authenticateUser,
    createSession,
    getUserBySessionToken,
    revokeSession,
  }
}

export const SESSION_COOKIE = "ht_session"