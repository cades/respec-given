# Changelog

## Unreleased

### Changed

- `Cleanup` clauses run in reverse order: the inner ones before the outer ones, and the last declared first. An inner `Cleanup` can now still use what an outer one closes. They used to run in the order of declaration, outer ones first.

### Added

- Declare the types of the variables on `$` once per test file: `given<Variables>()` from `respec-given`, or `respecGivenLab<Variables>(lab)`.
- `respec-given-vitest`: `Given`, `When`, `Then` and friends for [Vitest](packages/vitest) 4.1 or later.
- For adapters: `createClauses` in `respec-given-core` adds the clauses to a test framework that keeps its own `describe`.

## 2.0.0

`respec-given`, `respec-given-core` and `respec-given-lab` now live in one repository and share one version.

### Breaking

- Node.js 22.18 or 24.11 is required.
- `respec-given` requires mocha 10 or later. `respec-given-lab` requires `@hapi/lab` 25 or later instead of `lab`.
- The packages are ES modules. `require()` still works.
- A `Then`, `And` or `Invariant` that returns a promise now waits for it, and fails when it rejects or resolves to `false`. It used to pass.
- `respec-given/na-loader` is gone. Remove `--require respec-given/na-loader`: the interface explains failures by itself. CoffeeScript and LiveScript are no longer supported.
- `respec-given/mocha/tap-reporter` is gone. Mocha has its own `tap` reporter.
- The browser script moved to `respec-given/dist/browser.js`.
- For adapters: the test function that `respec-given-core` passes to `addTestCallback` returns a promise instead of calling `done`, and `addSkippedTestCallback` is required.

### Added

- Types, for the global functions as well: add `respec-given/globals` to `types` in `tsconfig.json`.
- Failures are explained in ES modules and TypeScript as well. With lab, use `--require respec-given-lab/register`.
- `Then.skip`, `it.skip` and `xit`.

### Fixed

- Works with mocha 12 and current versions of lab.
- A failing natural assertion could report `RangeError: Invalid count value` instead of the failure.
- `?.`, `??`, object spread and nested arrow functions in a clause no longer break the test file.
- Explaining failures no longer changes the line numbers of the test file.
- Failure messages show the message of an `Error` value.
- `xdescribe` in `respec-given-lab` no longer crashes.
- The browser script is included in the package.
