import { realpathSync } from 'node:fs'
import type { Context, GivenClauses, TypedClauses } from 'respec-given-core'
import { explainAssertionsIn } from 'respec-given-core/loader'
import { defineInterface, type Suite } from './interface.ts'

const testFiles = new Set<string>()

explainAssertionsIn((filepath) => testFiles.has(filepath))

/** Mocha interface that adds `Given`, `When`, `Then` and friends to `describe` and `it`. */
function respecGiven(rootSuite: Suite): void {
  // Mocha announces a file right before it loads it.
  rootSuite.on('pre-require', (_globals, file) => testFiles.add(realpathSync(file)))
  defineInterface(rootSuite)
}

/** Returns the global `Given`, `When`, `Then` and friends, for a `$` that holds the variables in `C`. */
export function given<C extends object = Context>(): TypedClauses<C> {
  // Mocha replaces the globals for every test file, and several files may share what this returns.
  const clauses: GivenClauses = {
    Given: (...args: [any]) => Given(...args),
    GivenI: (...args: [any]) => GivenI(...args),
    Let: (...args: [any]) => Let(...args),
    LetI: (...args: [any]) => LetI(...args),
    When: (...args: [any]) => When(...args),
    Then: Object.assign((...args: [any]) => Then(...args), { skip: (...args: [any]) => Then.skip(...args) }),
    ThenError: (...args: [any]) => ThenError(...args),
    ThenFail: (...args: [any]) => ThenFail(...args),
    Invariant: (...args: [any]) => Invariant(...args),
    And: (...args: [any]) => And(...args),
    Cleanup: (...args: [any]) => Cleanup(...args),
    Failure: (...args: [any]) => Failure(...args),
  }
  return clauses as TypedClauses<C>
}

// For `require('respec-given').given`.
respecGiven.given = given

export type * from 'respec-given-core'
// `module.exports` is what `require('respec-given')` returns.
export { respecGiven as default, respecGiven as 'module.exports' }
