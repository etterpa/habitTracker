import { defineFunction } from "@aws-amplify/backend"

export const apiFunction = defineFunction({
  name: "life-tracker-api",
  entry: "./handler.ts",
  timeoutSeconds: 30,
  memoryMB: 512,
  environment: {
    DATA_STORE: "dynamodb",
    NODE_ENV: "production",
  },
})