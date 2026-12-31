import type { AppDataSnapshot } from "../types/appData"

export type Kind = keyof AppDataSnapshot

export const KINDS: readonly Kind[] = ["habits", "stories", "badges", "media"]

/** Items exactly as stored in localStorage: dates are still ISO strings. */
export type RawItem = { id: string } & Record<string, unknown>

/** A kind is left out when its stored value is missing or unreadable. */
export type LocalData = Partial<Record<Kind, RawItem[]>>

export type SyncRecord = {
  itemId: string
  kind: Kind
  position: number
  /** Null marks a deleted item. */
  payload: string | null
  revision: string
}

/** Live records as this browser last saw them in the cloud, by item id. */
export type SyncBase = Record<string, SyncRecord>

export type SyncPlan = {
  merged: Record<Kind, RawItem[]>
  /** The base before any push. Each push that succeeds adds its record. */
  base: SyncBase
  pushes: { record: SyncRecord; exists: boolean }[]
}

type LocalRecord = Omit<SyncRecord, "revision"> & { payload: string }

/** Keeps known positions while they still ascend, so few items need a write. */
function toLocalRecords(
  local: LocalData,
  base: SyncBase,
): Map<string, LocalRecord> {
  const records = new Map<string, LocalRecord>()
  for (const kind of KINDS) {
    let previous = -1
    for (const item of local[kind] ?? []) {
      const known = base[item.id]?.position ?? -1
      const position = known > previous ? known : previous + 1
      previous = position
      records.set(item.id, {
        itemId: item.id,
        kind,
        position,
        payload: JSON.stringify(item),
      })
    }
  }
  return records
}

function byDay(payload: string | null | undefined): Map<string, string> {
  if (!payload) return new Map()
  const { completions } = JSON.parse(payload) as { completions?: string[] }
  return new Map(
    (completions ?? []).map(date => [new Date(date).toDateString(), date]),
  )
}

function mergeHabit(
  local: string,
  remote: string,
  base: string | null | undefined,
): string {
  const localDays = byDay(local)
  const baseDays = byDay(base)
  const days = byDay(remote)
  for (const day of baseDays.keys()) {
    if (!localDays.has(day)) days.delete(day)
  }
  for (const [day, date] of localDays) {
    if (!baseDays.has(day) && !days.has(day)) days.set(day, date)
  }
  return JSON.stringify({
    ...(JSON.parse(remote) as RawItem),
    completions: [...days.values()],
  })
}

/** Both sides changed the item since this browser last synced. */
function mergeConflict(
  local: LocalRecord,
  remote: string,
  base: SyncRecord | undefined,
): string {
  if (local.kind === "habits") {
    return mergeHabit(local.payload, remote, base?.payload)
  }
  if (local.kind === "stories") {
    const localStory = JSON.parse(local.payload) as { updatedAt: string }
    const remoteStory = JSON.parse(remote) as { updatedAt: string }
    return localStory.updatedAt > remoteStory.updatedAt ? local.payload : remote
  }
  return base ? local.payload : remote
}

/**
 * Three-way merge of this browser, the cloud, and what this browser last saw in
 * the cloud. The last one tells "deleted here" apart from "added elsewhere".
 */
export function planSync(
  local: LocalData,
  base: SyncBase,
  remote: SyncRecord[],
  newRevision: () => string,
): SyncPlan {
  const localRecords = toLocalRecords(local, base)
  const remoteRecords = new Map(remote.map(record => [record.itemId, record]))
  const nextBase: SyncBase = {}
  const live: SyncRecord[] = []
  const pushes: SyncPlan["pushes"] = []

  const take = (record: SyncRecord) => {
    if (record.payload === null) return
    nextBase[record.itemId] = record
    live.push(record)
  }
  const push = (
    item: Omit<SyncRecord, "revision">,
    known: SyncRecord | undefined,
    exists: boolean,
  ) => {
    const record = { ...item, revision: newRevision() }
    if (known) nextBase[record.itemId] = known
    if (record.payload !== null) live.push(record)
    pushes.push({ record, exists })
  }

  const ids = new Set([
    ...localRecords.keys(),
    ...Object.keys(base),
    ...remoteRecords.keys(),
  ])

  for (const id of ids) {
    const mine = localRecords.get(id)
    const known = base[id] as SyncRecord | undefined
    const theirs = remoteRecords.get(id)

    if (!mine) {
      const deletedHere = known !== undefined && local[known.kind] !== undefined
      if (deletedHere && theirs?.revision === known.revision) {
        push({ ...known, payload: null }, known, true)
      } else if (theirs) {
        take(theirs)
      }
      continue
    }

    if (!theirs) {
      push(mine, known, false)
      continue
    }

    const changedHere =
      known?.payload !== mine.payload || known.position !== mine.position
    if (!changedHere) {
      take(theirs)
    } else if (known && theirs.revision === known.revision) {
      push(mine, known, true)
    } else if (theirs.payload === null) {
      // An edit made here beats a deletion elsewhere. An item this browser
      // never synced is only a stale copy, so the deletion stands.
      if (known) push(mine, known, true)
    } else {
      const payload = mergeConflict(mine, theirs.payload, known)
      if (payload === theirs.payload) take(theirs)
      else push({ ...theirs, payload }, known, true)
    }
  }

  live.sort(
    (a, b) => a.position - b.position || a.itemId.localeCompare(b.itemId),
  )
  const merged: SyncPlan["merged"] = {
    habits: [],
    stories: [],
    badges: [],
    media: [],
  }
  for (const record of live) {
    merged[record.kind].push(JSON.parse(record.payload!) as RawItem)
  }
  return { merged, base: nextBase, pushes }
}
