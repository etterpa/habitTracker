import { useId, useState } from "react"
import { useAuth } from "../context/AuthProvider"
import { Button } from "./Button"
import { Field, Label } from "./Field"

type Step = "credentials" | "code"

export function AuthPanel() {
  const { user, isLoading, requestLoginCode, verifyLoginCode, logout } =
    useAuth()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("credentials")
  const [email, setEmail] = useState("")
  const [nickname, setNickname] = useState("")
  const [code, setCode] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formId = useId()

  if (isLoading) {
    return (
      <span className="text-sm text-zinc-500 shrink-0">Checking session…</span>
    )
  }

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
        <span className="text-sm text-zinc-300" title={user.email}>
          Hi, <span className="font-semibold text-violet-300">{user.nickname}</span>
        </span>
        <Button variant="secondary" onClick={() => void logout()}>
          Log out
        </Button>
        <Button
          variant="ghost-destructive"
          onClick={() => void logout({ clearBrowserData: true })}
        >
          Log out &amp; clear browser
        </Button>
      </div>
    )
  }

  return (
    <div className="relative shrink-0">
      <Button variant="secondary" onClick={() => setOpen(v => !v)}>
        Sign in
      </Button>

      {open ? (
        <div
          className="absolute right-0 top-full mt-2 z-30 w-[min(100vw-1.5rem,22rem)] rounded-xl border border-zinc-700 bg-zinc-900 p-4 shadow-xl"
          role="dialog"
          aria-labelledby={`${formId}-title`}
        >
          <h2 id={`${formId}-title`} className="text-sm font-semibold mb-3">
            Sign in with email
          </h2>
          <p className="text-xs text-zinc-500 mb-4">
            We email you an 8-digit code. Stay signed in on this device for 30
            days.
          </p>

          {step === "credentials" ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={e => {
                e.preventDefault()
                setError(null)
                setPending(true)
                void requestLoginCode(email, nickname)
                  .then(() => setStep("code"))
                  .catch(err =>
                    setError(
                      err instanceof Error ? err.message : "Could not send code",
                    ),
                  )
                  .finally(() => setPending(false))
              }}
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${formId}-email`}>Email</Label>
                <Field
                  id={`${formId}-email`}
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${formId}-nickname`}>Nickname</Label>
                <Field
                  id={`${formId}-nickname`}
                  autoComplete="nickname"
                  required
                  minLength={2}
                  value={nickname}
                  onChange={e => setNickname(e.target.value)}
                />
              </div>
              {error ? (
                <p className="text-xs text-red-400" role="alert">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending ? "Sending…" : "Send verification code"}
              </Button>
            </form>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={e => {
                e.preventDefault()
                setError(null)
                setPending(true)
                void verifyLoginCode(email, code)
                  .catch(err =>
                    setError(
                      err instanceof Error ? err.message : "Verification failed",
                    ),
                  )
                  .finally(() => setPending(false))
              }}
            >
              <p className="text-xs text-zinc-400">
                Code sent to <span className="text-zinc-200">{email}</span>
              </p>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${formId}-code`}>8-digit code</Label>
                <Field
                  id={`${formId}-code`}
                  inputMode="numeric"
                  pattern="\d{8}"
                  maxLength={8}
                  required
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
                />
              </div>
              {error ? (
                <p className="text-xs text-red-400" role="alert">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={pending || code.length !== 8}>
                {pending ? "Verifying…" : "Verify & sign in"}
              </Button>
              <button
                type="button"
                className="text-xs text-zinc-500 hover:text-zinc-300 text-left"
                onClick={() => {
                  setStep("credentials")
                  setCode("")
                  setError(null)
                }}
              >
                Use a different email
              </button>
            </form>
          )}
        </div>
      ) : null}
    </div>
  )
}