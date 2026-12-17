import type { Dsl } from './dsl.ts'

export default ({ describe, context, When, Then, Failure }: Dsl) => {
  class MyError extends Error {}

  describe('Failure Expression', () => {
    describe('Failure', () => {
      When('result', () => { throw new MyError('message'); });

      context('with type', () => {
        Then($ => Failure(MyError).matches($.result));
      });

      context('with regexp', () => {
        Then($ => Failure(/message/).matches($.result));
      });

      context('with type and regexp', () => {
        Then($ => Failure(MyError, /message/).matches($.result));
      });
    });
  });
}
