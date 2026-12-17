# Failure messages

A `Then`, `And` or `Invariant` can be a plain expression, without an assertion library. When it is `false`, the message shows the value of every part of it:

```
Then expression failed at test/cart.spec.js:4:13

Then { $.cart.items[0].price * 2 === 7 }
         |    |    |   |     |   |
         |    |    |   3     6   false
         |    |    { name: 'tea', price: 3 }
         |    [ { name: 'tea', price: 3 } ]
         { items: [ { name: 'tea', price: 3 } ] }

         expected: 6
to strictly equal: 7
```

Each value hangs below the part it belongs to. An operator has the result of the whole comparison or calculation: here `*` gives `6`, and `===` gives `false`.

## When an `Invariant` fails

The title of the test is still that of the `Then`. The message says which clause failed:

```
Expect truthy value but got false: Then { $.total < 100 }

Invariant expression failed at test/cart.spec.js:3:18

Invariant { $.total >= 0 }
              |     |
              -5    false

                 expected: -5
to be greater or equal to: 0
```

## When the values are missing

The message then only says which clause failed. This happens when the clause

- does more than return one expression, for example two statements
- is an `async` function or a generator
- is in a helper file that the test file imports. With Vitest and lab, a helper that imports `respec-given-vitest` or `respec-given-lab` itself does show them
- runs in the browser
- has another name, for example `const { Then: Expect } = given()`
- runs in Vitest without the [plugin](../packages/vitest#readme), or in lab without `--require respec-given-lab/register`

Wait for promises in `When`, so that the `Then` can stay a plain expression.

## How it works

When a test file is loaded, respec-given reads its `Then`, `And` and `Invariant` clauses, and adds code that can look up the value of every part. Line numbers do not change.

It has to change the code, because a function cannot show its variables to others:

```js
const x = 1
Then(() => x === 0)
```

`Then` gets a function that returns `false`. It can read the source of that function, and see that there is an `x`. But it has no way to find out what `x` is.

After a failure, the parts are evaluated once more to show their values. So a clause should only look, and not change anything: `Then($ => $.stack.pop() === 'a')` would show the wrong value.
