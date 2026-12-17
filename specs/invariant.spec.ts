import assert from 'node:assert/strict'
import type { Dsl } from './dsl.ts'

export default ({ describe, context, Given, When, Then, Invariant }: Dsl) => {
  describe("Invariants", () => {
    Given('info', () => []);
    Invariant($ => $.info.push("I1"));
    Then($ => assert.deepEqual($.info, ["I1"]));

    context("with nested invariants", () => {
      Invariant($ => $.info.push("I2"));
      Then($ => assert.deepEqual($.info, ["I1", "I2"]));
    });

    context("with multiple invariants", () => {
      Invariant($ => $.info.push("I2a"));
      Invariant($ => $.info.push("I2b"));
      Then($ => assert.deepEqual($.info, ["I1", "I2a", "I2b"]));
    });

    context("with a when", () => {
      Invariant($ => $.info.push("I2"));
      When('when_info', $ => $.info.slice());
      Then($ => assert.deepEqual($.info, ["I1", "I2"]));
      Then($ => assert.deepEqual($.when_info, []));
    });
  });
}
