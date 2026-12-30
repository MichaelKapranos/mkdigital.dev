import assert from 'node:assert/strict';
import test from 'node:test';
import { schema } from '../amplify/data/resource.ts';

test('public API access to each existing model is read-only', () => {
  const generated = schema.transform().schema;
  for (const model of ['Todo', 'JobSalary', 'CurrentGoal']) {
    const declaration = generated.split('\n').find((line) => line.startsWith(`type ${model} `));
    assert.equal(
      declaration,
      `type ${model} @model @auth(rules: [{allow: public, provider: apiKey, operations: [read]}])`,
    );
  }
});
