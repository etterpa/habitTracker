import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { api, type AuthUser } from "../services/apiClient"
import {
  pullRemoteAndMerge,
  setRemoteSyncEnabled,
} from "../services/appDataSync"
import { ALL_APP_STORAGE_KEYS } from "../services/storageKeys"

type AuthContextValue = {
  user: AuthUser | null
  isLoading: boolean
  requestLoginCode: (email: string, nickname: string) => Promise<void>
  verifyLoginCode: (email: string, code: string) => Promise<void>
  logout: (options?: { clearBrowserData?: boolean }) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const bootstrap = useCallback(async () => {
    try {
      const { user: me } = await api.me()
      setUser(me)
      setRemoteSyncEnabled(true)
      await pullRemoteAndMerge()
    } catch {
      setUser(null)
      setRemoteSyncEnabled(false)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  const requestLoginCode = useCallback(async (email: string, nickname: string) => {
    await api.requestCode(email.trim(), nickname.trim())
  }, [])

  const verifyLoginCode = useCallback(async (email: string, code: string) => {
    const { user: verified } = await api.verify(email.trim(), code.trim())
    setUser(verified)
    setRemoteSyncEnabled(true)
    await pullRemoteAndMerge()
    window.location.reload()
  }, [])

  const logout = useCallback(async (options?: { clearBrowserData?: boolean }) => {
    try {
      await api.logout()
    } catch {
      // still clear client state
    }
    setUser(null)
    setRemoteSyncEnabled(false)
    if (options?.clearBrowserData) {
      for (const key of ALL_APP_STORAGE_KEYS) {
        localStorage.removeItem(key)
      }
    }
    window.location.reload()
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      requestLoginCode,
      verifyLoginCode,
      logout,
    }),
    [user, isLoading, requestLoginCode, verifyLoginCode, logout],
  )

  if (isLoading) {
    return (
      <p className="min-h-dvh flex items-center justify-center text-zinc-400 text-sm">
        Restoring your session…
      </p>
    )
  }

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}