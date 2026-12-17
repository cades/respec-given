import { readFileSync } from 'node:fs'
import Module, { registerHooks } from 'node:module'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from './transform.ts'

export type IsTestFile = (filepath: string, source: string) => boolean

const testFileChecks: IsTestFile[] = []

/**
 * Lets natural assertions explain their failures in the files that `isTestFile` accepts.
 * Only affects files that are loaded later, through `import` as well as `require`.
 */
export function explainAssertionsIn(isTestFile: IsTestFile): void {
  if (testFileChecks.push(isTestFile) > 1) return
  explainFilesLoadedByNode()
  explainFilesCompiledByTools()
}

function explainFilesLoadedByNode(): void {
  registerHooks({
    load(url, context, nextLoad) {
      const loaded = nextLoad(url, context)
      if (!url.startsWith('file:') || /^(json|wasm|addon)$/.test(loaded.format ?? '')) return loaded

      const filepath = fileURLToPath(url)
      const source = loaded.source == null ? readFileSync(filepath, 'utf8') : toText(loaded.source)
      return isTest(filepath, source) ? { ...loaded, source: transform(source, displayPath(filepath)) } : loaded
    },
  })
}

/** Tools like tsx replace the way Node.js loads a file, which skips the hooks above. */
function explainFilesCompiledByTools(): void {
  const prototype = Module.prototype as unknown as {
    _compile(this: Module, code: string, filepath: string, ...rest: unknown[]): unknown
  }
  const compile = prototype._compile

  prototype._compile = function (code, filepath, ...rest) {
    const explained = isTest(filepath, code)
      ? transform(code, displayPath(filepath), { hasOriginalPositions: false })
      : code
    return compile.call(this, explained, filepath, ...rest)
  }
}

function isTest(filepath: string, source: string): boolean {
  return !/[\\/]node_modules[\\/]/.test(filepath) && testFileChecks.some((check) => check(filepath, source))
}

function displayPath(filepath: string): string {
  return relative(process.cwd(), filepath).split(sep).join('/')
}

function toText(source: string | ArrayBuffer | NodeJS.TypedArray): string {
  return typeof source === 'string' ? source : new TextDecoder().decode(source)
}
