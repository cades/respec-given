import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { minimatch } from 'minimatch'
import { transform } from './transform.ts'

export interface LoaderOptions {
  /** Which test files to transform, relative to `cwd`. */
  pattern?: string | string[]
  cwd?: string
}

export const DEFAULT_PATTERN = 'test/**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}'

/** Transforms natural assertions in test files as Node.js loads them, through `import` as well as `require`. */
export function registerNaturalAssertionLoader({
  pattern = DEFAULT_PATTERN,
  cwd = process.cwd(),
}: LoaderOptions = {}): void {
  const patterns = [pattern].flat()

  registerHooks({
    load(url, context, nextLoad) {
      if (!url.startsWith('file:')) return nextLoad(url, context)

      const filepath = fileURLToPath(url)
      const displayPath = relative(cwd, filepath).split(sep).join('/')
      if (!patterns.some((glob) => minimatch(displayPath, glob))) return nextLoad(url, context)

      const loaded = nextLoad(url, context)
      const source = loaded.source == null ? readFileSync(filepath, 'utf8') : toText(loaded.source)
      return { ...loaded, source: transform(source, displayPath) }
    },
  })
}

function toText(source: string | ArrayBuffer | NodeJS.TypedArray): string {
  return typeof source === 'string' ? source : new TextDecoder().decode(source)
}
