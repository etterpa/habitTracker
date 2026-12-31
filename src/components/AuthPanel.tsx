import { useId, useState } from "react"
import { useAuth } from "../context/useAuth"
import { resendCode } from "../services/authService"
import { Button } from "./Button"
import { Field, Label } from "./Field"

type Mode = "login" | "register" | "confirm"

export function AuthPanel() {
  const { user, login, register, confirm, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>("login")
  const [email, setEmail] = useState("")
  const [nickname, setNickname] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const formId = useId()

  function run(action: Promise<void>) {
    setError(null)
    setNotice(null)
    setPending(true)
    action
      .catch(err =>
        setError(err instanceof Error ? err.message : "Request failed"),
      )
      .finally(() => setPending(false))
  }

  async function submit() {
    const result = await (mode === "login"
      ? login(email, password)
      : mode === "register"
        ? register(email, nickname, password)
        : confirm(email, code, password))
    if (result === "needs-code") setMode("confirm")
  }

  async function sendNewCode() {
    await resendCode(email)
    setNotice("New code sent.")
  }

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
        <span className="text-sm text-zinc-300" title={user.email}>
          Hi, <span className="font-semibold text-violet-300">{user.nickname}</span>
        </span>
        <Button variant="secondary" disabled={pending}
          onClick={() => run(logout())}>
          Log out
        </Button>
        <Button
          variant="ghost-destructive"
          disabled={pending}
          onClick={() => run(logout({ clearBrowserData: true }))}
        >
          Log out &amp; clear browser
        </Button>
        {error ? (
          <p className="w-full text-right text-xs text-red-400" role="alert">
            {error}
          </p>
        ) : null}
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
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium ${
                mode === "login"
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-800 text-zinc-400"
              }`}
              onClick={() => {
                setMode("login")
                setError(null)
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium ${
                mode === "register"
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-800 text-zinc-400"
              }`}
              onClick={() => {
                setMode("register")
                setError(null)
              }}
            >
              Create account
            </button>
          </div>

          <h2 id={`${formId}-title`} className="text-sm font-semibold mb-1">
            {mode === "login"
              ? "Welcome back"
              : mode === "register"
                ? "Create your account"
                : "Check your email"}
          </h2>
          <p className="text-xs text-zinc-500 mb-4">
            {mode === "confirm"
              ? `Enter the code sent to ${email}.`
              : mode === "register"
                ? "Use at least 8 characters with upper and lower case, a number and a symbol."
                : "Stay signed in on this device for 30 days."}
          </p>

          <form
            className="flex flex-col gap-3"
            onSubmit={e => {
              e.preventDefault()
              run(submit())
            }}
          >
            {mode === "confirm" ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${formId}-code`}>Confirmation code</Label>
                <Field
                  id={`${formId}-code`}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value)}
                />
              </div>
            ) : (
              <>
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
                {mode === "register" ? (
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
                ) : null}
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${formId}-password`}>Password</Label>
                  <Field
                    id={`${formId}-password`}
                    type="password"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                    minLength={8}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>
              </>
            )}
            {error ? (
              <p className="text-xs text-red-400" role="alert">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="text-xs text-emerald-400" role="status">
                {notice}
              </p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : mode === "register"
                    ? "Create account"
                    : "Confirm"}
            </Button>
            {mode === "confirm" ? (
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => run(sendNewCode())}
              >
                Send a new code
              </Button>
            ) : null}
          </form>
        </div>
      ) : null}
    </div>
  )
}