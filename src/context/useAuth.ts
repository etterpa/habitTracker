import { createContext, useContext } from "react"
import type { AuthUser, SignInResult } from "../services/authService"

type AuthContextValue = {
  user: AuthUser | null
  login: (email: string, password: string) => Promise<SignInResult>
  register: (
    email: string,
    nickname: string,
    password: string,
  ) => Promise<SignInResult>
  confirm: (
    email: string,
    code: string,
    password: string,
  ) => Promise<SignInResult>
  updateNickname: (nickname: string) => Promise<void>
  logout: (options?: { clearBrowserData?: boolean }) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
