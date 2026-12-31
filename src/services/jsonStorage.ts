import { parseISO } from "date-fns"

let onWrite: (() => void) | null = null

/** Called after every `writeJson`. */
export function setWriteListener(listener: () => void): void {
  onWrite = listener
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return fallback
    return JSON.parse(raw, dateReviver) as T
  } catch {
    return fallback
  }
}

export function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
  onWrite?.()
}

function dateReviver(_key: string, value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return parseISO(value)
  }
  return value
}
