#!/usr/bin/env node
/**
 * Usage: node scripts/verify-api.mjs [baseUrl]
 * Default baseUrl: http://localhost:3001
 */
const base = (process.argv[2] ?? "http://localhost:3001").replace(/\/$/, "")
const url = `${base}/api/health`

let res
let text
try {
  res = await fetch(url, { redirect: "follow" })
  text = await res.text()
} catch (err) {
  console.error(`FAIL  ${url}`)
  console.error(`      Network error: ${err instanceof Error ? err.message : err}`)
  process.exit(1)
}

if (text.trimStart().startsWith("<!") || text.includes("<html")) {
  console.error(`FAIL  ${url}`)
  console.error("      Response is HTML (static host / SPA fallback), not the Node API.")
  console.error("      See deploy/DEPLOY-PELLEGRI.md")
  process.exit(1)
}

let body
try {
  body = JSON.parse(text)
} catch {
  console.error(`FAIL  ${url}`)
  console.error(`      Expected JSON, got: ${text.slice(0, 120)}`)
  process.exit(1)
}

if (!res.ok || !body.ok || body.database === false) {
  console.error(`FAIL  ${url}`)
  console.error(`      HTTP ${res.status}`, body)
  process.exit(1)
}

console.log(`OK    ${url}`)
console.log(`      database=true users=${body.users ?? "?"}`)