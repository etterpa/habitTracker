import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { setAuthFlash } from "../services/authFlash"
import { api, type AuthUser } from "../services/apiClient"
import {
  pullRemoteAndMerge,
  setRemoteSyncEnabled,
} from "../services/appDataSync"
import { ALL_APP_STORAGE_KEYS } from "../services/storageKeys"

type AuthContextValue = {
  user: AuthUser | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, nickname: string, password: string) => Promise<void>
  logout: (options?: { clearBrowserData?: boolean }) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const completeSignIn = useCallback(
    async (signedIn: AuthUser, event: "login" | "register") => {
      setRemoteSyncEnabled(true)
      let syncOk = true
      try {
        await pullRemoteAndMerge()
      } catch {
        syncOk = false
      }
      setAuthFlash({ event, nickname: signedIn.nickname, syncOk })
      setUser(signedIn)
      window.location.reload()
    },
    [],
  )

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

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: signedIn } = await api.login(email.trim(), password)
      await completeSignIn(signedIn, "login")
    },
    [completeSignIn],
  )

  const register = useCallback(
    async (email: string, nickname: string, password: string) => {
      const { user: signedIn } = await api.register(
        email.trim(),
        nickname.trim(),
        password,
      )
      await completeSignIn(signedIn, "register")
    },
    [completeSignIn],
  )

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
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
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