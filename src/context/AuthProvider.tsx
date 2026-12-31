import { useEffect, useMemo, useState, type ReactNode } from "react"
import { startSync, stopSync, syncNow } from "../services/appDataSync"
import { setAuthFlash, type AuthFlashPayload } from "../services/authFlash"
import {
  confirmAccount,
  createAccount,
  getSignedInUser,
  logIn,
  logOut,
  saveNickname,
  type AuthUser,
  type SignInResult,
} from "../services/authService"
import { ALL_APP_STORAGE_KEYS } from "../services/storageKeys"
import { AuthContext } from "./useAuth"

async function restoreSession(): Promise<AuthUser | null> {
  const user = await getSignedInUser()
  if (user) {
    startSync(user.id)
    await syncNow()
  }
  return user
}

async function finishSignIn(
  result: SignInResult,
  event: AuthFlashPayload["event"],
): Promise<SignInResult> {
  if (result === "needs-code") return result
  const user = await getSignedInUser()
  if (!user) throw new Error("Sign-in did not complete. Please try again.")
  startSync(user.id)
  const syncOk = await syncNow()
  setAuthFlash({ event, nickname: user.nickname, syncOk })
  window.location.reload()
  return result
}

async function logout(options?: { clearBrowserData?: boolean }) {
  const synced = await syncNow()
  if (
    options?.clearBrowserData &&
    !synced &&
    !window.confirm(
      "Your latest changes could not be saved to your account. Clear this browser and lose them?",
    )
  ) {
    return
  }
  await logOut()
  stopSync()
  if (options?.clearBrowserData) {
    for (const key of ALL_APP_STORAGE_KEYS) localStorage.removeItem(key)
  }
  window.location.reload()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    restoreSession()
      .then(setUser)
      .catch(error => console.error("Could not restore session:", error))
      .finally(() => setIsLoading(false))
  }, [])

  const value = useMemo(
    () => ({
      user,
      login: async (email: string, password: string) =>
        finishSignIn(await logIn(email, password), "login"),
      register: async (email: string, nickname: string, password: string) =>
        finishSignIn(
          await createAccount(email, nickname, password),
          "register",
        ),
      confirm: async (email: string, code: string, password: string) =>
        finishSignIn(await confirmAccount(email, code, password), "register"),
      updateNickname: async (nickname: string) =>
        setUser(await saveNickname(nickname)),
      logout,
    }),
    [user],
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
