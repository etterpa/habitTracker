import { HABITS_STORAGE_KEY } from "./habitStorage"

export const STORIES_STORAGE_KEY = "habit-tracker-stories"
export const BADGES_STORAGE_KEY = "habit-tracker-badges"
export const MEDIA_STORAGE_KEY = "habit-tracker-media"

export const ALL_APP_STORAGE_KEYS = [
  HABITS_STORAGE_KEY,
  STORIES_STORAGE_KEY,
  BADGES_STORAGE_KEY,
  MEDIA_STORAGE_KEY,
] as const