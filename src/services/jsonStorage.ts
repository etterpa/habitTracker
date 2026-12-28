import { parseISO } from "date-fns"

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
  import("./appDataSync")
    .then(({ isRemoteSyncEnabled, scheduleRemoteSync }) => {
      if (isRemoteSyncEnabled()) scheduleRemoteSync()
    })
    .catch(() => {
      // sync module unavailable during tests
    })
}

function dateReviver(_key: string, value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return parseISO(value)
  }
  return value
}