import { createApp } from "./app.js"

const port = Number(process.env.PORT ?? 3001)
const app = createApp()

app.listen(port, () => {
  const publicUrl =
    process.env.PUBLIC_URL?.replace(/\/$/, "") ??
    process.env.CLIENT_ORIGIN?.replace(/\/$/, "") ??
    "http://localhost:5173"
  const store =
    process.env.DATA_STORE === "dynamodb" ? "DynamoDB" : "SQLite"

  console.info(`Life Tracker server on http://localhost:${port} (${store})`)
  console.info(`Public URL (CORS): ${publicUrl}`)
})