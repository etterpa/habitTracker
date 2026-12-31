import { type ClientSchema, a, defineData } from "@aws-amplify/backend"

const schema = a.schema({
  /** One habit, story, badge or media entry. */
  AppItem: a
    .model({
      /** Cognito `sub`. Partition key, so a user's items load in one query. */
      userId: a.string().required(),
      itemId: a.string().required(),
      kind: a.enum(["habits", "stories", "badges", "media"]),
      position: a.integer().required(),
      /** The item as JSON. Null marks a deleted item, so other devices drop it. */
      payload: a.string(),
      /** Changes on every write. Lets a device tell whether the item moved on. */
      revision: a.string().required(),
    })
    .identifier(["userId", "itemId"])
    .authorization(allow => [
      allow.ownerDefinedIn("userId").identityClaim("sub"),
    ]),
})

export type Schema = ClientSchema<typeof schema>

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: "userPool" },
})
