import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCore, type TestFunction } from 'respec-given-core'
import { transform } from 'respec-given-core/transform'

async function failureOf(source: string, filepath = 'test/example.js'): Promise<string> {
  const tests: TestFunction[] = []
  const { Given, Then, And, Invariant } = createCore<void>({
    rootSuite: undefined,
    addSuiteCallback() {},
    addSkippedSuiteCallback() {},
    addTestCallback: (_suite, _label, run) => void tests.push(run!),
    addSkippedTestCallback() {},
  })
  new Function('Given', 'Then', 'And', 'Invariant', transform(source, filepath))(Given, Then, And, Invariant)

  try {
    await tests[0]!()
  } catch (error) {
    return (error as Error).message
  }
  throw new Error('expected the test to fail')
}

test('a failure shows the value of every part of the expression', async () => {
  const message = await failureOf(`
    Given('stack', () => ({ empty() { return true }, depth() { return 3 } }))
    Then($ => $.stack.empty() === ($.stack.depth() === 0))
  `)

  assert.equal(
    message,
    `Expect truthy value but got false: Then { $.stack.empty() === ($.stack.depth() === 0) }

       Then expression failed at test/example.js:3:15

       Then { $.stack.empty() === ($.stack.depth() === 0) }
                |     |    |  |      |     |    |  |
                |     |    |  |      |     |    3  false
                |     |    |  |      |     [Function: depth]
                |     |    |  false  { empty: [Function: empty], depth: [Function: depth] }
                |     |    true
                |     [Function: empty]
                { empty: [Function: empty], depth: [Function: depth] }

                expected: true
       to strictly equal: false
`
  )
})

test('a multi-line expression is shown on one line', async () => {
  const message = await failureOf(`
    Given('price', () => 100)
    Then($ =>
      $.price // before tax
        +   5 ===
      100
    )
  `)

  assert.match(
    message,
    new RegExp(
      [
        'failed at test/example.js:4:7',
        '',
        '       Then { $.price + 5 === 100 }',
        '                |     |   |',
        '                100   105 false',
        '',
        '                expected: 105',
        '       to strictly equal: 100',
      ]
        .join('\n')
        .replace(/[$+|{}.]/g, '\\$&')
    )
  )
})

test('And and Invariant explain their own expression', async () => {
  assert.match(await failureOf('Then(() => true); And(() => 1 > 2)'), /And expression failed at test\/example\.js:1:29/)
  assert.match(await failureOf('Invariant(() => 1 > 2); Then(() => true)'), /Invariant { 1 > 2 }/)
})

test('a value that cannot be computed on its own does not hide the failure', async () => {
  const message = await failureOf(`Given('a', () => null); Then($ => $.a !== null && $.a.b === 1)`)

  assert.match(message, /\[threw Cannot read properties of null/)
  assert.match(message, /Then { \$\.a !== null && \$\.a\.b === 1 }/)
})

for (const [name, source] of Object.entries({
  'optional chaining': `Then($ => $.a?.b.c?.() === 1)`,
  'nullish coalescing': `Then($ => ($.a ?? 0) === 1)`,
  'a nested function': `Given('a', () => [1]); Then($ => $.a.some(x => x > 1))`,
  'a nested function over several lines': `Given('a', () => [1]); Then($ => $.a.some(x => {\n const y = x\n return y > 1\n}))`,
  'an object literal': `Then(() => ({ a: 1, ['b']: 2 }).a === 2)`,
  'a spread': `Then(() => [...[1], 2].length === 3)`,
  'a template literal': 'Then(() => `${1}\n2` === "1")',
  'a regular expression': `Then(() => /a  b/.test('a b'))`,
  'a computed property': `Given('a', () => [1]); Then(({ a }) => a[0] === 2)`,
  'a conditional': `Then(() => true ? 1 === 2 : 3)`,
  'a trailing comma': `Then(() => 1 === 2, /* comma, */ )`,
  'parentheses around the function': `Then((() => 1 === 2))`,
  'a comment after the function': `Then(() => 1 === 2 // why, though\n)`,
  'a label': `Then('label', () => 1 === 2)`,
  'a function expression': `Given('a', () => 1); Then(function () { return this.a === 2 })`,
  'a block body': `Then(() => { return 1 === 2 })`,
}))
  test(`explains a failure with ${name}`, async () => {
    assert.match(await failureOf(source), /^Expect truthy value but got false: .*\n\n +Then expression failed at test\/example\.js:1:/)
  })

test('line numbers stay the same', () => {
  for (const expression of ['$.a ===\n 1', '$.a ===\n `\n`', '$.a ===\n "\\\n"', '$.a(() => {\n b()\n c() })']) {
    const source = `Then($ => ${expression}\n)\nthrow new Error()\n`
    const transformed = transform(source, 'a.js')

    assert.notEqual(transformed, source)
    assert.equal(transformed.split('\n').length, source.split('\n').length)
  }
})

test('TypeScript is accepted in .ts files', () => {
  const transformed = transform(`Then(($: Cart) => ($.total as number)! === 1)`, 'a.ts')

  assert.match(transformed, /evaluate: \(\$: Cart\) => \(\$\.total\)/)
})

test('code that only looks like a clause is left alone', () => {
  for (const source of [
    'isBrandAndModel(() => 1 === 2)',
    'Then(async $ => (await $.a) === 1)',
    'Then(check)',
    'Then(() => { prepare(); return 1 === 2 })',
    'Then(() => {}',
    transform('Then(() => 1 === 2)', 'a.js'),
  ])
    assert.equal(transform(source, 'a.js'), source)
})
