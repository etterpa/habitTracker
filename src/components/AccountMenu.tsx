import { useEffect, useId, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../context/useAuth"
import type { AuthUser } from "../services/authService"

const itemClass =
  "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"

export function AccountMenu({ user }: { user: AuthUser }) {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("pointerdown", closeOnOutsidePress)
    document.addEventListener("keydown", closeOnEscape)
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress)
      document.removeEventListener("keydown", closeOnEscape)
    }
  }, [open])

  function runLogout(options?: { clearBrowserData?: boolean }) {
    setError(null)
    setPending(true)
    logout(options)
      .catch(err =>
        setError(err instanceof Error ? err.message : "Could not log out"),
      )
      .finally(() => setPending(false))
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(v => !v)}
        className="flex max-w-48 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-violet-300 transition-colors hover:bg-zinc-800"
      >
        <span className="truncate">{user.nickname}</span>
        <span aria-hidden="true" className="text-xs text-zinc-500">
          ▾
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-30 w-60 rounded-xl border border-zinc-700 bg-zinc-900 p-2 shadow-xl"
        >
          <p
            className="truncate border-b border-zinc-800 px-3 pt-1 pb-2 mb-1 text-xs text-zinc-500"
            title={user.email}
          >
            {user.email}
          </p>
          <Link
            to="/settings"
            className={`block ${itemClass}`}
            onClick={() => setOpen(false)}
          >
            Settings
          </Link>
          <button
            type="button"
            className={itemClass}
            disabled={pending}
            onClick={() => runLogout()}
          >
            Log out
          </button>
          <button
            type="button"
            className={`${itemClass} text-red-400`}
            disabled={pending}
            onClick={() => runLogout({ clearBrowserData: true })}
          >
            Log out &amp; clear browser
          </button>
          {error ? (
            <p className="px-3 py-2 text-xs text-red-400" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
