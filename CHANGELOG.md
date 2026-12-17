# Changelog

## 2.0.0

`respec-given`, `respec-given-core` and `respec-given-lab` now live in one repository and share one version.

### Breaking

- Node.js 22.18 or 24.11 is required.
- `respec-given` requires mocha 10 or later. `respec-given-lab` requires `@hapi/lab` 25 or later instead of `lab`.
- The packages are ES modules. `require()` still works.
- A `Then`, `And` or `Invariant` that returns a promise now waits for it, and fails when it rejects or resolves to `false`. It used to pass.
- The CoffeeScript loader and `respec-given/mocha/tap-reporter` are gone. Mocha has its own `tap` reporter.
- `livescript` is no longer installed for you. Install it yourself if you use `respec-given/na-loader/ls`.
- The browser script moved to `respec-given/dist/browser.js`.
- For adapters: the test function that `respec-given-core` passes to `addTestCallback` returns a promise instead of calling `done`, and `addSkippedTestCallback` is required.

### Added

- Types, for the global functions as well: add `respec-given/globals` to `types` in `tsconfig.json`.
- The natural assertion loader handles ES modules and TypeScript. Use `respec-given/loader` to choose which files it transforms.
- `Then.skip`, `it.skip` and `xit`.

### Fixed

- Works with mocha 12 and current versions of lab.
- A failing natural assertion could report `RangeError: Invalid count value` instead of the failure.
- `?.`, `??`, object spread and nested arrow functions in a clause no longer break the test file.
- The natural assertion loader no longer changes line numbers.
- Failure messages show the message of an `Error` value.
- `xdescribe` in `respec-given-lab` no longer crashes.
- The browser script is included in the package.
