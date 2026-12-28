import type { AppDataSnapshot } from "../types/appData"
import { readJson, writeJson } from "./jsonStorage"
import { HABITS_STORAGE_KEY } from "./habitStorage"
import {
  BADGES_STORAGE_KEY,
  MEDIA_STORAGE_KEY,
  STORIES_STORAGE_KEY,
} from "./storageKeys"
import { api } from "./apiClient"
import type { Habit } from "../context/useHabits"
import type { Story, Badge, MediaItem } from "../types/models"

let remoteSyncEnabled = false
let syncTimer: ReturnType<typeof setTimeout> | null = null

export function isRemoteSyncEnabled(): boolean {
  return remoteSyncEnabled
}

export function setRemoteSyncEnabled(enabled: boolean): void {
  remoteSyncEnabled = enabled
  if (!enabled && syncTimer) {
    clearTimeout(syncTimer)
    syncTimer = null
  }
}

export function readLocalAppSnapshot(): AppDataSnapshot {
  return {
    habits: readJson<Habit[]>(HABITS_STORAGE_KEY, []),
    stories: readJson<Story[]>(STORIES_STORAGE_KEY, []),
    badges: readJson<Badge[]>(BADGES_STORAGE_KEY, []),
    media: readJson<MediaItem[]>(MEDIA_STORAGE_KEY, []),
  }
}

export function writeLocalAppSnapshot(snapshot: AppDataSnapshot): void {
  writeJson(HABITS_STORAGE_KEY, snapshot.habits)
  writeJson(STORIES_STORAGE_KEY, snapshot.stories)
  writeJson(BADGES_STORAGE_KEY, snapshot.badges)
  writeJson(MEDIA_STORAGE_KEY, snapshot.media)
}

function mergeHabits(local: Habit[], remote: Habit[]): Habit[] {
  const byId = new Map<string, Habit>()
  for (const h of remote) byId.set(h.id, h)
  for (const h of local) {
    const existing = byId.get(h.id)
    if (!existing) {
      byId.set(h.id, h)
      continue
    }
    const dates = new Set([
      ...existing.completions.map(d => d.toISOString()),
      ...h.completions.map(d => d.toISOString()),
    ])
    byId.set(h.id, {
      ...existing,
      name: h.name || existing.name,
      completions: [...dates].map(s => new Date(s)),
    })
  }
  return [...byId.values()]
}

function mergeById<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const byId = new Map<string, T>()
  for (const item of remote) byId.set(item.id, item)
  for (const item of local) {
    if (!byId.has(item.id)) byId.set(item.id, item)
  }
  return [...byId.values()]
}

function mergeStories(local: Story[], remote: Story[]): Story[] {
  const byId = new Map<string, Story>()
  for (const s of remote) byId.set(s.id, s)
  for (const s of local) {
    const existing = byId.get(s.id)
    if (!existing || s.updatedAt > existing.updatedAt) {
      byId.set(s.id, s)
    }
  }
  return [...byId.values()]
}

export function mergeAppSnapshots(
  local: AppDataSnapshot,
  remote: AppDataSnapshot | null,
): AppDataSnapshot {
  if (!remote) return local
  return {
    habits: mergeHabits(local.habits, remote.habits),
    stories: mergeStories(local.stories, remote.stories),
    badges: mergeById(local.badges, remote.badges),
    media: mergeById(local.media, remote.media),
  }
}

export function scheduleRemoteSync(): void {
  if (!remoteSyncEnabled) return
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    syncTimer = null
    void pushLocalToRemote()
  }, 400)
}

async function pushLocalToRemote(): Promise<void> {
  if (!remoteSyncEnabled) return
  const snapshot = readLocalAppSnapshot()
  await api.putData(snapshot)
}

export async function pullRemoteAndMerge(): Promise<AppDataSnapshot> {
  const local = readLocalAppSnapshot()
  const { data } = await api.getData()
  const remote =
    data && typeof data === "object"
      ? (data as AppDataSnapshot)
      : null
  const merged = mergeAppSnapshots(local, remote)
  writeLocalAppSnapshot(merged)
  await api.putData(merged)
  return merged
}