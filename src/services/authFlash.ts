const AUTH_FLASH_KEY = "ht_auth_flash"

export type AuthFlashPayload = {
  event: "login" | "register"
  nickname: string
  syncOk: boolean
}

export function setAuthFlash(payload: AuthFlashPayload): void {
  sessionStorage.setItem(AUTH_FLASH_KEY, JSON.stringify(payload))
}

export function readAuthFlash(): AuthFlashPayload | null {
  try {
    return JSON.parse(
      sessionStorage.getItem(AUTH_FLASH_KEY) ?? "null",
    ) as AuthFlashPayload | null
  } catch {
    return null
  }
}

export function clearAuthFlash(): void {
  sessionStorage.removeItem(AUTH_FLASH_KEY)
}
