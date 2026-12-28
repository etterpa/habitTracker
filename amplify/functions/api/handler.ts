import serverlessExpress from "@vendia/serverless-express"
import { createApp } from "../../../server/app.js"
import { dynamodbStore } from "../../../server/store/dynamodb.js"

const app = createApp(dynamodbStore)
export const handler = serverlessExpress({ app })