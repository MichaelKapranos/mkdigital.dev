import { type ClientSchema, a, defineData } from "@aws-amplify/backend";

export const schema = a.schema({
  Todo: a
    .model({
      jobTitle: a.string(),
      cost: a.integer(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),

  JobSalary: a
    .model({
      jobTitle: a.string(),
      cost: a.integer(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),

  CurrentGoal: a
    .model({
      title: a.string(),
      task: a.string(),
      status: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "apiKey",
    apiKeyAuthorizationMode: {
      expiresInDays: 30,
    },
  },
});
