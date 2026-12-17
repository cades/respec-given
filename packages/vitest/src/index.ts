import { createClauses, type Context, type TypedClauses } from 'respec-given-core'
import { test, TestRunner } from 'vitest'

type Suite = NonNullable<ReturnType<typeof TestRunner.getCurrentSuite>['suite']>
type TestFile = Suite['file']

const clauses = createClauses<Suite | TestFile>({
  enclosingSuites() {
    const { suite, file } = TestRunner.getCurrentSuite()
    return [file!, ...withAncestors(suite)]
  },
  addTestCallback: (_suite, label, run) => test(label, () => run()),
  addSkippedTestCallback: (_suite, label) => test.skip(label),
})

function withAncestors(suite: Suite | undefined): Suite[] {
  return suite ? [...withAncestors(suite.suite), suite] : []
}

export const {
  Given, GivenI, Let, LetI, When, Then, ThenError, ThenFail, Invariant, And, Cleanup, Failure,
} = clauses

/** Returns `Given`, `When`, `Then` and friends, for a `$` that holds the variables in `C`. */
export function given<C extends object = Context>(): TypedClauses<C> {
  return clauses as TypedClauses<C>
}

export type * from 'respec-given-core'
