import Observable from 'zen-observable'
import type { Dsl } from './dsl.ts'

export default ({ describe, context, When, Then, And }: Dsl) => {
  describe('When(fn)', () => {

    describe('when is not lazy', () => {
      let x = 0;
      When(() => x++);
      Then(() => x === 1);
    });

    describe('support async', () => {
      When(($, done) => {
        setTimeout(() => {
          $.result = 'cool';
          done();
        }, 0);
      });
      Then($ => $.result === 'cool');
    });

    describe('support promise (automatically resolve)', () => {
      When(($) => Promise.resolve().then(() => $.result = 'cool'));
      Then($ => $.result === 'cool');
    });

    describe('support generator', () => {
      When(function*($) { $.result = (yield Promise.resolve('cool')) as string; });
      Then($ => $.result === 'cool');
    });

    describe('support observable', () => {
      When(($) => Observable.of('cool').map(x => $.result = x));
      Then($ => $.result === 'cool');
    });
  });

  describe('When(result, fn)', () => {

    describe('promise returned by fn will be automatically resolved', () => {

      context('resolve', () => {
        When('result', () => Promise.resolve('cool'));
        Then($ => $.result === 'cool');
      });

      context('reject', () => {
        When('result', () => Promise.reject('oops!'));
        Then($ => $.result === 'oops!');
      });
    });

    describe('support generator', () => {

      context('success', () => {
        When('result', function*() { return yield Promise.resolve('cool'); });
        Then($ => $.result === 'cool');
      });

      context('error', () => {
        When('result', function*() { return yield Promise.reject('oops!'); });
        Then($ => $.result === 'oops!');
      });
    });

    describe('support observable', () => {

      context('success', () => {
        When('result', () => Observable.of('cool'));
        Then($ => $.result[0] === 'cool');
      });

      context('error', () => {
        When('result', () => new Observable((observer) => observer.error('oops!')));
        Then($ => $.result === 'oops!');
      });
    });

    describe('can capture thrown Error', () => {
      When('result', () => { throw new Error('oops!'); });
      Then($ => $.result.message === 'oops!');
    });

    describe('if return nothing, let is still set', () => {
      When('result', () => {});
      Then($ => $.result === undefined);
      And($ => 'result' in $);
    });
  });

  describe('When(result, fn(done))', () => {
    context('async callback', () => {
      When('result', ($, done) => {
        setTimeout(() => done(null, 'cool'), 0);
      });
      Then($ => $.result === 'cool');
    });

    describe('node-style callback (2nd arg)', () => {
      When('result', ($, done) => done(null, 'cool'));
      Then($ => $.result === 'cool');

      describe('can handle falsy value', () => {
        When('false', ($, cb) => cb(null, false));
        When('zero', ($, cb) => cb(null, 0));
        When('null', ($, cb) => cb(null, null));
        When('emptystr', ($, cb) => cb(null, ""));
        When('NaN', ($, cb) => cb(null, NaN));
        Then($ => $["false"] === false);
        And($ => $.zero === 0);
        And($ => $["null"] === null);
        And($ => $.emptystr === '');
        And($ => isNaN($.NaN));
      });
    });

    describe('raw callback (1st arg)', () => {
      When('result', ($, done) => done('cool'));
      Then($ => $.result === 'cool');
    });

    describe('can capture thrown Error', () => {
      When('result', ($, done) => { throw new Error('oops!'); });
      Then($ => $.result.message === 'oops!');
    });

    describe('if return nothing, let is still set', () => {
      When('result', ($, done) => done());
      Then($ => $.result === undefined);
      And($ => 'result' in $);
    });
  });

  describe('When(result, hash)', () => {
    When('result', () => 'cool');
    Then($ => $.result === 'cool');
  });

  describe('When(result, value) is forbidden', () => {
    let message: string | null = null;
    try {
      // @ts-expect-error
      When({x: 1});
    } catch (e: any) {
      message = e.message;
    }
    Then(() => null !== message!.match(/When.*no function provided/));
  });
}
