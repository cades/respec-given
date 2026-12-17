# Clauses

[Given](#given) · [Let](#let) · [When](#when) · [Then](#then) · [And](#and) · [Invariant](#invariant) · [Cleanup](#cleanup) · [Async](#async) · [Errors](#errors) · [Skipping](#skipping)

Every function gets `$`, which holds the variables of the test. See [execution order](execution-order.md) for when each one runs.

With mocha, the clauses are global. With Vitest and lab, import the ones you use:

```js
import { Given, When, Then, And, Invariant, Cleanup, Failure } from 'respec-given-vitest'
```

```js
const { describe, Given, When, Then, And, Invariant, Cleanup, Failure } = require('respec-given-lab')(lab)
```

The examples use `context`, which is another name for `describe`. Vitest only has `describe`.

## Given

Sets the scene.

```js
Given('stack', () => ['a', 'b'])
Then($ => $.stack.length === 2)
```

This one is lazy: the function runs when something reads `$.stack`, and only once per test.

Several at once:

```js
Given({
  first: () => ['a'],
  second: $ => [...$.first, 'b'],
})
Then($ => $.second.length === 2)
```

Without a name, it runs right away. Use it for setup that has no result:

```js
Given('stack', () => ['a'])
Given($ => { $.stack.push('b') })
Then($ => $.stack.length === 2)
```

`GivenI` also runs right away, and keeps the result. Use it to remember something before `When` changes it:

```js
Given('stack', () => ['a', 'b'])
GivenI('depth', $ => $.stack.length)
When($ => $.stack.pop())
Then($ => $.stack.length === $.depth - 1)
```

## Let

`Let` is another name for `Given`, and `LetI` for `GivenI`. Use them for a value that is not really part of the story, such as a helper object. Jim Weirich explains [when to use which](https://github.com/jimweirich/rspec-given/wiki/Using-let-and-given-together).

## When

The action you are testing. With a name, it keeps the result:

```js
Given('stack', () => ['a', 'b'])
When('popped', $ => $.stack.pop())
Then($ => $.popped === 'b')
Then($ => $.stack.length === 1)
```

If the action throws, the variable holds the error and the test goes on. See [errors](#errors).

Without a name, an error fails the test. Like `Given`, `When` also takes an object with several names.

## Then

One `Then` is one test, like `it`. It should only look, and not change anything.

```js
Given('total', () => 90)
Then($ => $.total === 90)
Then('the total has a discount', $ => $.total < 100)
```

Without a title, the code is the title: `Then { $.total === 90 }`.

It fails when the function returns `false`, throws, or returns a promise that rejects or gives `false`. Anything else passes, **also `0`, `''` and `undefined`**. Write `$.list.length > 0`, not `$.list.length`.

An assertion library works as well:

```js
Given('cart', () => ({ items: ['tea'] }))
Then($ => assert.deepEqual($.cart, { items: ['tea'] }))
```

## And

Another check, written below the `Then` in the same block. It saves running the setup again.

```js
Given('stack', () => ['a'])
When('popped', $ => $.stack.pop())
Then($ => $.popped === 'a')
And($ => $.stack.length === 0)
```

If a block has two `Then`s, every `And` runs for both.

## Invariant

A check that has to hold for every `Then` below it, also in inner blocks.

```js
Given('stack', () => ['a'])
Invariant($ => $.stack.length >= 0)

context('after a pop', () => {
  When($ => $.stack.pop())
  Then($ => $.stack.length === 0)
})
```

## Cleanup

Runs at the end of every test, also when the test failed. Inner ones run before outer ones, and the last one written runs first, so an inner one can still use what an outer one closes. (Up to 2.0.0, outer ones ran first.)

```js
Given('log', () => [])
Cleanup($ => { $.log.push('close the connection') })

context('with a row', () => {
  Cleanup($ => { $.log.push('delete the row') })   // runs first
  Then($ => $.log.length === 0)
})
```

An error in a `Cleanup` is ignored, and the other ones still run.

## Async

`When`, `GivenI`, `LetI`, `Cleanup` and a `Given` without a name wait until the work is done:

```js
When('promise', () => Promise.resolve(1))
When('callback', ($, done) => setTimeout(() => done(null, 2)))
When('generator', function* () { return yield Promise.resolve(3) })

Then($ => $.promise === 1)
Then($ => $.callback === 2)
Then($ => $.generator === 3)
```

| The function | It is done when |
| --- | --- |
| returns a promise, or is `async` | the promise settles |
| takes a second argument, `($, done) =>` | you call `done(error, result)` |
| is a generator, `function*` | it returns. It can `yield` promises |
| returns an observable | it completes |

**A `Given` with a name does not wait**, because it runs while something is reading it. The variable holds the promise. Use `GivenI` to get the value:

```js
Given('lazy', () => Promise.resolve('Ada'))
GivenI('ready', () => Promise.resolve('Ada'))

Then($ => $.lazy instanceof Promise)
Then($ => $.ready === 'Ada')
```

## Errors

Give the `When` a name, and look at the error with `Failure`:

```js
When('result', () => { throw new TypeError('not a coupon') })

Then($ => Failure(TypeError).matches($.result))
Then($ => Failure(/coupon/).matches($.result))
Then($ => Failure(TypeError, /coupon/).matches($.result))
Then($ => $.result.message === 'not a coupon')
```

A promise that rejects and `done(error)` work the same way.

Two more clauses turn a test around. They are meant for testing test helpers:

| Clause | Passes when |
| --- | --- |
| `ThenError(fn)` | the test fails for any reason |
| `ThenFail(fn)` | the test fails because a clause returned `false` |

## Skipping

`Then.skip` skips one `Then`. With mocha and lab, there are also `describe.skip`, `context.skip`, `it.skip`, `xdescribe`, `xcontext` and `xit`. With Vitest, use `describe.skip` and `it.skip` from Vitest.

`it` still works next to the clauses, but it does not get a `$`, and does not run any `Given` or `When`.
