const AUTH_FLASH_KEY = "ht_auth_flash"

export type AuthFlashPayload = {
  event: "login" | "register"
  nickname: string
  syncOk: boolean
}

export function setAuthFlash(payload: AuthFlashPayload): void {
  sessionStorage.setItem(AUTH_FLASH_KEY, JSON.stringify(payload))
}

export function consumeAuthFlash(): AuthFlashPayload | null {
  const raw = sessionStorage.getItem(AUTH_FLASH_KEY)
  if (!raw) return null
  sessionStorage.removeItem(AUTH_FLASH_KEY)
  try {
    return JSON.parse(raw) as AuthFlashPayload
  } catch {
    return null
  }
}