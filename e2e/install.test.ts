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
      const loader = ['--require', 'respec-given/na-loader']

      const explained = await project.run('mocha', ...ui, ...loader, ...files)
      assert.match(explained.output, /6 passing/)
      assert.match(explained.output, /6 failing/)
      for (const file of files) assertExplained(explained.output, file)
      assertDiagram(explained.output)

      const parallel = await project.run('mocha', ...ui, ...loader, '--parallel', ...files)
      assert.match(parallel.output, /6 passing[^]*6 failing/)
      for (const file of files) assertExplained(parallel.output, file)

      const withoutLoader = await project.run('mocha', ...ui, 'test/commonjs.js')
      assert.equal(withoutLoader.exitCode, 1)
      assert.match(withoutLoader.output, /got false: Then { \$\.stack\.length === 99 }/)
    })

  test('runs ES modules in a package of type module', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha'], {
      'package.json': '{ "private": true, "type": "module" }',
      'test/module.js': MOCHA_FILES['test/module.mjs'],
      'test/typescript.ts': MOCHA_FILES['test/module.mts'],
    })

    const { output } = await project.run(
      'mocha', '--ui', 'respec-given', '--require', 'respec-given/na-loader', 'test/module.js', 'test/typescript.ts'
    )
    assert.match(output, /2 passing[^]*2 failing/)
    assertExplained(output, 'test/module.js')
    assertExplained(output, 'test/typescript.ts')
  })

  test('explains LiveScript', async (t) => {
    const { core, mocha } = packed.tarballs
    const project = await Project.create(t, [core, mocha, 'mocha', 'livescript'], {
      'test/example.ls': `describe 'livescript', ->\n  Given 'a', -> 1\n  Then -> @a == 1\n  Then -> @a == 2\n`,
    })

    const { output } = await project.run(
      'mocha', '--ui', 'respec-given', '--require', 'respec-given/na-loader/ls', 'test/example.ls'
    )
    assert.match(output, /1 passing[^]*1 failing/)
    assertExplained(output, 'test/example.ls')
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

      const loaded = await project.run('lab', '--require', 'respec-given-lab/na-loader', 'test/commonjs.js', 'test/module.mjs')
      assert.match(loaded.output, /2 of 4 tests failed/)
      assertExplained(loaded.output, 'test/commonjs.js')
      assertExplained(loaded.output, 'test/module.mjs')

      const transformed = await project.run('lab', '--transform', 'transform.js', 'test/commonjs.js')
      assert.match(transformed.output, /1 of 2 tests failed/)
      assertExplained(transformed.output, 'test/commonjs.js')
    })
})
