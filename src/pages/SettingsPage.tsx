import { type FormEvent, useState } from "react"
import { Navigate } from "react-router-dom"
import { Button } from "../components/Button"
import { Field, Label } from "../components/Field"
import { useAuth } from "../context/useAuth"
import { AppLayout } from "../layout/AppLayout"
import type { AuthUser } from "../services/authService"

export function SettingsPage() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/" replace />

  return (
    <AppLayout>
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>
        <p className="text-sm text-zinc-400 mt-1">Your account details</p>
      </header>
      <AccountForm user={user} />
    </AppLayout>
  )
}

function AccountForm({ user }: { user: AuthUser }) {
  const { updateNickname } = useAuth()
  const [nickname, setNickname] = useState(user.nickname)
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const trimmed = nickname.trim()
  const canSave = trimmed.length >= 2 && trimmed !== user.nickname

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    setError(null)
    setPending(true)
    updateNickname(trimmed)
      .then(() => {
        setNickname(trimmed)
        setSaved(true)
      })
      .catch(err =>
        setError(err instanceof Error ? err.message : "Could not save"),
      )
      .finally(() => setPending(false))
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-800 bg-zinc-800/50 p-4 flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="settings-nickname">Nickname</Label>
        <Field
          id="settings-nickname"
          autoComplete="nickname"
          required
          minLength={2}
          maxLength={64}
          value={nickname}
          onChange={e => {
            setNickname(e.target.value)
            setSaved(false)
          }}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="settings-email">Email</Label>
        <Field
          id="settings-email"
          type="email"
          readOnly
          aria-describedby="settings-email-hint"
          value={user.email}
          className="text-zinc-400"
        />
        <p id="settings-email-hint" className="text-xs text-zinc-500">
          You sign in with this address. It cannot be changed here.
        </p>
      </div>
      {error ? (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending || !canSave}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {saved ? (
          <p className="text-xs text-emerald-400" role="status">
            Nickname saved.
          </p>
        ) : null}
      </div>
    </form>
  )
}
