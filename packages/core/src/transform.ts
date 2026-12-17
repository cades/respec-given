import type { ParserPlugin } from '@babel/parser'
import type { CallExpression, File, Node } from '@babel/types'
import {
  childrenOf,
  isFunctionNode,
  onlyReturnedExpression,
  parseSource,
  toSingleLine,
  type FunctionNode,
  type SingleLineText,
} from './syntax.ts'

const CLAUSE = /^(Then|ThenError|ThenFail|Invariant|And)$/

export interface TransformOptions {
  /** Set to `false` when `source` was compiled, so that its line numbers mean nothing to the user. */
  hasOriginalPositions?: boolean
}

/**
 * Passes every natural assertion the means to explain its own failure, unless it has them already.
 * Only adds code at the end of a clause, so line numbers stay the same.
 */
export function transform(
  source: string,
  filepath: string,
  { hasOriginalPositions = true }: TransformOptions = {}
): string {
  if (!/\b(Then|Invariant|And)/.test(source)) return source

  let file: File
  try {
    file = parseSource(source, pluginsFor(filepath))
  } catch {
    // Node.js reports syntax errors better than we can.
    return source
  }

  return clausesIn(file)
    .flatMap(({ call, fn }) => {
      const meta = describeAssertion(source, file, fn, ({ line, column }) =>
        hasOriginalPositions ? `${filepath}:${line}:${column + 1}` : filepath
      )
      return meta ? [{ offset: call.end! - 1, code: hasTrailingComma(source, call) ? ` ${meta}` : `, ${meta}` }] : []
    })
    .sort((a, b) => b.offset - a.offset)
    .reduce((output, { offset, code }) => output.slice(0, offset) + code + output.slice(offset), source)
}

function hasTrailingComma(source: string, call: CallExpression): boolean {
  const afterLastArgument = source.slice(call.arguments.at(-1)!.end!, call.end!)
  return afterLastArgument.replace(/\/\*[^]*?\*\/|\/\/.*/g, '').includes(',')
}

function pluginsFor(filepath: string): ParserPlugin[] {
  if (/\.[cm]?ts$/.test(filepath)) return ['typescript', 'decorators']
  if (filepath.endsWith('.tsx')) return ['typescript', 'jsx', 'decorators']
  return ['jsx', 'decorators']
}

function clausesIn(node: Node): { call: CallExpression; fn: FunctionNode }[] {
  const nested = childrenOf(node).flatMap(({ child }) => clausesIn(child))
  if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier' || !CLAUSE.test(node.callee.name))
    return nested
  const fn = node.arguments.find(isFunctionNode)
  const isExplained = node.arguments.some((argument) => argument.type === 'ObjectExpression')
  return fn && !isExplained ? [{ call: node, fn }, ...nested] : nested
}

function describeAssertion(
  source: string,
  file: File,
  fn: FunctionNode,
  describeLocation: (position: { line: number; column: number }) => string
): string | undefined {
  const expression = onlyReturnedExpression(fn)
  if (!expression || fn.async || fn.generator) return undefined

  const line = toSingleLine(source, expression, file.comments ?? [])
  const params = fn.params.map((param) => toSingleLine(source, param, file.comments ?? []).text).join(', ')
  const evaluator = (node: Node): string => {
    const code = line.text.slice(line.startColumnOf(node), line.endColumnOf(node))
    return fn.type === 'ArrowFunctionExpression' ? `(${params}) => (${code})` : `function (${params}) { return (${code}) }`
  }

  const [firstParam] = fn.params
  const contextName = firstParam?.type === 'Identifier' ? firstParam.name : undefined
  const evaluators = valuesWorthShowing(expression)
    .filter((node) => !(node.type === 'Identifier' && node.name === contextName))
    .filter(fitsOnOneLine)
    .map((node) => `{ position: ${positionOf(node, line)}, evaluate: ${evaluator(node)} }`)

  const fields = [
    `source: ${JSON.stringify(line.display)}`,
    `location: ${JSON.stringify(describeLocation(expression.loc!.start))}`,
    `evaluators: [${evaluators.join(', ')}]`,
  ]
  if (expression.type === 'BinaryExpression' && fitsOnOneLine(expression)) {
    const { operator, left, right } = expression
    fields.push(`comparison: { operator: ${JSON.stringify(operator)}, left: ${evaluator(left)}, right: ${evaluator(right)} }`)
  }
  return `{ ${fields.join(', ')} }`
}

const SHOWN_EXPRESSION =
  /^((Optional)?(Member|Call)|Binary|Logical|Unary|Conditional|Array|Object|New|TaggedTemplate)Expression$|^TemplateLiteral$/

/** Leaves out whatever is plain from the code, has side effects, or only exists inside a nested function. */
function valuesWorthShowing(node: Node): Node[] {
  if (/Function|Class|^(Assignment|Update|Await|Yield)Expression$|^Object(Method|Pattern)$/.test(node.type)) return []
  if (/^TS/.test(node.type)) return 'expression' in node ? valuesWorthShowing(node.expression as Node) : []

  const isShown =
    node.type === 'Identifier'
      ? !/^(undefined|NaN|Infinity)$/.test(node.name)
      : SHOWN_EXPRESSION.test(node.type) && !(node.type === 'UnaryExpression' && node.operator === 'delete')
  const isName = (key: string): boolean => (key === 'property' || key === 'key') && 'computed' in node && !node.computed
  const nested = childrenOf(node)
    .filter(({ key }) => !isName(key))
    .flatMap(({ child }) => valuesWorthShowing(child))

  return isShown ? [node, ...nested] : nested
}

/** A line break is only safe to remove outside of statements, strings and JSX. */
function fitsOnOneLine(node: Node): boolean {
  if (node.loc!.start.line === node.loc!.end.line) return true
  if (/^(BlockStatement|ClassBody|StringLiteral|TemplateElement|JSXElement|JSXFragment)$/.test(node.type)) return false
  return childrenOf(node).every(({ child }) => fitsOnOneLine(child))
}

/** The column of the token that stands for the node: its operator, its property or the call it makes. */
function positionOf(node: Node, { text, startColumnOf, endColumnOf }: SingleLineText): number {
  const tokenAfter = (previous: Node, token: string): number => text.indexOf(token, endColumnOf(previous))

  switch (node.type) {
    case 'BinaryExpression':
    case 'LogicalExpression':
      return tokenAfter(node.left, node.operator)
    case 'ConditionalExpression':
      return tokenAfter(node.test, '?')
    case 'CallExpression':
    case 'OptionalCallExpression':
      return tokenAfter(node.callee, '(')
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return node.computed ? tokenAfter(node.object, '[') : startColumnOf(node.property)
    default:
      return startColumnOf(node)
  }
}
