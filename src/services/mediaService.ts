import type { MediaItem } from "../types/models"
import { readJson, writeJson } from "./jsonStorage"

const STORAGE_KEY = "habit-tracker-media"

export function listMedia(): MediaItem[] {
  return readJson<MediaItem[]>(STORAGE_KEY, [])
}

export function saveMediaItems(items: MediaItem[]): void {
  writeJson(STORAGE_KEY, items)
}

export function addMediaItem(input: {
  title: string
  kind: MediaItem["kind"]
}): MediaItem {
  const items = listMedia()
  const created: MediaItem = {
    id: crypto.randomUUID(),
    title: input.title,
    kind: input.kind,
  }
  saveMediaItems([...items, created])
  return created
}

export function updateMediaItem(
  id: string,
  patch: Pick<MediaItem, "title" | "kind">,
): void {
  const items = listMedia()
  const index = items.findIndex(m => m.id === id)
  if (index === -1) throw new Error("Media item not found")
  items[index] = { ...items[index], ...patch }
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