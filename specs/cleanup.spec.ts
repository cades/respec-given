import assert from 'node:assert/strict'
import type { Dsl } from './dsl.ts'

export default ({ describe, context, Then, ThenFail, And, Cleanup }: Dsl) => {
  describe("Cleanup(fn)", () => {

    describe("cleanup is run", () => {

      context('when Then pass', () => {
        const info: string[] = [];
        Then(() => 'pass');
        And(() => info.push('A'));
        Cleanup(() => info.push("C"));

        describe("verify", () => {
          Then(() => assert.deepEqual(["A", "C"], info));
        });
      });

      context('when Then fail', () => {
        const info: string[] = [];

        ThenFail(() => false);
        And(() => info.push('A'));
        Cleanup(() => info.push("C"));

        describe("verify", () => {
          Then(() => assert.deepEqual(["C"], info));
        });
      });

      context('when other Cleanup fail', () => {
        const info: string[] = [];
        ThenFail(() => false);
        Cleanup(() => { throw new Error('oops!'); });
        Cleanup(() => info.push("C"));

        describe("verify", () => {
          Then(() => assert.deepEqual(["C"], info));
        });
      });
    });

    describe("with nested cleanups", () => {
      const info: string[] = [];
      Cleanup(() => info.push("C-OUTER"));

      context("inner", () => {
        Then(() => info.push("T-INNER"));
        And(() => info.push("A-INNER"));
        Cleanup(() => info.push("C-INNER"));

        context("verify", () => {
          Then(() => assert.deepEqual(info, ["T-INNER", "A-INNER", "C-OUTER", "C-INNER"]));
        });
      });
    });
  });
}
