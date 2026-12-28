import { createRequire } from "node:module"
import type { DataStore } from "./store/types.js"

const require = createRequire(import.meta.url)

/** SQLite store — not bundled into the Amplify Lambda function. */
export function createLocalStore(): DataStore {
  return require("./store/sqlite.js").sqliteStore as DataStore
}