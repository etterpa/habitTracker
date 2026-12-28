import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto"

const KEY_LEN = 64
const SCRYPT_OPTIONS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
} as const

export const MIN_PASSWORD_LENGTH = 8

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEY_LEN, SCRYPT_OPTIONS)
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algorithm, saltB64, hashB64] = stored.split("$")
  if (algorithm !== "scrypt" || !saltB64 || !hashB64) return false

  const salt = Buffer.from(saltB64, "base64")
  const expected = Buffer.from(hashB64, "base64")
  if (expected.length !== KEY_LEN) return false

  const actual = scryptSync(password, salt, KEY_LEN, SCRYPT_OPTIONS)
  return timingSafeEqual(actual, expected)
}