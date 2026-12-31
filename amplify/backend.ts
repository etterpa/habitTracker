import { defineBackend } from "@aws-amplify/backend"
import { auth } from "./auth/resource.js"
import { data } from "./data/resource.js"

const backend = defineBackend({ auth, data })

// Guests only use localStorage, so they need no AWS identity.
backend.auth.resources.cfnResources.cfnIdentityPool.allowUnauthenticatedIdentities =
  false
