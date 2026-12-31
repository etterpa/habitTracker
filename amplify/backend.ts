import { defineBackend } from "@aws-amplify/backend"
import { Aspects } from "aws-cdk-lib"
import { CfnFunction } from "aws-cdk-lib/aws-lambda"
import { auth } from "./auth/resource.js"
import { data } from "./data/resource.js"

const backend = defineBackend({ auth, data })

// Guests only use localStorage, so they need no AWS identity.
backend.auth.resources.cfnResources.cfnIdentityPool.allowUnauthenticatedIdentities =
  false

// This AWS account rejects Lambda functions above 512 MB. Amplify Data asks for
// 1536 MB for a deploy-time helper that only copies small schema files.
const MAX_LAMBDA_MEMORY_MB = 512

Aspects.of(backend.stack).add({
  visit(node) {
    if (
      node instanceof CfnFunction &&
      (node.memorySize ?? 0) > MAX_LAMBDA_MEMORY_MB
    ) {
      node.memorySize = MAX_LAMBDA_MEMORY_MB
    }
  },
})
