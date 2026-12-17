import { realpathSync } from 'node:fs'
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

export type * from 'respec-given-core'
// `module.exports` is what `require('respec-given')` returns.
export { respecGiven as default, respecGiven as 'module.exports' }
