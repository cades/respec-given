# TypeScript

## Types of the clauses

With Vitest and lab, you import the clauses, so there is nothing to set up.

With mocha, they are global. Add their types to `tsconfig.json`, next to those of mocha (`npm install --save-dev @types/mocha`):

```json
{
  "compilerOptions": {
    "types": ["mocha", "respec-given/globals"]
  }
}
```

## Types of the variables

The variables on `$` are `any`. Declare their types once, at the top of the test file, to have them checked:

```ts
import { describe } from 'vitest'
import { given } from 'respec-given-vitest'

interface Checkout {
  price: number
  coupon: { off: number } | null
  total: number
}

const { Given, When, Then } = given<Checkout>()

describe('checkout', () => {
  Given('price', () => 100)
  Given('coupon', () => null)
  When('total', $ => checkout($.price, $.coupon))

  Then($ => $.total === $.price)
})
```

With mocha, import `given` from `respec-given`. With lab, it is `respecGivenLab<Checkout>(lab)`.

TypeScript now reports a misspelled variable, in `$.price` as well as in `Given('price', ...)`, and a value of the wrong type.

This needs 2.1.0 or later.

To type a single clause, annotate `$`: `Then(($: Checkout) => $.total === 90)`.

## Running TypeScript files

Vitest runs them by itself.

With mocha, Node.js runs most of them:

```sh
npx mocha --ui respec-given 'test/**/*.ts'
```

If yours need more, for example because they use `enum`, add a tool like [tsx](https://tsx.is): `--require tsx`.

## Good to know

- TypeScript cannot see whether a `Given` is missing. `$.price` is `undefined` then, whatever its type says.
- `Given` and `Let` do not wait for a promise, so declare the variable as one: `user: Promise<User>`. `GivenI`, `LetI` and `When` do wait: `user: User`.
- `When` keeps what the function throws. Declare a result that may fail as `string | Error`.
- Keep the names `Then`, `And` and `Invariant`. Under another name, the [failure messages](failure-messages.md) have no values.
