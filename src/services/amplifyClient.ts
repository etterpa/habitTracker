import { Amplify } from "aws-amplify"
import { generateClient } from "aws-amplify/data"
import type { Schema } from "../../amplify/data/resource"

// A glob yields nothing when the file is absent, so the app still runs for
// guests before anyone has deployed a backend.
const outputs = Object.values(
  import.meta.glob<Parameters<typeof Amplify.configure>[0]>(
    "/amplify_outputs.json",
    { eager: true, import: "default" },
  ),
)[0]

export const isBackendConfigured = outputs !== undefined

if (outputs) Amplify.configure(outputs)

export const dataClient = generateClient<Schema>()
