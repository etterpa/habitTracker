import type { DataStore, SessionRow, UserRow, UserWithPassword } from "./types.js"
import { db } from "../db.js"

export const sqliteStore: DataStore = {
  async ping() {
    db.prepare(`SELECT 1`).get()
  },

  async countUsers() {
    const row = db.prepare(`SELECT COUNT(*) AS n FROM users`).get() as { n: number }
    return row.n
  },

  async getUserByEmail(email) {
    const row = db
      .prepare(
        `SELECT id, email, nickname, password_hash FROM users WHERE email = ?`,
      )
      .get(email) as UserWithPassword | undefined
    return row ?? null
  },

  async getUserProfile(userId) {
    const row = db
      .prepare(`SELECT id, email, nickname FROM users WHERE id = ?`)
      .get(userId) as UserRow | undefined
    return row ?? null
  },

  async insertUser(user) {
    db.prepare(
      `INSERT INTO users (id, email, nickname, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(user.id, user.email, user.nickname, user.password_hash, user.created_at)
  },

  async insertSession(row) {
    db.prepare(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(row.id, row.user_id, row.token_hash, row.expires_at, row.created_at)
  },

  async getSessionByTokenHash(tokenHash) {
    const row = db
      .prepare(
        `SELECT user_id, expires_at FROM sessions WHERE token_hash = ?`,
      )
      .get(tokenHash) as SessionRow | undefined
    return row ?? null
  },

  async deleteSessionByTokenHash(tokenHash) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash)
  },

  async getUserAppData(userId) {
    const row = db
      .prepare(`SELECT payload FROM user_app_data WHERE user_id = ?`)
      .get(userId) as { payload: string } | undefined
    return row?.payload ?? null
  },

  async putUserAppData(userId, payload, updatedAt) {
    db.prepare(
      `INSERT INTO user_app_data (user_id, payload, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    ).run(userId, payload, updatedAt)
  },
}