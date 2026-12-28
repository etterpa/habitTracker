import { useEffect, useState } from "react"
import { consumeAuthFlash, type AuthFlashPayload } from "../services/authFlash"
import { getApiBase } from "../services/apiClient"

type ApiStatus = "checking" | "ok" | "unreachable"

function apiUnreachableCopy(): string {
  const host = typeof window !== "undefined" ? window.location.hostname : ""
  if (host === "pellegri.no" || host.endsWith(".pellegri.no")) {
    return (
      "The API is not reachable at this domain yet. pellegri.no is still serving static files from S3/CloudFront for /api/* (you get HTML instead of JSON). " +
      "Run the Node app on your server (npm run build && npm run start) and route /api/* — or all traffic — to it. See deploy/DEPLOY-PELLEGRI.md in the repo."
    )
  }
  return (
    "Cannot reach the API. Run npm run dev (Vite + API) locally, or point /api/* to the Node server in production — static hosting alone cannot sign you in or save data."
  )
}

function flashMessage(flash: AuthFlashPayload): string {
  const { event, nickname, syncOk } = flash
  if (!syncOk) {
    return `Signed in as ${nickname}, but data could not sync with the server. Check that the API is running (npm run dev) or that /api reaches Node in production.`
  }
  if (event === "register") {
    return `Account created — welcome, ${nickname}! Your profile is stored on the server and will stay in sync while you are signed in.`
  }
  return `Welcome back, ${nickname}! Your data was loaded from the server.`
}

export function AuthNotice() {
  const [flash, setFlash] = useState<AuthFlashPayload | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking")

  useEffect(() => {
    setFlash(consumeAuthFlash())
  }, [])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setDismissed(true), 12_000)
    return () => window.clearTimeout(timer)
  }, [flash])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/health`, {
          credentials: "include",
        })
        if (cancelled) return
        const text = await res.text()
        if (!res.ok || text.trimStart().startsWith("<")) {
          setApiStatus("unreachable")
          return
        }
        let body: { ok?: boolean; database?: boolean }
        try {
          body = JSON.parse(text) as { ok?: boolean; database?: boolean }
        } catch {
          setApiStatus("unreachable")
          return
        }
        setApiStatus(body.ok && body.database !== false ? "ok" : "unreachable")
      } catch {
        if (!cancelled) setApiStatus("unreachable")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const showFlash = flash && !dismissed
  const showApiWarning = apiStatus === "unreachable" && !showFlash

  if (!showFlash && !showApiWarning) return null

  const isError = showFlash ? !flash!.syncOk : true

  return (
    <div
      className={`mx-3 sm:mx-4 mt-3 rounded-lg border px-4 py-3 text-sm flex gap-3 items-start justify-between ${
        isError
          ? "border-amber-700/80 bg-amber-950/50 text-amber-100"
          : "border-emerald-700/80 bg-emerald-950/40 text-emerald-100"
      }`}
      role="status"
    >
      <p className="leading-snug">
        {showFlash
          ? flashMessage(flash!)
          : apiUnreachableCopy()}
      </p>
      {showFlash ? (
        <button
          type="button"
          className="shrink-0 text-xs font-medium underline opacity-80 hover:opacity-100"
          onClick={() => setDismissed(true)}
        >
          Dismiss
        </button>
      ) : null}
    </div>
  )
}