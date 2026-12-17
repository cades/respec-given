import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { relative, sep } from 'node:path'
import { transform } from 'respec-given-core/transform'

interface CompilableModule extends NodeJS.Module {
  _compile(code: string, filename: string): void
}

const require = createRequire(import.meta.url)
const LiveScript = require('livescript')
const loadOriginal = require.extensions['.ls']!
const cwd = process.cwd()

require.extensions['.ls'] = (module, filename) => {
  const displayPath = relative(cwd, filename).split(sep).join('/')
  if (!displayPath.startsWith('test/')) return loadOriginal(module, filename)

  const compiled = LiveScript.compile(readFileSync(filename, 'utf8'), { filename, bare: true, header: false })
  ;(module as CompilableModule)._compile(transform(compiled, displayPath), filename)
}
