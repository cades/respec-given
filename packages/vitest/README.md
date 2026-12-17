# respec-given-vitest

[![Build Status](https://github.com/cades/respec-given/actions/workflows/ci.yml/badge.svg)](https://github.com/cades/respec-given/actions/workflows/ci.yml)

Write [Vitest](https://vitest.dev/) tests with `Given`, `When` and `Then`.

## Installation

    npm install --save-dev vitest respec-given-vitest

Vitest 4.1 or later is required.

Add the plugin to `vitest.config.ts`, so that a failing `Then` shows the value of everything in it:

```ts
import respecGiven from 'respec-given-vitest/plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [respecGiven()],
})
```

## Usage

Import the clauses, and keep using `describe` from Vitest:

```js
import { describe } from 'vitest'
import { Given, When, Then } from 'respec-given-vitest'

describe('Stack', () => {
  Given('stack', () => ['a', 'b'])

  describe('when popping', () => {
    When('popped', $ => $.stack.pop())

    Then($ => $.popped === 'b')
    Then($ => $.stack.length === 2)
  })
})
```

The last `Then` is wrong, and says why:

```
Then expression failed at test/stack.test.js:11:15

Then { $.stack.length === 2 }
         |     |      |
         |     1      false
         [ 'a' ]

         expected: 1
to strictly equal: 2
```

Every `Then` is a Vitest test with a `$` of its own. `beforeEach`, `describe.each`, `describe.only`, `expect` and the rest of Vitest work as usual.

See [respec-given](https://github.com/cades/respec-given/tree/master/packages/mocha#given) for what each clause does.

### TypeScript

Declare the types of the variables once, and TypeScript checks them in every clause:

```ts
import { describe } from 'vitest'
import { given } from 'respec-given-vitest'

interface StackSpec {
  stack: string[]
  popped: string | undefined
}

const { Given, When, Then } = given<StackSpec>()
```

See [respec-given](https://github.com/cades/respec-given/tree/master/packages/mocha#typescript) for what is checked and what is not.

### Which files the plugin changes

The plugin changes test files, and other files that import `respec-given-vitest`. It looks for calls to `Then`, `ThenError`, `ThenFail`, `Invariant` and `And`. Under another name they still work, but a failure only shows the code.

### Coming from mocha

Vitest runs the callback of an inner `describe` after the outer one has finished. So a `Given` also applies to the inner suites that are written above it, like a `beforeEach` does. With `respec-given` on mocha, it only applies to what is written below it.
