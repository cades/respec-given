<h1 align="center">
  <img src="docs/hero.svg" alt="respec-given" width="100%">
</h1>

<p align="center">
  <b>Tests made of <code>Given</code>, <code>When</code> and <code>Then</code>, that explain why they fail</b><br>
  for <a href="https://mochajs.org/">mocha</a>, <a href="https://vitest.dev/">Vitest</a> and <a href="https://hapi.dev/module/lab/">lab</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/respec-given"><img src="https://img.shields.io/npm/v/respec-given?style=for-the-badge&color=c2386b&labelColor=12142b" alt="npm version"></a>
  <a href="https://github.com/cades/respec-given/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/cades/respec-given/ci.yml?branch=master&style=for-the-badge&label=tests&color=2ec4b6&labelColor=12142b" alt="Test status"></a>
  <img src="https://img.shields.io/badge/TypeScript-ready-ff7a45?style=for-the-badge&labelColor=12142b" alt="TypeScript ready">
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/respec-given?style=for-the-badge&color=7a2e7e&labelColor=12142b" alt="License"></a>
</p>

<p align="center">
  <img src="docs/demo.svg" alt="A spec for a checkout function is run. One Then fails, and the message shows the value of each part: $.total is 99.9, $.price is 100, $.price * 0.9 is 90" width="774">
</p>

## What you get

| Feature | What it means |
| --- | --- |
| **Failures that explain themselves** | Write a plain expression. When it is false, you see the value of every part |
| **One change per case** | Replace one `Given` in an inner `context`, and everything that uses it follows |
| **Nothing to reset** | Every `Then` is a test of its own, with a new `$` |
| **Async without ceremony** | `When` waits for promises, callbacks, generators and observables |

## Install

You need Node.js 22.18+ or 24.11+.

| With | Install | Then |
| --- | --- | --- |
| mocha 10+ | `npm install --save-dev mocha respec-given` | Run `npx mocha --ui respec-given`. [More](packages/mocha#readme) |
| Vitest 4.1+ | `npm install --save-dev vitest respec-given-vitest` | [Add the plugin](packages/vitest#readme) |
| lab 25+ | `npm install --save-dev @hapi/lab respec-given-lab` | [Import the clauses](packages/lab#readme) |

Test files can be CommonJS, ES modules or [TypeScript](docs/typescript.md).

## What runs when

A named `Given` does not run where you write it. It runs when something reads it, so an inner `context` can still replace it.

<p align="center">
  <img src="docs/order.svg" alt="For the last Then: the When starts first, the Given of price runs when $.price is read, the inner Given of coupon runs when $.coupon is read, and then the Then checks the result. The outer Given of coupon never runs" width="880">
</p>

[Execution order](docs/execution-order.md) has the full list, and the surprises.

## Clauses

| Clause | What it is for | When it runs |
| --- | --- | --- |
| `Given('name', fn)` | A variable, `$.name` | When it is first read |
| `Given(fn)` | Setup without a result | Right away |
| `GivenI('name', fn)` | A variable that has to be ready before `When` | Right away |
| `When('name', fn)` | The action. Keeps what it returns or throws in `$.name` | After every `Given` |
| `Then(fn)` | One test. Fails on `false` or an error | After every `When` |
| `And(fn)` | Another check for the `Then` next to it | After the `Then` |
| `Invariant(fn)` | A check for every `Then`, also in inner blocks | Before the `Then` |
| `Cleanup(fn)` | Tidying up | Last, even after a failure |

[Clauses](docs/clauses.md) has examples, the async forms, and how to test for errors.

## Good to know

- Only `false` fails a `Then`. `0`, `''` and `undefined` pass.
- Write `Given`, `When` and `Invariant` above the `Then` they are for.
- The values show up for a plain expression. [Some clauses](docs/failure-messages.md#when-the-values-are-missing) only tell you that they failed.

## More

| Page | What is in it |
| --- | --- |
| [Clauses](docs/clauses.md) | Every clause, with examples |
| [Execution order](docs/execution-order.md) | What runs when, surprises, and why there is a `$` |
| [Failure messages](docs/failure-messages.md) | How to read them, and when the values are missing |
| [TypeScript](docs/typescript.md) | Checking the variables on `$` |
| [Changelog](CHANGELOG.md) | What to change when you upgrade from 1.x |

## Development

```sh
npm install
npm test            # build, check types, run the tests of every package
npm run test:e2e    # install the packed packages in fresh projects and run them there
```

| Folder | Package | For |
| --- | --- | --- |
| [packages/mocha](packages/mocha) | `respec-given` | mocha |
| [packages/vitest](packages/vitest) | `respec-given-vitest` | Vitest |
| [packages/lab](packages/lab) | `respec-given-lab` | lab |
| [packages/core](packages/core) | `respec-given-core` | connecting another test framework |
| [specs](specs) | | the behavior that every package shares, tested in each of them |

How to release: [docs/releasing.md](docs/releasing.md).

## Thanks

[rspec-given](https://github.com/rspec-given/rspec-given) by Jim Weirich inspired the clauses and the failure messages. [How to Stop Hating your Test Suite](https://youtu.be/VD51AkG8EZw?t=8m42s) by Justin Searls blew my mind. [mocha-gwt](https://github.com/TheLudd/mocha-gwt), [mocha-given](https://github.com/rendro/mocha-given), [jasmine-given](https://github.com/searls/jasmine-given), [given.js](https://github.com/freshtonic/given.js) and [bdd-lazy-var](https://github.com/stalniy/bdd-lazy-var) showed how to do it in JavaScript.

[MIT](LICENSE)
