import type { AssertionMeta } from './assertion-meta.ts'
import { lastExpressionOrStatement, parseSource, toSingleLine } from './syntax.ts'

/** Turns a clause into readable text, such as `Then { $.stack.depth() === 0 }`. */
export function describeClause(keyword: string, fn: Function, meta?: AssertionMeta): string {
  return `${keyword} { ${meta?.source ?? describeFunction(fn)} }`
}

function describeFunction(fn: Function): string {
  const code = fn.toString()
  return describeCode(`(${code})`) ?? describeCode(`({${code}})`) ?? code.replace(/\s+/g, ' ')
}

function describeCode(code: string): string | undefined {
  let file
  try {
    file = parseSource(code, ['jsx'])
  } catch {
    return undefined
  }

  const statement = file.program.body[0]
  if (statement?.type !== 'ExpressionStatement') return undefined

  const { expression } = statement
  const fn = expression.type === 'ObjectExpression' ? expression.properties[0] : expression
  if (fn?.type !== 'ArrowFunctionExpression' && fn?.type !== 'FunctionExpression' && fn?.type !== 'ObjectMethod')
    return undefined

  const described = lastExpressionOrStatement(fn.body)
  return described ? toSingleLine(code, described, file.comments ?? []).display.replace(/;$/, '') : ''
}
