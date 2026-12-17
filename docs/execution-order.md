# Execution order

Every `Then` is a test of its own. It starts with a new, empty `$`, and runs these steps:

| Step | What runs | In which order |
| --- | --- | --- |
| 1 | `Given`, `GivenI`, `Let`, `LetI` | Outer blocks first, then as written |
| 2 | `When` | Outer blocks first, then as written |
| 3 | `Invariant` | Outer blocks first, then as written |
| 4 | The `Then` | |
| 5 | `And`, from the same block as the `Then` | As written |
| 6 | `Cleanup` | Inner blocks first, and the last one written first. Runs even when a step before it failed |

In step 1, a `Given` or `Let` **with a name** is only noted down. It runs when something reads its variable for the first time, and keeps the result for the rest of the test. If nothing reads it, it never runs.

So an outer `When` can use what an inner `Given` provides:

<img src="order.svg" alt="For the last Then: the When starts first, the Given of price runs when $.price is read, the inner Given of coupon runs when $.coupon is read, and then the Then checks the result. The outer Given of coupon never runs" width="880">

## Surprises

### `GivenI` does not see what an inner block replaces

`GivenI` runs right away, so it reads the outer value:

```js
describe('box', () => {
  Given('size', () => 1)
  GivenI('early', $ => $.size * 10)
  Given('late', $ => $.size * 10)

  describe('with another size', () => {
    Given('size', () => 3)

    Then($ => $.late === 30)
    Then($ => $.early === 10)
  })
})
```

Use `Given` unless the value has to exist before the `When`.

### `GivenI` needs its variables above it

```js
describe('box', () => {
  GivenI('early', $ => $.size)
  Given('size', () => 1)

  Then($ => $.early === undefined)
})
```

With two named `Given`s, the order does not matter.

### A `Then` does not see what is written below it

`Given`, `When` and `Invariant` only count for the `Then`s below them, and for inner blocks below them. `And` and `Cleanup` go after the `Then`.

```js
describe('box', () => {
  Given('size', () => 1)
  Then($ => $.size === 1)

  Given('size', () => 2)
  Then($ => $.size === 2)
})
```

With Vitest, an inner `describe` also sees what is written below it in the outer one, because Vitest runs its callback later.

### Every `And` runs for every `Then` in its block

Two `Then`s and two `And`s in one block make two tests, and each one runs both `And`s. Use a `describe` for each `Then` to keep them apart.

## Why there is a `$`

Why not a plain `const`?

```js
describe('checkout', () => {
  const price = 100
  const coupon = null
  const total = checkout(price, coupon)

  describe('with a 10% coupon', () => {
    const coupon = { off: 0.1 }   // `total` is still the one without a coupon
  })
})
```

- A block cannot replace what an outer block already used. With `$`, only the result of the last `Given` counts.
- A `const` in a `describe` is shared by all its tests, so one test can break the next. Every test has a `$` of its own.

What it costs: the names are strings, so a misspelled one is `undefined`, and a variable can be declared far above the place that uses it. [TypeScript](typescript.md) catches the first.

You can also write `function () { return this.price }`. `this` and `$` are the same object.
