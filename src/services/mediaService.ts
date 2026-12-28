import type { MediaItem, MediaRating } from "../types/models"
import { readJson, writeJson } from "./jsonStorage"

import { MEDIA_STORAGE_KEY as STORAGE_KEY } from "./storageKeys"

function clampRating(value: unknown): MediaRating {
  const n = typeof value === "number" ? value : 0
  const rounded = Math.round(n)
  if (rounded <= 0) return 0
  if (rounded >= 5) return 5
  return rounded as MediaRating
}

function normalizeItem(item: MediaItem): MediaItem {
  return {
    ...item,
    rating: clampRating(item.rating),
  }
}

export function listMedia(): MediaItem[] {
  const items = readJson<MediaItem[]>(STORAGE_KEY, [])
  return items.map(item => normalizeItem(item))
}

export function saveMediaItems(items: MediaItem[]): void {
  writeJson(STORAGE_KEY, items)
}

export function addMediaItem(input: {
  title: string
  kind: MediaItem["kind"]
  rating?: MediaRating
}): MediaItem {
  const items = listMedia()
  const created: MediaItem = {
    id: crypto.randomUUID(),
    title: input.title,
    kind: input.kind,
    rating: clampRating(input.rating ?? 0),
  }
  saveMediaItems([...items, created])
  return created
}

export function updateMediaItem(
  id: string,
  patch: Partial<Pick<MediaItem, "title" | "kind" | "rating">>,
): void {
  const items = listMedia()
  const index = items.findIndex(m => m.id === id)
  if (index === -1) throw new Error("Media item not found")
  const current = items[index]
  items[index] = normalizeItem({
    ...current,
    ...patch,
    title: patch.title ?? current.title,
    kind: patch.kind ?? current.kind,
    rating: patch.rating != null ? clampRating(patch.rating) : current.rating,
  })
  saveMediaItems(items)
}

export function deleteMediaItem(id: string): void {
  saveMediaItems(listMedia().filter(m => m.id !== id))
}

export function moveMediaItem(id: string, direction: "up" | "down"): void {
  const items = listMedia()
  const index = items.findIndex(m => m.id === id)
  if (index === -1) return

  const swapWith = direction === "up" ? index - 1 : index + 1
  if (swapWith < 0 || swapWith >= items.length) return

  const next = [...items]
  ;[next[index], next[swapWith]] = [next[swapWith], next[index]]
  saveMediaItems(next)
}

export function reorderMediaItem(draggedId: string, targetId: string): void {
  const items = listMedia()
  const fromIndex = items.findIndex(m => m.id === draggedId)
  const toIndex = items.findIndex(m => m.id === targetId)
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

  const next = [...items]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  saveMediaItems(next)
}