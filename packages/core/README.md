# respec-given-core

[![Build Status](https://github.com/cades/respec-given/actions/workflows/ci.yml/badge.svg)](https://github.com/cades/respec-given/actions/workflows/ci.yml)

respec-given-core is an library that provides given infra.

With this core, developers can develop `Given` extensions to existing test framework easily.


## Extensions that use it

* [respec-given](https://github.com/cades/respec-given/tree/master/packages/mocha), a mocha extension
* [respec-given-lab](https://github.com/cades/respec-given/tree/master/packages/lab), a lab extension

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
