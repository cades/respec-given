<div align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/doc/logo.png" width="200" height="200" alt="respec-given test framework extension"/>

  <p>
    <a href="https://npmjs.com/package/respec-given">
      <img src="https://img.shields.io/npm/v/respec-given.svg" alt="npm version" />
    </a>
    <a href="https://github.com/cades/respec-given/actions/workflows/ci.yml">
      <img src="https://github.com/cades/respec-given/actions/workflows/ci.yml/badge.svg" alt="Build Status" />
    </a>
    <a href="https://npmjs.com/package/respec-given">
      <img src="https://img.shields.io/npm/dm/respec-given.svg">
    </a>
    <a href="https://app.fossa.io/projects/git%2Bgithub.com%2Fcades%2Frespec-given?ref=badge_shield" alt="FOSSA Status">
      <img src="https://app.fossa.io/api/projects/git%2Bgithub.com%2Fcades%2Frespec-given.svg?type=shield"/>
    </a>
  </p>
</div>

# respec-given

[rspec-given](https://github.com/jimweirich/rspec-given) in JavaScript, on top of [mocha](https://mochajs.org/).


* encourages cleaner, readable, and maintainable tests using `Given`/`When`/`Then` API
* test async code without boilerplate code. support callback/Promise/generator/Observable/async function
* descriptive assertion message


## Demo

![usage demo](https://raw.githubusercontent.com/cades/respec-given/master/doc/demo.gif)


## Installation

install `respec-given` locally

    npm install --save-dev mocha respec-given

It needs Node.js 22.18 or 24.11, and mocha 10 or later.

## Usage

### Node.js

with `mocha` command:

    mocha --ui respec-given

Test files can be CommonJS, ES modules or TypeScript.


### TypeScript

Node.js runs most TypeScript files by itself:

    mocha --ui respec-given 'test/**/*.ts'

If yours need more, for example because they use `enum`, add a tool like [tsx](https://tsx.is): `--require tsx`.

Add the types of the global functions to `tsconfig.json`, next to those of mocha (`npm install --save-dev @types/mocha`):

```json
{
  "compilerOptions": {
    "types": ["mocha", "respec-given/globals"]
  }
}
```

The variables of `$` are `any`. Declare their types once, at the top of the test file, to have them checked:

```ts
import { given } from 'respec-given'

interface StackSpec {
  stack: Stack<string>
  pop_result: string | undefined
}

const { Given, When, Then } = given<StackSpec>()

describe('Stack', () => {
  Given('stack', () => stack_with(['second_item', 'top_item']))
  When('pop_result', $ => $.stack.pop())
  Then($ => $.pop_result === 'top_item')
})
```

TypeScript now reports a misspelled variable, in `$.stack` as well as in `Given('stack', ...)`, and a value of the wrong type.

- TypeScript cannot see whether a `Given` is missing. `$.stack` is `undefined` then, whatever its type says.
- `Given` and `Let` do not wait for a promise, so the variable has to be declared as one: `user: Promise<User>`. `GivenI`, `LetI` and `When` do wait: `user: User`.
- `When` stores what the function throws. Declare a result that may fail as `string | Error`.
- Keep the names `Then`, `And` and `Invariant`. Under another name, their failure messages are [simple](#simple-failure-message).

To type a single clause, annotate `$`: `Then(($: StackSpec) => $.pop_result === 'top_item')`.


### Browser

add script tag after load mocha:

    <script src="node_modules/respec-given/dist/browser.js"></script>
    <script>mocha.setup('respec-given')</script>

Test code is not transformed in the browser, so failure messages are [simple](#natural-assertion) there.

## Example

Here is a spec written in respec-given.

```js
const Stack = require('../stack');

describe('Stack', () => {

  const stack_with = (initial_contents) => {
    const stack = Object.create(Stack);
    initial_contents.forEach(item => stack.push(item))
    return stack;
  };

  Given('stack', $ => stack_with($.initial_contents))
  Invariant($ => $.stack.empty() === ($.stack.depth() === 0))

  context("with no items", () => {
    Given('initial_contents', () => [])
    Then($ => $.stack.depth() === 0)

    context("when pushing", () => {
      When($ => $.stack.push('an_item'))

      Then($ => $.stack.depth() === 1)
      Then($ => $.stack.top() === 'an_item')
    })
  })

  context("with one item", () => {
    Given('initial_contents', () => ['an_item'])

    context("when popping", () => {
      When('pop_result', $ => $.stack.pop())

      Then($ => $.pop_result === 'an_item')
      Then($ => $.stack.depth() === 0)
    })
  })

  context("with several items", () => {
    Given('initial_contents', () => ['second_item', 'top_item'])
    GivenI('original_depth', $ => $.stack.depth())

    context("when pushing", () => {
      When($ => $.stack.push('new_item'))

      Then($ => $.stack.top() === 'new_item')
      Then($ => $.stack.depth() === $.original_depth + 1)
    })

    context("when popping", () => {
      When('pop_result', $ => $.stack.pop())

      Then($ => $.pop_result === 'top_item')
      Then($ => $.stack.top() === 'second_item')
      Then($ => $.stack.depth() === $.original_depth - 1)
    })
  })
```

Before we take a closer look at each statement used in respec-given, I hope you can read rspec-given's [documentation](https://github.com/jimweirich/rspec-given#given) first. It explained **the idea behind its design** excellently.

Instead of repeat Jim's words, I'll simply introduce API here.


### Given

`Given` is used to setup precondition. There are 2 types of Given: lazy Given and immediate Given.

#### Lazy Given

```js
    // Given("varname", fn)
    Given('stack', () => stack_with([]))
```

`$.stack` become accessible in other clauses.

The function will be evaluated until first access to `$.stack`. Once the function is evaluated, the result is cached.

If you have multiple `Given`s, like

```js
    Given('stack1', () => stack_with([1, 2]))
    Given('stack2', () => stack_with([3, 4]))
```

you can use object notation as a shorthand:

```js
    // Given({hash})
    Given({
      stack1: () => stack_with([1, 2]),
      stack2: () => stack_with([3, 4])
    })
```

#### Immediate Given

There are several form of immediate Given. The first category is `Given(fn)`. Since it doesn't specify a variable name, it is for side-effects. The Second category is `GivenI(varname, fn)`. It will evaluate `fn` immediately and assign the returned result to `this.varname`. If error occurs in `fn`, `GivenI` expression will fail.

```js
    // Given(fn)
    Given($ => stack_with([]))
```

  Using this form, the function will be evaluated **immediately**.

```js
    Given(() => new Promise(...))
```

  If the function returns a Promise, next statement will be executed until the promise is resolved.

```js
    Given(() => new Observable(...))
```

  If the function returns an Observable, next statement will be executed until the observable is complete.

```js
    // Given(fn(done))
    Given(($, done) => {
      asyncOp(done)
    })
```

  Using this form, you can perform an asynchronous operation. When finished, you should call `done()` is success, or `done(err)` if the operation failed.

```js
    // Given(generatorFn)
    Given(function*() { yield yieldable })
```

  generator function is also supported. It will be executed until it returns or throws.

```js
    // GivenI("varname", fn)
    GivenI('stack', () => stack_with([]))
```

  Using this form, the function will be evaluated **immediately** and the return value is assigned to `$.stack`.

Note unlike lazy-Given, if `fn` returns a Promise or an Observable, it will be resolved/completed automatically.

Also, `fn` can have a callback with signature `(err, res)`, so you can perform asynchronous operation.

`fn` can also be a generator function. the returned value will be assigned to `$.varname`.


#### Let statement

rspec has [`let`](http://www.relishapp.com/rspec/rspec-core/v/3-4/docs/helper-methods/let-and-let) helper, which is a lazy variable declaration. In rspec, `Given` is simply alias to `let`. (Jim mentioned a [reason](https://github.com/jimweirich/rspec-given/wiki/Using-let-and-given-together) why we need `let` if we have `Given` already.)

Since ES6 introduce `let` keyword, to avoid name collision, respec-given choose capitalized `Let`.

- `Let` is an alias to `Given`, which maps to rspec-given's `let/Given`
- `LetI` is an alias to `GivenI`, which maps to rspec-given's `let!/Given!`


### When

`When` is used to perform action and capture result (or Error). All asynchronous operation should be performed here.

```js
    // When(fn)
    When($ => $.stack.pop())
```

  this function will be executed immediately.

```js
    When(() => new Promise(...))
```

  If the function returns a Promise, next statement will be executed until the promise is resolved.

```js
    When(() => new Observable(...))
```

  If the function returns an Observable, next statement will be executed until the observable is complete.

```js
    // When(fn($, done))
    When(($, done) => {
      asyncOp(function(err, res) {
        done(err, res)
      })
    })
```

  Using this form, you can perform an asynchronous operation. When finished, you should call `done()` is success, or `done(err)` if the operation failed.

```js
    // When(generatorFn)
    When(function*() { yield yieldable })
```

  generator function is also supported. It will be executed until it returns or throws.

```js
    // When("result", fn)
    When('pop_result', $ => $.stack.pop())
    Then($ => $.pop_result === 'top_item')
```

  Using this form, the function will be executed immediately and the return value is assigned to `$.pop_result`.

```js
    When('result1', () => Promise.resolve(1))
    When('result2', () => Promise.reject(2))
    Then($ => $.result1 === 1)
    Then($ => $.result2 === 2)
```

  If the function return a Promise, the promise will be resolved to a value (or an error) first, then assign the resolved value to `$.result`.
  
```js
    When('result', () => throw new Error('oops!'))
    Then($ => $.result.message === 'oops')
```

  If the function throws an error synchronously, the error will be caught and assigned to `$.result`.

```js
    // When("result", fn($, done))
    When('result', ($, done) => {
      asyncOp(function(err, res) {
        done(err, res)
      })
    })
```

  Using this form, you can perform asynchronous operation here.
  If operation succeed, you should call `done(null, res)`, and `res` will be assigned to `$.result`.
  If operation failed, you should call `done(err)`, and `err` will be assigned to `$.result`.
  
  If the function throws an error **synchronously**, the error will be caught and assigned to `$.result`.

```js
    // When("result", generatorFn)
    When('result', function*() { return yield yieldable })
```

  generator function is also supported. It will be executed until it returns or throws. The value it returns or throws will be assigned to `$.result`.

If you have multiple `When`s, like

```js
    When('result1', () => stack1.pop())
    When('result2', () => stack2.pop())
```

you can use object notation as a shorthand:

```js
    // When({hash})
    When({
      result1: () => stack1.pop()),
      result2: () => stack2.pop())
    })
```

### Then

A *Then* clause forms a mocha test case of a test suite, it is like `it` in classical BDD style mocha test. Note that:

1. *Then* should only contain an assertion expression
2. *Then* should not have any side effects.
3. All asynchronous operation should be done in *When* clause. If *Then* returns a Promise anyway, the test waits for it.

Let me quote [Jim's words](https://github.com/jimweirich/rspec-given#then) here:

> Let me repeat that: **Then clauses should not have any side effects!** Then clauses with side effects are erroneous. Then clauses need to be idempotent, so that running them once, twice, a hundred times, or never does not change the state of the program. (The same is true of And and Invariant clauses).

OK, let's see some example!

```js
    // Then(fn)
    Then($ => expect($.result).to.be(1))
```

This form uses a 3rd-party assertion/matcher library, for example, chai.js.

```js
    Then($ => $.result === 1)
```

This form returns a boolean expression, this is called [*natural assertion*](#natural-assertion). if the function returns a **boolean false**, this test is considered fail.


### And

please refer to [rspec-given's documentation](https://github.com/jimweirich/rspec-given#and)


### Invariant

please refer to [rspec-given's documentation](https://github.com/jimweirich/rspec-given#invariant)


## Execution Ordering

please refer to [rspec-given's documentation](https://github.com/jimweirich/rspec-given#execution-ordering)


## <a name="natural-assertion"></a>Natural Assertions

respec-given supports "natural assertions" in *Then*, *And*, and *Invariant* blocks. Natural assertions are just boolean expressions, without additional assertion library.

### Failure Messages with Natural Assertions

There are 2 kind of failure message, depends on whether test code is transformed.

If the test code is not transformed, simple failure message applies. Otherwise, comprehensive failure message applies. The former simply points out which expression failed, the later show each subexpression's value, which is easier for developers to debug.

#### Simple Failure Message

example:

```
     Error: Then { $.stack.depth() === 0 }

       Invariant expression failed.
       Failing expression: Invariant { $.stack.empty() === ($.stack.depth() === 0) }

```

#### Comprehensive Failure Message

example:

```
  ExpectationNotMetError: Expect truthy value but got false: Then { $.stack.depth() === 0 }

       Invariant expression failed at test/stack_spec.js:23:18

       Invariant { $.stack.empty() === ($.stack.depth() === 0) }
                     |     |    |  |      |     |    |  |
                     |     |    |  |      |     |    0  true
                     |     |    |  |      |     [Function: depth]
                     |     |    |  false  Stack { items: [] }
                     |     |    false
                     |     [Function: empty]
                     Stack { items: [] }

                expected: false
       to strictly equal: true
```

### Checking for Errors with Natural Assertions

If you wish to see if the result of a When clause is an Error, you can use the following:

    When('result', () => badAction())
    Then($ => Failure(CustomError, /message/).matches($.result))
    Then($ => Failure(CustomError).matches($.result))
    Then($ => Failure(/message/).matches($.result))


### <a name="transform-test-code"></a>Transform test code

When mocha loads a test file, `respec-given` analyses its `Then`, `And` and `Invariant` expressions, and adds code that carries context information. When an assertion fails (returns false), this information is used to evaluate the subexpressions and generate a diagnosis message for you. You don't have to set anything up.

This happens in the test files themselves, not in the helpers they import.

#### Why tooling?

Because in JavaScript, lexical binding can not be "captured" during execution time. Lexical binding is resolved at lex time, it's the world view of specific block of code. You have no way to share this view to others (in JavaScript). For example:

```js
    const x = 1
    Then(() => x === 0)
```

`Then` received a function, which returns `false`. Even `Then` can know `x`'s existence by analysis `fn.toString()`, `Then` have no way to access `x`. No.

This is a meta-programming problem, which can not be solved in JavaScript itself. That's why we need to transform the code (preprocess, transpile, instrument, whatever you like to call it).

## Acknowledgments

* [How to Stop Hating your Test Suite](https://youtu.be/VD51AkG8EZw?t=8m42s) for blowing my mind;
* [rspec-given](https://github.com/jimweirich/rspec-given) for inspiration;
* [mocha-gwt](https://github.com/TheLudd/mocha-gwt), [mocha-given](https://github.com/rendro/mocha-given), [jasmine-given](https://github.com/searls/jasmine-given), [given.js](https://github.com/freshtonic/given.js), [bdd-lazy-var](https://github.com/stalniy/bdd-lazy-var) for JS implementation reference.
