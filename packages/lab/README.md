<h1 align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/docs/hero.svg" alt="respec-given" width="100%">
</h1>

<p align="center">
  <b>Tests made of <code>Given</code>, <code>When</code> and <code>Then</code>, that explain why they fail</b><br>
  for <a href="https://hapi.dev/module/lab/">lab</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/respec-given-lab"><img src="https://img.shields.io/npm/v/respec-given-lab?style=for-the-badge&color=c2386b&labelColor=12142b" alt="npm version"></a>
  <a href="https://github.com/cades/respec-given/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/cades/respec-given/ci.yml?branch=master&style=for-the-badge&label=tests&color=2ec4b6&labelColor=12142b" alt="Test status"></a>
</p>

## Install

You need Node.js 22.18+ or 24.11+, and `@hapi/lab` 25 or later.

```sh
npm install --save-dev @hapi/lab respec-given-lab
npx lab --require respec-given-lab/register
```

`--require respec-given-lab/register` lets a failed `Then` show the value of every part. Without it, you only see which one failed.

## Example

```js
const Lab = require('@hapi/lab')
const lab = exports.lab = Lab.script()
const { describe, context, Given, When, Then } = require('respec-given-lab')(lab)

const checkout = (price, coupon) => coupon ? price - coupon.off : price

describe('checkout', () => {
  Given('price', () => 100)
  Given('coupon', () => null)
  When('total', $ => checkout($.price, $.coupon))

  Then($ => $.total === $.price)

  context('with a 10% coupon', () => {
    Given('coupon', () => ({ off: 0.1 }))

    Then($ => $.total === $.price * 0.9)
  })
})
```

Take the [other clauses](https://github.com/cades/respec-given/blob/master/docs/clauses.md), such as `And` and `Cleanup`, from `respec-given-lab` in the same way.

The last test fails, and shows why:

```
Then { $.total === $.price * 0.9 }
         |     |     |     |
         99.9  false 100   90
```

### ES modules

```js
import Lab from '@hapi/lab'
import respecGivenLab from 'respec-given-lab'

export const lab = Lab.script()
const { describe, context, Given, When, Then } = respecGivenLab(lab)
```

### TypeScript

Declare the types of the variables once, and TypeScript checks them in every clause:

```ts
interface Checkout {
  price: number
  coupon: { off: number } | null
  total: number
}

const { describe, context, Given, When, Then } = respecGivenLab<Checkout>(lab)
```

[TypeScript](https://github.com/cades/respec-given/blob/master/docs/typescript.md#good-to-know) lists what is checked and what is not.

## Documentation

| Page | What is in it |
| --- | --- |
| [Overview](https://github.com/cades/respec-given#readme) | What it does, and all clauses in one table |
| [Clauses](https://github.com/cades/respec-given/blob/master/docs/clauses.md) | Every clause, with examples |
| [Execution order](https://github.com/cades/respec-given/blob/master/docs/execution-order.md) | What runs when, surprises, and why there is a `$` |
| [Failure messages](https://github.com/cades/respec-given/blob/master/docs/failure-messages.md) | How to read them, and when the values are missing |
| [Changelog](https://github.com/cades/respec-given/blob/master/CHANGELOG.md) | What to change when you upgrade from 1.x |
