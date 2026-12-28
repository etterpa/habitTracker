import type { Story } from "../types/models"
import { readJson, writeJson } from "./jsonStorage"

import { STORIES_STORAGE_KEY as STORAGE_KEY } from "./storageKeys"

export function listStories(): Story[] {
  const stories = readJson<Story[]>(STORAGE_KEY, [])
  return [...stories].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
  )
}

export function saveStory(input: {
  id?: string
  title: string
  body: string
}): Story {
  const stories = readJson<Story[]>(STORAGE_KEY, [])
  const now = new Date()

  if (input.id != null) {
    const index = stories.findIndex(s => s.id === input.id)
    if (index === -1) throw new Error("Story not found")
    const updated: Story = {
      ...stories[index],
      title: input.title,
      body: input.body,
      updatedAt: now,
    }
    stories[index] = updated
    writeJson(STORAGE_KEY, stories)
    return updated
  }

  const created: Story = {
    id: crypto.randomUUID(),
    title: input.title,
    body: input.body,
    updatedAt: now,
  }
  writeJson(STORAGE_KEY, [...stories, created])
  return created
}

export function deleteStory(id: string): void {
  const stories = readJson<Story[]>(STORAGE_KEY, [])
  writeJson(
    STORAGE_KEY,
    stories.filter(s => s.id !== id),
  )
}