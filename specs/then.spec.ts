import assert from 'node:assert/strict'
import type { Dsl } from './dsl.ts'

export default ({ describe, context, Then }: Dsl) => {
  describe("Then(fn)", () => {

    context('with natural assertion', () => {
      Then(() => 1 === 1);
    });

    context('with assertion library', () => {
      Then(() => assert.equal(1, 1));
    });

    context('support promise', () => {
      Then(() => Promise.resolve(1));
    });
  });
}
