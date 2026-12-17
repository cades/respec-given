import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { TestContext } from 'node:test'
import { promisify, stripVTControlCharacters } from 'node:util'

const run = promisify(execFile)
const root = join(import.meta.dirname, '..')

type PackageName = 'core' | 'mocha' | 'lab' | 'vitest'

export async function packPackages(): Promise<{ tarballs: Record<PackageName, string>; remove(): Promise<void> }> {
  const directory = await mkdtemp(join(tmpdir(), 'respec-given-pack-'))
  await run('npm', ['pack', '--workspaces', '--pack-destination', directory], { cwd: root })
  const files = await readdir(directory)
  const find = (pattern: RegExp): string => join(directory, files.find((file) => pattern.test(file))!)
  return {
    tarballs: {
      core: find(/^respec-given-core-/),
      mocha: find(/^respec-given-\d/),
      lab: find(/^respec-given-lab-/),
      vitest: find(/^respec-given-vitest-/),
    },
    remove: () => rm(directory, { recursive: true }),
  }
}

export interface CommandResult {
  exitCode: number
  output: string
}

export class Project {
  readonly directory: string

  private constructor(directory: string) {
    this.directory = directory
  }

  /** Is removed again when the test ends. */
  static async create(t: TestContext, dependencies: string[], files: Record<string, string>): Promise<Project> {
    const project = new Project(await mkdtemp(join(tmpdir(), 'respec-given-project-')))
    t.after(() => rm(project.directory, { recursive: true }))
    await project.write({ 'package.json': '{ "private": true }', ...files })
    await run('npm', ['install', '--no-audit', '--no-fund', ...dependencies], { cwd: project.directory })
    return project
  }

  async write(files: Record<string, string>): Promise<void> {
    for (const [name, content] of Object.entries(files)) {
      const path = join(this.directory, name)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, content)
    }
  }

  run(command: string, ...args: string[]): Promise<CommandResult> {
    const path = command === 'node' ? process.execPath : join(this.directory, 'node_modules/.bin', command)
    return run(path, args, { cwd: this.directory, env: { ...process.env, NODE_ENV: undefined, FORCE_COLOR: '0' } }).then(
      ({ stdout, stderr }) => ({ exitCode: 0, output: stripVTControlCharacters(stdout + stderr) }),
      ({ code, stdout, stderr }) => ({ exitCode: code, output: stripVTControlCharacters(stdout + stderr) })
    )
  }
}
