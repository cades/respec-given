# respec-given-core

[![Build Status](https://github.com/cades/respec-given/actions/workflows/ci.yml/badge.svg)](https://github.com/cades/respec-given/actions/workflows/ci.yml)

respec-given-core is an library that provides given infra.

With this core, developers can develop `Given` extensions to existing test framework easily.


## Extensions that use it

* [respec-given](https://github.com/cades/respec-given/tree/master/packages/mocha), a mocha extension
* [respec-given-lab](https://github.com/cades/respec-given/tree/master/packages/lab), a lab extension
* [respec-given-vitest](https://github.com/cades/respec-given/tree/master/packages/vitest), a Vitest extension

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
