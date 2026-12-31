import { dataClient } from "./amplifyClient"
import { HABITS_STORAGE_KEY } from "./habitStorage"
import { setWriteListener } from "./jsonStorage"
import {
  BADGES_STORAGE_KEY,
  MEDIA_STORAGE_KEY,
  STORIES_STORAGE_KEY,
  SYNC_BASE_STORAGE_KEY,
} from "./storageKeys"
import {
  KINDS,
  planSync,
  type Kind,
  type LocalData,
  type RawItem,
  type SyncBase,
  type SyncRecord,
} from "./syncPlan"

const STORAGE_KEYS: Record<Kind, string> = {
  habits: HABITS_STORAGE_KEY,
  stories: STORIES_STORAGE_KEY,
  badges: BADGES_STORAGE_KEY,
  media: MEDIA_STORAGE_KEY,
}

const PUSH_BATCH_SIZE = 10

let activeUserId: string | null = null
let syncTimer: ReturnType<typeof setTimeout> | null = null
let queue: Promise<void> = Promise.resolve()

let syncFailed = false
const failureListeners = new Set<() => void>()

export function hasSyncFailed(): boolean {
  return syncFailed
}

export function subscribeToSyncFailure(listener: () => void): () => void {
  failureListeners.add(listener)
  return () => failureListeners.delete(listener)
}

function setSyncFailed(failed: boolean): void {
  if (syncFailed === failed) return
  syncFailed = failed
  for (const listener of failureListeners) listener()
}

function readRaw(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null")
  } catch {
    return null
  }
}

function readLocal(): LocalData {
  const local: LocalData = {}
  for (const kind of KINDS) {
    const items = readRaw(STORAGE_KEYS[kind])
    if (Array.isArray(items)) local[kind] = items as RawItem[]
  }
  return local
}

function readBase(userId: string): SyncBase {
  const stored = readRaw(SYNC_BASE_STORAGE_KEY) as {
    userId: string
    records: SyncBase
  } | null
  return stored?.userId === userId ? stored.records : {}
}

function writeBase(userId: string, records: SyncBase): void {
  localStorage.setItem(
    SYNC_BASE_STORAGE_KEY,
    JSON.stringify({ userId, records }),
  )
}

function assertNoErrors(errors: { message: string }[] | undefined): void {
  if (errors?.length) throw new Error(errors.map(e => e.message).join("; "))
}

async function listRemote(userId: string): Promise<SyncRecord[]> {
  const records: SyncRecord[] = []
  let nextToken: string | null | undefined
  do {
    const page = await dataClient.models.AppItem.list({
      userId,
      limit: 1000,
      nextToken,
    })
    assertNoErrors(page.errors)
    for (const item of page.data) {
      if (!item.kind) continue
      records.push({
        itemId: item.itemId,
        kind: item.kind,
        position: item.position,
        payload: item.payload ?? null,
        revision: item.revision,
      })
    }
    nextToken = page.nextToken
  } while (nextToken)
  return records
}

async function pushRecord(
  userId: string,
  record: SyncRecord,
  exists: boolean,
): Promise<void> {
  const input = { userId, ...record }
  const { errors } = exists
    ? await dataClient.models.AppItem.update(input)
    : await dataClient.models.AppItem.create(input)
  assertNoErrors(errors)

  if (activeUserId !== userId) return
  const base = readBase(userId)
  if (record.payload === null) delete base[record.itemId]
  else base[record.itemId] = record
  writeBase(userId, base)
}

async function runSync(userId: string): Promise<void> {
  const remote = await listRemote(userId)
  if (activeUserId !== userId) return

  // No await from here until localStorage is written, so an edit made while the
  // request was running is part of the merge instead of being overwritten.
  const { merged, base, pushes } = planSync(
    readLocal(),
    readBase(userId),
    remote,
    () => crypto.randomUUID(),
  )
  for (const kind of KINDS) {
    localStorage.setItem(STORAGE_KEYS[kind], JSON.stringify(merged[kind]))
  }
  writeBase(userId, base)

  for (let i = 0; i < pushes.length; i += PUSH_BATCH_SIZE) {
    const results = await Promise.allSettled(
      pushes
        .slice(i, i + PUSH_BATCH_SIZE)
        .map(({ record, exists }) => pushRecord(userId, record, exists)),
    )
    const failure = results.find(result => result.status === "rejected")
    if (failure) throw failure.reason
  }
}

function cancelScheduledSync(): void {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = null
}

/** Merges this browser with the cloud. Resolves to false if that failed. */
export function syncNow(): Promise<boolean> {
  cancelScheduledSync()
  const userId = activeUserId
  if (!userId) return Promise.resolve(true)

  const result = queue.then(async () => {
    if (activeUserId !== userId) return true
    try {
      await runSync(userId)
      setSyncFailed(false)
      return true
    } catch (error) {
      console.error("Sync failed:", error)
      setSyncFailed(true)
      return false
    }
  })
  queue = result.then(() => undefined)
  return result
}

export function startSync(userId: string): void {
  activeUserId = userId
}

export function stopSync(): void {
  activeUserId = null
  cancelScheduledSync()
  setSyncFailed(false)
}

setWriteListener(() => {
  if (!activeUserId) return
  cancelScheduledSync()
  syncTimer = setTimeout(() => void syncNow(), 400)
})
