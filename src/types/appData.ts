import type { Badge, MediaItem, Story } from "./models"
import type { Habit } from "../context/useHabits"

export type AppDataSnapshot = {
  habits: Habit[]
  stories: Story[]
  badges: Badge[]
  media: MediaItem[]
}