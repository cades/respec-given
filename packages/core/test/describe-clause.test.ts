import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeClause } from '../dist/describe-clause.js'

for (const [expected, fn] of [
  ['Then { $.a === 1 }', ($: any) => $.a === 1],
  ['Then { $.a === 1 }', ($: any) => { return $.a === 1 }],
  ['Then { $.b() }', function ($: any) { $.a(); $.b(); }],
  ['Then { "a  b" }', () =>
      "a  b"],
  ['Then { `a↵b` }', () => `a
b`],
  ['Then {  }', () => {}],
  ['Then { $.a }', { shorthand($: any) { return $.a } }.shorthand],
  ['Then { function () { [native code] } }', (() => {}).bind(null)],
] as const)
  test(`describes ${expected}`, () => {
    assert.equal(describeClause('Then', fn), expected)
  })
