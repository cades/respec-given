# respec-given-core

[![Build Status](https://github.com/cades/respec-given/actions/workflows/ci.yml/badge.svg)](https://github.com/cades/respec-given/actions/workflows/ci.yml)

The part of [respec-given](https://github.com/cades/respec-given#readme) that does not depend on a test framework. Use it to bring `Given`, `When` and `Then` to another one.

To write tests, install one of these instead:

| Package | For |
| --- | --- |
| [respec-given](https://github.com/cades/respec-given/tree/master/packages/mocha) | mocha |
| [respec-given-vitest](https://github.com/cades/respec-given/tree/master/packages/vitest) | Vitest |
| [respec-given-lab](https://github.com/cades/respec-given/tree/master/packages/lab) | lab |

## Usage

```js
import { createCore } from 'respec-given-core'

const { describe, Given, When, Then } = createCore({
  rootSuite,
  addSuiteCallback: (parentSuite, title) => newSuite,
  addSkippedSuiteCallback: (parentSuite, title) => newSuite,
  addTestCallback: (suite, label, test) => {},  // `test` returns a promise
  addSkippedTestCallback: (suite, label) => {},
})
```

The source of the [lab adapter](https://github.com/cades/respec-given/blob/master/packages/lab/src/index.ts) is a complete example.

`createCore` runs the callback of `describe` right away. When the test framework has to run it, use `createClauses`. It leaves `describe` to the framework, and asks which suites are being defined:

```js
import { createClauses } from 'respec-given-core'

const { Given, When, Then } = createClauses({
  enclosingSuites: () => [testFile, outerSuite, innerSuite],  // objects, the same ones for every call in a suite
  addTestCallback: (suite, label, test) => {},  // `test` returns a promise
  addSkippedTestCallback: (suite, label) => {},
})
```

The source of the [Vitest adapter](https://github.com/cades/respec-given/blob/master/packages/vitest/src/index.ts) is a complete example.
