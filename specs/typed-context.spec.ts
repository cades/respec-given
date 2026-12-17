import Observable from 'zen-observable'
import type { TypedClauses } from 'respec-given-core'
import type { Dsl } from './dsl.ts'

export interface Variables {
  stack: string[]
  size: number
  result: string | undefined
  letters: string[]
  failure: Error
  pending: Promise<string>
  read(callback: (error: null, size: number) => void): void
}

type TypedDsl = TypedClauses<Variables> & Pick<Dsl, 'describe' | 'context'>

/** The behavior that all adapters share when the test file declares the type of `$`. */
export function defineTypedSpecs({ describe, context, ...clauses }: TypedDsl): void {
  const { Given, GivenI, Let, LetI, When, Then, ThenError, ThenFail, Invariant, And, Cleanup, Failure } = clauses

  describe('typed context', () => {
    Given('stack', () => ['a', 'b'])
    Invariant($ => $.stack.length <= 3)
    Cleanup($ => { $.stack.length = 0 })

    context('declares variables', () => {
      Let({ size: $ => $.stack.length, result: () => undefined })
      Then($ => $.size === 2)
      And($ => $.result === undefined)
      Then('with a label', $ => $.stack[0] === 'a')
      ThenFail($ => $.size === 3)
      ThenError($ => { $.stack.at(5)!.trim() })
      Then.skip($ => $.size === 3)
    })

    context('lets an inner variable replace an outer one', () => {
      Given('size', $ => $.stack.length)
      Given('stack', () => ['a'])
      Then($ => $.size === 1)
    })

    context('keeps a promise that a lazy variable returns', () => {
      Given('pending', async () => 'a')
      When('result', $ => $.pending)
      Then($ => $.pending instanceof Promise)
      And($ => $.result === 'a')
    })

    context('waits for what an immediate variable returns', () => {
      GivenI('size', async $ => $.stack.length)
      LetI('letters', () => Observable.of('a', 'b'))
      Then($ => $.size === 2)
      And($ => $.letters.join() === 'a,b')
    })

    context('stores what When produces', () => {
      context('directly', () => {
        When('result', $ => $.stack.pop())
        Then($ => $.result === 'b')
      })

      context('through `this`', () => {
        When('result', function () { return this.stack.pop() })
        Then(function () { return this.result === 'b' })
      })

      context('through a promise', () => {
        When('result', async $ => $.stack.pop())
        Then($ => $.result === 'b')
      })

      context('through a generator', () => {
        When('size', function* ($) { return (yield Promise.resolve($.stack.length)) as number })
        Then($ => $.size === 2)
      })

      context('through a callback', () => {
        Given('read', $ => callback => callback(null, $.stack.length))
        When('size', ($, done) => $.read(done))
        Then($ => $.size === 2)
      })

      context('by throwing', () => {
        When('failure', () => { throw new Error('oops!') })
        Then($ => $.failure.message === 'oops!')
        And($ => Failure(Error, /oops/).matches($.failure))
      })

      context('without a name', () => {
        When($ => $.stack.push('c'))
        Then($ => $.stack.length === 3)
      })
    })
  })
}

/** Is only compiled, never called. */
export function rejectedByTypeScript({ Given, GivenI, When, Then, And, Invariant }: TypedDsl): void {
  // @ts-expect-error: unknown variable
  Then($ => $.stak.length === 2)
  // @ts-expect-error: unknown variable
  Then.skip($ => $.stak.length === 2)
  // @ts-expect-error: unknown variable
  And($ => $.stak.length === 2)
  // @ts-expect-error: unknown variable
  Invariant($ => $.stak.length === 2)
  // @ts-expect-error: unknown variable
  Given($ => { $.stak = [] })
  // @ts-expect-error: unknown name
  Given('stak', () => [])
  // @ts-expect-error: unknown name
  Given({ stak: () => [] })
  // @ts-expect-error: number instead of string[]
  Given('stack', () => 5)
  // @ts-expect-error: number instead of string[]
  Given({ stack: () => 5 })
  // @ts-expect-error: a lazy variable does not wait for a promise
  Given('stack', async () => ['a'])
  // @ts-expect-error: a lazy variable is not passed a callback
  Given('size', ($, done) => done(null, 1))
  // @ts-expect-error: a lazy variable needs a value
  Given('size', () => {})
  // @ts-expect-error: promise of a number instead of a string
  When('result', async $ => $.stack.length)
  // @ts-expect-error: string instead of number
  When('size', ($, done) => done(null, 'a'))
  // @ts-expect-error: number instead of string[]
  GivenI('stack', () => 5)
}
