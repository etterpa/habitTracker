export type UserRow = {
  id: string
  email: string
  nickname: string
}

export type UserWithPassword = UserRow & { password_hash: string }

export type SessionRow = {
  user_id: string
  expires_at: string
}

export interface DataStore {
  ping(): Promise<void>
  countUsers(): Promise<number>

  getUserByEmail(email: string): Promise<UserWithPassword | null>
  getUserProfile(userId: string): Promise<UserRow | null>
  insertUser(user: UserWithPassword & { created_at: string }): Promise<void>

  insertSession(row: {
    id: string
    user_id: string
    token_hash: string
    expires_at: string
    created_at: string
  }): Promise<void>
  getSessionByTokenHash(tokenHash: string): Promise<SessionRow | null>
  deleteSessionByTokenHash(tokenHash: string): Promise<void>

  getUserAppData(userId: string): Promise<string | null>
  putUserAppData(userId: string, payload: string, updatedAt: string): Promise<void>
}