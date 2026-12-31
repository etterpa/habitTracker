import { useEffect, useState, useSyncExternalStore } from "react"
import { isBackendConfigured } from "../services/amplifyClient"
import { hasSyncFailed, subscribeToSyncFailure } from "../services/appDataSync"
import {
  clearAuthFlash,
  readAuthFlash,
  type AuthFlashPayload,
} from "../services/authFlash"

const NO_BACKEND_MESSAGE =
  "Sign-in is off because no backend is deployed. Your data stays in this browser."
const SYNC_FAILED_MESSAGE =
  "Your changes are saved in this browser but could not reach your account. They will sync with your next change or reload."

function flashMessage({ event, nickname }: AuthFlashPayload): string {
  return event === "register"
    ? `Account created — welcome, ${nickname}! Your data stays in sync while you are signed in.`
    : `Welcome back, ${nickname}! Your data is up to date.`
}

export function AuthNotice() {
  const [flash, setFlash] = useState(readAuthFlash)
  const syncFailed = useSyncExternalStore(subscribeToSyncFailure, hasSyncFailed)

  useEffect(() => {
    clearAuthFlash()
    const timer = window.setTimeout(() => setFlash(null), 12_000)
    return () => window.clearTimeout(timer)
  }, [])

  const warning = !isBackendConfigured
    ? NO_BACKEND_MESSAGE
    : syncFailed
      ? SYNC_FAILED_MESSAGE
      : null
  const greeting = flash?.syncOk ? flashMessage(flash) : null

  if (!warning && !greeting) return null

  return (
    <div
      className={`mx-3 sm:mx-4 mt-3 rounded-lg border px-4 py-3 text-sm flex gap-3 items-start justify-between ${
        warning
          ? "border-amber-700/80 bg-amber-950/50 text-amber-100"
          : "border-emerald-700/80 bg-emerald-950/40 text-emerald-100"
      }`}
      role="status"
    >
      <p className="leading-snug">{warning ?? greeting}</p>
      {warning ? null : (
        <button
          type="button"
          className="shrink-0 text-xs font-medium underline opacity-80 hover:opacity-100"
          onClick={() => setFlash(null)}
        >
          Dismiss
        </button>
      )}
    </div>
  )
}
