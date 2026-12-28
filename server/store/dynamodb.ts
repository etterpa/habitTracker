import { DynamoDBClient } from "@aws-sdk/client-dynamodb"
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb"
import type { DataStore } from "./types.js"

const tableName = process.env.HABIT_TRACKER_TABLE ?? "HabitTracker"

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}))

export const dynamodbStore: DataStore = {
  async ping() {
    await client.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: "META", sk: "HEALTH" },
      }),
    )
  },

  async countUsers() {
    const result = await client.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: "entity = :entity",
        ExpressionAttributeValues: { ":entity": "user" },
        Select: "COUNT",
      }),
    )
    return result.Count ?? 0
  },

  async getUserByEmail(email) {
    const result = await client.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: `EMAIL#${email}`, sk: "PROFILE" },
      }),
    )
    const item = result.Item
    if (!item) return null
    return {
      id: item.id as string,
      email: item.email as string,
      nickname: item.nickname as string,
      password_hash: item.password_hash as string,
    }
  },

  async getUserProfile(userId) {
    const result = await client.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: `USER#${userId}`, sk: "PROFILE" },
      }),
    )
    const item = result.Item
    if (!item) return null
    return {
      id: item.id as string,
      email: item.email as string,
      nickname: item.nickname as string,
    }
  },

  async insertUser(user) {
    await client.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk: `EMAIL#${user.email}`,
          sk: "PROFILE",
          entity: "user",
          id: user.id,
          email: user.email,
          nickname: user.nickname,
          password_hash: user.password_hash,
          created_at: user.created_at,
        },
        ConditionExpression: "attribute_not_exists(pk)",
      }),
    )
    await client.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk: `USER#${user.id}`,
          sk: "PROFILE",
          entity: "user",
          id: user.id,
          email: user.email,
          nickname: user.nickname,
        },
      }),
    )
  },

  async insertSession(row) {
    await client.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk: `TOKEN#${row.token_hash}`,
          sk: "SESSION",
          entity: "session",
          user_id: row.user_id,
          expires_at: row.expires_at,
          created_at: row.created_at,
        },
      }),
    )
  },

  async getSessionByTokenHash(tokenHash) {
    const result = await client.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: `TOKEN#${tokenHash}`, sk: "SESSION" },
      }),
    )
    const item = result.Item
    if (!item) return null
    return {
      user_id: item.user_id as string,
      expires_at: item.expires_at as string,
    }
  },

  async deleteSessionByTokenHash(tokenHash) {
    await client.send(
      new DeleteCommand({
        TableName: tableName,
        Key: { pk: `TOKEN#${tokenHash}`, sk: "SESSION" },
      }),
    )
  },

  async getUserAppData(userId) {
    const result = await client.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: `USER#${userId}`, sk: "DATA" },
      }),
    )
    return (result.Item?.payload as string | undefined) ?? null
  },

  async putUserAppData(userId, payload, updatedAt) {
    await client.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk: `USER#${userId}`,
          sk: "DATA",
          entity: "appdata",
          payload,
          updated_at: updatedAt,
        },
      }),
    )
  },
}