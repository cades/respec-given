<h1 align="center">respec-given-vitest</h1>

<p align="center">
  <b>Tests made of <code>Given</code>, <code>When</code> and <code>Then</code>, that explain why they fail</b><br>
  for <a href="https://vitest.dev/">Vitest</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/respec-given-vitest"><img src="https://img.shields.io/npm/v/respec-given-vitest?style=for-the-badge&color=c2386b&labelColor=12142b" alt="npm version"></a>
  <a href="https://github.com/cades/respec-given/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/cades/respec-given/ci.yml?branch=master&style=for-the-badge&label=tests&color=2ec4b6&labelColor=12142b" alt="Test status"></a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/docs/demo.svg" alt="A spec for a checkout function is run. One Then fails, and the message shows the value of each part: $.total is 99.9, $.price is 100, $.price * 0.9 is 90" width="774">
</p>

## Install

You need Node.js 22.18+ or 24.11+, and Vitest 4.1 or later.

```sh
npm install --save-dev vitest respec-given-vitest
```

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

[TypeScript](https://github.com/cades/respec-given/blob/master/docs/typescript.md#good-to-know) lists what is checked and what is not.

### Which files the plugin changes

The plugin changes test files, and other files that import `respec-given-vitest`. It looks for calls to `Then`, `ThenError`, `ThenFail`, `Invariant` and `And`. Under another name they still work, but a failure only shows the code.

### Coming from mocha

Vitest runs the callback of an inner `describe` after the outer one has finished. So a `Given` also applies to the inner suites that are written above it, like a `beforeEach` does. With `respec-given` on mocha, it only applies to what is written below it.

## Documentation

| Page | What is in it |
| --- | --- |
| [Overview](https://github.com/cades/respec-given#readme) | What it does, and all clauses in one table |
| [Clauses](https://github.com/cades/respec-given/blob/master/docs/clauses.md) | Every clause, with examples |
| [Execution order](https://github.com/cades/respec-given/blob/master/docs/execution-order.md) | What runs when, surprises, and why there is a `$` |
| [Failure messages](https://github.com/cades/respec-given/blob/master/docs/failure-messages.md) | How to read them, and when the values are missing |
| [Changelog](https://github.com/cades/respec-given/blob/master/CHANGELOG.md) | What to change when you upgrade from 1.x |
