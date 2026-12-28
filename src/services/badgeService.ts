import type { Badge } from "../types/models"
import { readJson, writeJson } from "./jsonStorage"

import { BADGES_STORAGE_KEY as STORAGE_KEY } from "./storageKeys"

export function listBadges(): Badge[] {
  return readJson<Badge[]>(STORAGE_KEY, [])
}

export function saveBadge(input: {
  id?: string
  title: string
  link: string
  imageUrl: string
}): Badge {
  const badges = readJson<Badge[]>(STORAGE_KEY, [])

  if (input.id != null) {
    const index = badges.findIndex(b => b.id === input.id)
    if (index === -1) throw new Error("Badge not found")
    const updated: Badge = {
      id: input.id,
      title: input.title,
      link: input.link,
      imageUrl: input.imageUrl,
    }
    badges[index] = updated
    writeJson(STORAGE_KEY, badges)
    return updated
  }

  const created: Badge = {
    id: crypto.randomUUID(),
    title: input.title,
    link: input.link,
    imageUrl: input.imageUrl,
  }
  writeJson(STORAGE_KEY, [...badges, created])
  return created
}

export function deleteBadge(id: string): void {
  const badges = readJson<Badge[]>(STORAGE_KEY, [])
  writeJson(
    STORAGE_KEY,
    badges.filter(b => b.id !== id),
  )
}