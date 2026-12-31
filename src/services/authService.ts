import {
  confirmSignUp,
  fetchAuthSession,
  resendSignUpCode,
  signIn,
  signOut,
  signUp,
  updateUserAttributes,
} from "aws-amplify/auth"
import { isBackendConfigured } from "./amplifyClient"

export type AuthUser = {
  id: string
  email: string
  nickname: string
}

export type SignInResult = "signed-in" | "needs-code"

function assertBackend(): void {
  if (!isBackendConfigured) {
    throw new Error("Sign-in is unavailable: no backend is deployed yet.")
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function getSignedInUser(): Promise<AuthUser | null> {
  if (!isBackendConfigured) return null
  const { tokens } = await fetchAuthSession()
  const claims = tokens?.idToken?.payload
  if (!claims?.sub) return null
  const email = String(claims.email ?? "")
  return {
    id: claims.sub,
    email,
    nickname: String(claims.nickname ?? email),
  }
}

export async function logIn(
  email: string,
  password: string,
): Promise<SignInResult> {
  assertBackend()
  const username = normalizeEmail(email)
  const { nextStep } = await signIn({ username, password })
  switch (nextStep.signInStep) {
    case "DONE":
      return "signed-in"
    case "CONFIRM_SIGN_UP":
      await resendSignUpCode({ username })
      return "needs-code"
    default:
      throw new Error(`Unsupported sign-in step: ${nextStep.signInStep}`)
  }
}

export async function createAccount(
  email: string,
  nickname: string,
  password: string,
): Promise<SignInResult> {
  assertBackend()
  const username = normalizeEmail(email)
  const { nextStep } = await signUp({
    username,
    password,
    options: {
      userAttributes: {
        email: username,
        nickname: nickname.trim().slice(0, 64),
      },
    },
  })
  return nextStep.signUpStep === "CONFIRM_SIGN_UP"
    ? "needs-code"
    : logIn(username, password)
}

export async function confirmAccount(
  email: string,
  code: string,
  password: string,
): Promise<SignInResult> {
  const username = normalizeEmail(email)
  await confirmSignUp({ username, confirmationCode: code.trim() })
  return logIn(username, password)
}

export async function resendCode(email: string): Promise<void> {
  await resendSignUpCode({ username: normalizeEmail(email) })
}

export async function saveNickname(nickname: string): Promise<AuthUser | null> {
  await updateUserAttributes({ userAttributes: { nickname } })
  // The nickname is read from the ID token, which keeps the old one until then.
  await fetchAuthSession({ forceRefresh: true })
  return getSignedInUser()
}

export async function logOut(): Promise<void> {
  if (isBackendConfigured) await signOut()
}
