import { HABITS_STORAGE_KEY } from "./habitStorage"

export const STORIES_STORAGE_KEY = "habit-tracker-stories"
export const BADGES_STORAGE_KEY = "habit-tracker-badges"
export const MEDIA_STORAGE_KEY = "habit-tracker-media"
export const SYNC_BASE_STORAGE_KEY = "habit-tracker-sync-base"

// The sync base must be cleared together with the data. Left behind, it would
// make the next sign-in treat every item as deleted in this browser.
export const ALL_APP_STORAGE_KEYS = [
  HABITS_STORAGE_KEY,
  STORIES_STORAGE_KEY,
  BADGES_STORAGE_KEY,
  MEDIA_STORAGE_KEY,
  SYNC_BASE_STORAGE_KEY,
] as const
