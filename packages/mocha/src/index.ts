import { createCore, type TestFunction } from 'respec-given-core'

interface Suite {
  file?: string
  pending: boolean
  addTest(test: Test): void
  on(event: 'pre-require', listener: (globals: Record<string, unknown>, file: string, mocha: object) => void): void
}

interface Test {
  file?: string
}

/** Mocha interface that adds `Given`, `When`, `Then` and friends to `describe` and `it`. */
function respecGiven(rootSuite: Suite): void {
  rootSuite.on('pre-require', (globals, file, mocha) => {
    // Taken from the running Mocha, because importing it could load a second copy.
    const { create } = rootSuite.constructor as unknown as { create(parent: Suite, title: string): Suite }
    const { Test } = mocha.constructor as unknown as { Test: new (title: string, fn?: TestFunction) => Test }

    function addSuite(parent: Suite, title: string): Suite {
      const suite = create(parent, title)
      suite.file = file
      return suite
    }

    function addTest(suite: Suite, label: string, fn?: TestFunction): void {
      const test = new Test(label, fn)
      test.file = file
      suite.addTest(test)
    }

    const { describe, xdescribe, it, ...clauses } = createCore<Suite>({
      rootSuite,
      addSuiteCallback: addSuite,
      addSkippedSuiteCallback(parent, title) {
        const suite = addSuite(parent, title)
        suite.pending = true
        return suite
      },
      addTestCallback: addTest,
      addSkippedTestCallback: (suite, label) => addTest(suite, label),
    })
    const xit = (title: string): void => it(title)

    globals.describe = globals.context = Object.assign(describe, { skip: xdescribe })
    globals.xdescribe = globals.xcontext = xdescribe
    globals.it = globals.specify = Object.assign(it, { skip: xit })
    globals.xit = globals.xspecify = xit
    Object.assign(globals, clauses)
  })
}

export type * from 'respec-given-core'
// `module.exports` is what `require('respec-given')` returns.
export { respecGiven as default, respecGiven as 'module.exports' }
