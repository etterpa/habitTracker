import type { Habit } from "../context/useHabits"
import { readJson, writeJson } from "./jsonStorage"

export const HABITS_STORAGE_KEY = "habit-tracker-habits"

export function readHabitsFromStorage(): Habit[] {
  const habits = readJson<Habit[]>(HABITS_STORAGE_KEY, [])
  return Array.isArray(habits) ? habits : []
}

export function writeHabitsToStorage(habits: Habit[]): void {
  writeJson(HABITS_STORAGE_KEY, habits)
}