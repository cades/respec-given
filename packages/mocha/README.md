<h1 align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/docs/hero.svg" alt="respec-given" width="100%">
</h1>

<p align="center">
  <b>Tests made of <code>Given</code>, <code>When</code> and <code>Then</code>, that explain why they fail</b><br>
  for <a href="https://mochajs.org/">mocha</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/respec-given"><img src="https://img.shields.io/npm/v/respec-given?style=for-the-badge&color=c2386b&labelColor=12142b" alt="npm version"></a>
  <a href="https://github.com/cades/respec-given/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/cades/respec-given/ci.yml?branch=master&style=for-the-badge&label=tests&color=2ec4b6&labelColor=12142b" alt="Test status"></a>
  <a href="https://www.npmjs.com/package/respec-given"><img src="https://img.shields.io/npm/dm/respec-given?style=for-the-badge&color=ff7a45&labelColor=12142b" alt="Downloads per month"></a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/cades/respec-given/master/docs/demo.svg" alt="A spec for a checkout function is run. One Then fails, and the message shows the value of each part: $.total is 99.9, $.price is 100, $.price * 0.9 is 90" width="774">
</p>

## Install

You need Node.js 22.18+ or 24.11+, and mocha 10 or later.

```sh
npm install --save-dev mocha respec-given
npx mocha --ui respec-given
```

To leave out `--ui`, put `{ "ui": "respec-given" }` in `.mocharc.json`.

The clauses are global, so there is nothing to import. Test files can be CommonJS, ES modules or TypeScript.

### TypeScript

```sh
npm install --save-dev @types/mocha
npx mocha --ui respec-given 'test/**/*.ts'
```

Add the types of the clauses to `tsconfig.json`:

```json
{
  "compilerOptions": {
    "types": ["mocha", "respec-given/globals"]
  }
}
```

[TypeScript](https://github.com/cades/respec-given/blob/master/docs/typescript.md) shows how to check the variables on `$` as well.

### Browser

Add the script after mocha:

```html
<script src="node_modules/respec-given/dist/browser.js"></script>
<script>mocha.setup('respec-given')</script>
```

Failure messages do not show values in the browser.

## Documentation

| Page | What is in it |
| --- | --- |
| [Overview](https://github.com/cades/respec-given#readme) | What it does, and all clauses in one table |
| [Clauses](https://github.com/cades/respec-given/blob/master/docs/clauses.md) | Every clause, with examples |
| [Execution order](https://github.com/cades/respec-given/blob/master/docs/execution-order.md) | What runs when, surprises, and why there is a `$` |
| [Failure messages](https://github.com/cades/respec-given/blob/master/docs/failure-messages.md) | How to read them, and when the values are missing |
| [Changelog](https://github.com/cades/respec-given/blob/master/CHANGELOG.md) | What to change when you upgrade from 1.x |
