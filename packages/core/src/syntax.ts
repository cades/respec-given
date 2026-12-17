import { parse, type ParserPlugin } from '@babel/parser'
import type { ArrowFunctionExpression, Expression, File, FunctionExpression, Node, Statement } from '@babel/types'

export type FunctionNode = ArrowFunctionExpression | FunctionExpression

export function parseSource(source: string, plugins: ParserPlugin[]): File {
  return parse(source, {
    sourceType: 'unambiguous',
    allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true,
    allowUndeclaredExports: true,
    plugins,
  }) as File
}

export function isFunctionNode(node: Node): node is FunctionNode {
  return node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression'
}

export function childrenOf(node: Node): { key: string; child: Node }[] {
  return Object.entries(node)
    .filter(([key]) => !/^(loc|extra|errors|comments|(leading|trailing|inner)Comments)$/.test(key))
    .flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).filter(isNode).map((child) => ({ key, child })))
}

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && typeof (value as Node).type === 'string'
}

/** The expression a clause asserts, unless the function does more than return it. */
export function onlyReturnedExpression(fn: FunctionNode): Expression | undefined {
  if (fn.body.type !== 'BlockStatement') return fn.body
  const [statement, ...rest] = fn.body.body
  if (rest.length > 0 || statement?.type !== 'ReturnStatement') return undefined
  return statement.argument ?? undefined
}

/** The part of a clause that describes it best: what it returns, or else the last thing it does. */
export function lastExpressionOrStatement(body: Expression | { body: Statement[]; type: 'BlockStatement' }): Node | undefined {
  if (body.type !== 'BlockStatement') return body
  const last = body.body.at(-1)
  return last?.type === 'ReturnStatement' ? (last.argument ?? undefined) : last
}

export interface SingleLineText {
  /** Runnable code. Still has line breaks if a template literal has them. */
  text: string
  /** The same text, with such line breaks made visible. */
  display: string
  startColumnOf(node: Node): number
  endColumnOf(node: Node): number
}

/** Joins a multi-line piece of code without touching the contents of its strings, and drops comments. */
export function toSingleLine(source: string, root: Node, comments: readonly Range[] = []): SingleLineText {
  const start = root.start!
  const end = root.end!
  const literals = literalRangesIn(root)
  const columns: number[] = []
  let text = ''

  for (let offset = start; offset < end; offset++) {
    const literal = literals.find((range) => range.start! <= offset && offset < range.end!)
    const comment = literal ? undefined : comments.find((range) => range.start! <= offset && offset < range.end!)
    const character = source[offset]!

    if (literal || (!comment && !/\s/.test(character))) {
      columns[offset - start] = text.length
      text += character
    } else {
      if (!text.endsWith(' ')) text += ' '
      columns[offset - start] = text.length
    }
  }

  return {
    text,
    display: text.replaceAll('\n', '↵'),
    startColumnOf: (node) => columns[node.start! - start]!,
    endColumnOf: (node) => columns[node.end! - 1 - start]! + 1,
  }
}

type Range = { start?: number | null; end?: number | null }

function literalRangesIn(node: Node): Range[] {
  if (/^(StringLiteral|TemplateElement|RegExpLiteral|JSXText)$/.test(node.type)) return [node]
  return childrenOf(node).flatMap(({ child }) => literalRangesIn(child))
}
