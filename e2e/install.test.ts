import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { packPackages, Project } from './project.ts'

const CLAUSES = `
  Given('stack', () => [1, 2])
  When('popped', $ => $.stack.pop())
  Then($ => $.popped === 2)
  Then($ => $.stack.length === 99)
`
const MOCHA_SPEC = `describe('installed', () => {${CLAUSES}})`
const LAB_SPEC = `describe('installed', () => {${CLAUSES}})`

const VITEST_SPEC = `
  import { describe } from 'vitest'
  import { Given, When, Then } from 'respec-given-vitest'
  describe('installed', () => {${CLAUSES}})`
const VITEST_CONFIG = `
  import respecGiven from 'respec-given-vitest/plugin'
  import { defineConfig } from 'vitest/config'
  export default defineConfig({ plugins: [respecGiven()] })`

const DIAGRAM = [
  'Then { $.stack.length === 99 }',
  '         |     |      |',
  '         [ 1 ] 1      false',
]

const MOCHA_FILES = {
  'test/commonjs.js': `const assert = require('node:assert'); ${MOCHA_SPEC}`,
  'test/commonjs.cjs': `const assert = require('node:assert'); ${MOCHA_SPEC}`,
  'test/module.mjs': `import assert from 'node:assert'; ${MOCHA_SPEC}`,
  'test/commonjs.cts': `const a: number = 1; ${MOCHA_SPEC}`,
  'test/module.mts': `import assert from 'node:assert'; const a: number = 1; ${MOCHA_SPEC}`,
  'test/typescript.ts': `const a: number = 1; ${MOCHA_SPEC}`,
}

const TYPED_CLAUSES = `
  interface Stack { stack: number[]; popped: number | undefined }
  DECLARATION
  describe('typed', () => {
    ${CLAUSES}
    const mistakes = () => {
      // @ts-expect-error
      Then($ => $.stak.length === 1)
      // @ts-expect-error
      Given('stack', () => 1)
    }
  })`

let packed: Awaited<ReturnType<typeof packPackages>>
before(async () => {
  packed = await packPackages()
})
after(() => packed.remove())

function assertExplained(output: string, file: string): void {
  assert.match(output, new RegExp(`Then expression failed at ${file.replaceAll('.', '\\.')}:\\d+:\\d+`))
}

function assertDiagram(output: string): void {
  const lines = output.split('\n').map((line) => line.trimEnd())
  const start = lines.findIndex((line) => line.trim() === DIAGRAM[0])
  const indent = lines[start]!.indexOf('Then')
  assert.deepEqual(
    lines.slice(start, start + DIAGRAM.length).map((line) => line.slice(indent)),
    DIAGRAM
  )
}

describe('respec-given', { concurrency: true }, () => {
  for (const version of ['10', '11', '12'])
    test(`runs on mocha ${version}`, async (t) => {
      const { core, mocha } = packed.tarballs
      const project = await Project.create(t, [core, mocha, `mocha@${version}`], MOCHA_FILES)
      const files = Object.keys(MOCHA_FILES)
      const ui = ['--ui', 'respec-given']

      const explained = await project.run('mocha', ...ui, ...files)
      assert.match(explained.output, /6 passing/)
      assert.match(explained.output, /6 failing/)
      for (const file of files) assertExplained(explained.output, file)
      assertDiagram(explained.output)

      const parallel = await project.run('mocha', ...ui, '--parallel', ...files)
      assert.match(parallel.output, /6 passing[^]*6 failing/)
      for (const file of files) assertExplained(parallel.output, file)
    })

  test('runs ES modules in a package of type module', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha'], {
      'package.json': '{ "private": true, "type": "module" }',
      'test/module.js': MOCHA_FILES['test/module.mjs'],
      'test/typescript.ts': MOCHA_FILES['test/module.mts'],
    })

    const { output } = await project.run(
      'mocha', '--ui', 'respec-given', 'test/module.js', 'test/typescript.ts'
    )
    assert.match(output, /2 passing[^]*2 failing/)
    assertExplained(output, 'test/module.js')
    assertExplained(output, 'test/typescript.ts')
  })

  test('runs TypeScript that Node.js cannot run by itself', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha', 'tsx'], {
      'test/enum.ts': `enum Color { Red } const red: Color = Color.Red; ${MOCHA_SPEC}`,
      'test/enum.mts': `enum Color { Red } const red: Color = Color.Red; ${MOCHA_SPEC}`,
    })

    const { output } = await project.run('mocha', '--ui', 'respec-given', '--require', 'tsx', 'test/enum.ts', 'test/enum.mts')
    assert.match(output, /2 passing[^]*2 failing/)
    assert.match(output, /Then expression failed at test\/enum\.ts\n/)
    assert.match(output, /Then expression failed at test\/enum\.mts\n/)
  })

  test('works programmatically and as a browser script', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha'], {
      'test/commonjs.js': MOCHA_FILES['test/commonjs.js'],
      'node.mjs': `
        import Mocha from 'mocha'
        import respecGiven from 'respec-given'
        new Mocha({ ui: respecGiven }).addFile('test/commonjs.js').run()`,
      'browser.mjs': `
        import Mocha from 'mocha'
        globalThis.Mocha = Mocha
        await import('respec-given/browser')
        new Mocha({ ui: Mocha.interfaces['respec-given'] }).addFile('test/commonjs.js').run()`,
    })

    for (const script of ['node.mjs', 'browser.mjs'])
      assert.match((await project.run('node', script)).output, /1 passing[^]*1 failing/)
  })

  test('has types for TypeScript projects', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha', '@types/mocha', 'typescript'], {
      'tsconfig.json': JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: 'nodenext', types: ['mocha', 'respec-given/globals'] },
        include: ['test'],
      }),
      'test/typed.mts': `
        import respecGiven from 'respec-given'
        interface Cart { total: number }
        describe('types', () => {
          Given('total', () => 1)
          Then($ => $.total === 1)
          Then(($: Cart) => $.total === 1)
          // @ts-expect-error
          Then(($: Cart) => $.totle === 1)
          // @ts-expect-error
          Given('total', 1)
        })`,
    })

    assert.deepEqual(await project.run('tsc'), { exitCode: 0, output: '' })
  })

  test('checks the variables of a test file that declares their types', async (t) => {
    const { core, mocha } = packed.tarballs
    const clauses = TYPED_CLAUSES.replace('DECLARATION', 'const { Given, When, Then } = given<Stack>()')
    const files = {
      'test/typescript.ts': `import { given } from 'respec-given'; ${clauses}`,
      'test/module.mts': `import { given } from 'respec-given'; ${clauses}`,
      'test/commonjs.cts': `import respecGiven = require('respec-given'); const { given } = respecGiven; ${clauses}`,
    }
    const project = await Project.create(t, [core, mocha, 'mocha', '@types/mocha', 'typescript', 'tsx'], {
      'tsconfig.json': JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: 'nodenext', types: ['mocha', 'respec-given/globals'] },
        include: ['test'],
      }),
      ...files,
    })
    assert.deepEqual(await project.run('tsc'), { exitCode: 0, output: '' })

    const modules = ['test/typescript.ts', 'test/module.mts']
    const { output } = await project.run('mocha', '--ui', 'respec-given', ...modules)
    assert.match(output, /2 passing[^]*2 failing/)
    for (const file of modules) assertExplained(output, file)
    assertDiagram(output)

    const compiled = await project.run('mocha', '--ui', 'respec-given', '--require', 'tsx', ...Object.keys(files))
    assert.match(compiled.output, /3 passing[^]*3 failing/)
  })

  test('lets several test files import the clauses from one module', async (t) => {
    const { core, mocha } = packed.tarballs
    const spec = (name: string): string => `
      import { Given, Then } from './clauses.mjs'
      describe('${name}', () => {
        describe('outer', () => {
          Given('value', () => 1)
          Then('has the variable', $ => $.value === 1)
          Then.skip('is skipped', $ => $.value === 1)
        })
        Then('does not have the variable', $ => !('value' in $))
      })`
    const project = await Project.create(t, [core, mocha, 'mocha'], {
      'test/clauses.mjs': `import { given } from 'respec-given'; export const { Given, Then } = given()`,
      'test/first.mjs': spec('first'),
      'test/second.mjs': spec('second'),
    })

    const { output } = await project.run(
      'mocha', '--ui', 'respec-given', '--reporter', 'json', 'test/first.mjs', 'test/second.mjs'
    )
    const titles = (tests: { fullTitle: string }[]): string[] => tests.map(({ fullTitle }) => fullTitle).sort()
    const { passes, pending, failures } = JSON.parse(output)
    assert.deepEqual(titles(failures), [])
    assert.deepEqual(titles(pending), ['first outer is skipped', 'second outer is skipped'])
    assert.deepEqual(titles(passes), [
      'first does not have the variable',
      'first outer has the variable',
      'second does not have the variable',
      'second outer has the variable',
    ])
  })
})

describe('respec-given-lab', { concurrency: true }, () => {
  for (const version of ['25', '26'])
    test(`runs on lab ${version}`, async (t) => {
      const { core, lab } = packed.tarballs
      const project = await Project.create(t, [core, lab, `@hapi/lab@${version}`], {
        'test/commonjs.js': `
          const lab = exports.lab = require('@hapi/lab').script()
          const { describe, Given, When, Then } = require('respec-given-lab')(lab)
          ${LAB_SPEC}`,
        'test/module.mjs': `
          import Lab from '@hapi/lab'
          import respecGivenLab from 'respec-given-lab'
          export const lab = Lab.script()
          const { describe, Given, When, Then } = respecGivenLab(lab)
          ${LAB_SPEC}`,
        'transform.js': `
          const transform = require('respec-given-lab/transform')
          module.exports = [{ ext: '.js', transform: (content, filename) =>
            filename.includes('node_modules') ? content : transform(content, 'test/commonjs.js') }]`,
      })

      const loaded = await project.run('lab', '--require', 'respec-given-lab/register', 'test/commonjs.js', 'test/module.mjs')
      assert.match(loaded.output, /2 of 4 tests failed/)
      assertExplained(loaded.output, 'test/commonjs.js')
      assertExplained(loaded.output, 'test/module.mjs')

      const transformed = await project.run('lab', '--transform', 'transform.js', 'test/commonjs.js')
      assert.match(transformed.output, /1 of 2 tests failed/)
      assertExplained(transformed.output, 'test/commonjs.js')
    })

  test('checks the variables of a test file that declares their types', async (t) => {
    const { core, lab } = packed.tarballs
    const declaration = 'export const lab = Lab.script(); const { describe, Given, When, Then } = respecGivenLab<Stack>(lab)'
    const project = await Project.create(t, [core, lab, '@hapi/lab', '@types/node', 'typescript'], {
      'tsconfig.json': JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: 'nodenext', types: ['node'] },
        include: ['test'],
      }),
      'test/typed.mts': `
        import Lab from '@hapi/lab'
        import respecGivenLab from 'respec-given-lab'
        ${TYPED_CLAUSES.replace('DECLARATION', declaration)}`,
    })
    assert.deepEqual(await project.run('tsc'), { exitCode: 0, output: '' })

    const { output } = await project.run('lab', '--require', 'respec-given-lab/register', 'test/typed.mts')
    assert.match(output, /1 of 2 tests failed/)
    assertExplained(output, 'test/typed.mts')
  })
})

describe('respec-given-vitest', { concurrency: true }, () => {
  for (const { version, npmOptions } of [
    // npm 10 crashes when it resolves the peer dependencies of vitest 4.1, even without respec-given-vitest.
    { version: '4.1', npmOptions: ['--legacy-peer-deps'] },
    { version: '5', npmOptions: [] },
  ])
    test(`runs on vitest ${version}`, async (t) => {
      const { core, vitest } = packed.tarballs
      const specs = {
        'test/javascript.test.js': VITEST_SPEC,
        'test/module.test.mjs': VITEST_SPEC,
        'test/typescript.test.ts': `enum Color { Red } const red: Color = Color.Red; ${VITEST_SPEC}`,
        'test/react.test.tsx': `const a: number = 1; ${VITEST_SPEC}`,
      }
      const project = await Project.create(t, [...npmOptions, core, vitest, `vitest@${version}`], {
        'vitest.config.mjs': VITEST_CONFIG,
        ...specs,
      })

      const { output } = await project.run('vitest', 'run')
      assert.match(output, /Tests +4 failed \| 4 passed/)
      for (const file of Object.keys(specs)) assertExplained(output, file)
      assertDiagram(output)
    })

  test('runs only the suites that are marked with `only`', async (t) => {
    const { core, vitest } = packed.tarballs
    const project = await Project.create(t, [core, vitest, 'vitest'], {
      'only.test.mjs': `
        import { describe } from 'vitest'
        import { Given, Then } from 'respec-given-vitest'
        Then(() => false)
        describe('other', () => { Then(() => false) })
        describe.only('marked', () => { Given('a', () => 1); Then($ => $.a === 1) })`,
    })

    const { exitCode, output } = await project.run('vitest', 'run', '--allowOnly')
    assert.match(output, /Tests +1 passed \| 2 skipped/)
    assert.equal(exitCode, 0)
  })

  test('keeps test files apart that share the clauses', async (t) => {
    const { core, vitest } = packed.tarballs
    const spec = (name: string): string => `
      import { describe } from 'vitest'
      import { Given, Then } from './clauses.mjs'
      Then('${name} starts without variables', $ => Object.keys($).length === 0 && !('file' in $))
      Given('file', () => '${name}')
      describe('suite', () => {
        Then('${name} has its own variable', $ => $.file === '${name}')
        Then('fails', $ => $.file.length === 99)
      })`
    const project = await Project.create(t, [core, vitest, 'vitest'], {
      'vitest.config.mjs': VITEST_CONFIG,
      'test/clauses.mjs': `import { given } from 'respec-given-vitest'; export const { Given, Then } = given()`,
      'test/first.test.mjs': spec('first'),
      'test/second.test.mjs': spec('second'),
    })

    for (const options of [[], ['--no-isolate', '--no-file-parallelism']]) {
      const { output } = await project.run('vitest', 'run', ...options)
      assert.match(output, /Tests +2 failed \| 4 passed/)
      assertExplained(output, 'test/first.test.mjs')
      assertExplained(output, 'test/second.test.mjs')
    }
  })

  test('checks the variables of a test file that declares their types', async (t) => {
    const { core, vitest } = packed.tarballs
    const project = await Project.create(t, [core, vitest, 'vitest', '@types/node', 'typescript'], {
      'tsconfig.json': JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: 'nodenext', types: ['node'], skipLibCheck: true },
        include: ['test', 'vitest.config.mts'],
      }),
      'vitest.config.mts': VITEST_CONFIG,
      'test/typed.test.mts': `
        import { describe } from 'vitest'
        import { given } from 'respec-given-vitest'
        ${TYPED_CLAUSES.replace('DECLARATION', 'const { Given, When, Then } = given<Stack>()')}`,
    })
    assert.deepEqual(await project.run('tsc'), { exitCode: 0, output: '' })

    const { output } = await project.run('vitest', 'run')
    assert.match(output, /Tests +1 failed \| 1 passed/)
    assertExplained(output, 'test/typed.test.mts')
    assertDiagram(output)
  })
})
