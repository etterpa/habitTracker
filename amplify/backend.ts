import { defineBackend } from "@aws-amplify/backend"
import { RemovalPolicy } from "aws-cdk-lib"
import {
  AttributeType,
  BillingMode,
  Table,
} from "aws-cdk-lib/aws-dynamodb"
import { FunctionUrlAuthType, HttpMethod } from "aws-cdk-lib/aws-lambda"
import { apiFunction } from "./functions/api/resource.js"

const backend = defineBackend({
  apiFunction,
})

const dataStack = backend.createStack("life-tracker-data")

const table = new Table(dataStack, "HabitTrackerTable", {
  partitionKey: { name: "pk", type: AttributeType.STRING },
  sortKey: { name: "sk", type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.RETAIN,
})

table.grantReadWriteData(backend.apiFunction.resources.lambda)

backend.apiFunction.addEnvironment("HABIT_TRACKER_TABLE", table.tableName)
backend.apiFunction.addEnvironment("DATA_STORE", "dynamodb")
backend.apiFunction.addEnvironment("CLIENT_ORIGIN", "https://pellegri.no")
backend.apiFunction.addEnvironment("PUBLIC_URL", "https://pellegri.no")
backend.apiFunction.addEnvironment("COOKIE_DOMAIN", "pellegri.no")

const functionUrl = backend.apiFunction.resources.lambda.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: {
    allowedOrigins: [
      "https://pellegri.no",
      "http://localhost:5173",
    ],
    allowedMethods: [HttpMethod.ALL],
    allowedHeaders: ["*"],
  },
})

backend.addOutput({
  custom: {
    apiFunctionUrl: functionUrl.url,
  },
})