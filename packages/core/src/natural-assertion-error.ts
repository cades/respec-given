import inspect from 'object-inspect'
import type { AssertionMeta, Evaluate } from './assertion-meta.ts'
import type { ExpectationClause } from './block-manager.ts'
import { describeClause } from './describe-clause.ts'
import { ExpectationNotMetError } from './expectation-not-met-error.ts'
import type { Context } from './types.ts'

const INDENT = ' '.repeat(7)

const RELATIONS: Record<string, string> = {
  '==': 'to equal',
  '===': 'to strictly equal',
  '!=': 'to not equal',
  '!==': 'to strictly not equal',
  '>': 'to be greater than',
  '>=': 'to be greater or equal to',
  '<': 'to be less than',
  '<=': 'to be less than or equal to',
}

export function createNaturalAssertionError(
  { keyword, fn, meta }: ExpectationClause,
  testLabel: string,
  ctx: Context
): ExpectationNotMetError {
  const clause = describeClause(keyword, fn, meta)
  if (!meta)
    return new ExpectationNotMetError(
      keyword === 'Then' ? `${testLabel}\n` : `${testLabel}\n\n${INDENT}Failing expression: ${clause}\n`
    )

  const diagramIndent = INDENT + ' '.repeat(`${keyword} { `.length)
  const values = meta.evaluators.map(({ position, evaluate }) => ({ position, text: show(evaluate, ctx) }))
  return new ExpectationNotMetError(
    [
      testLabel,
      '',
      `${INDENT}${keyword} expression failed at ${meta.location}`,
      '',
      INDENT + clause,
      ...drawDiagram(values).map((line) => diagramIndent + line),
      '',
      ...describeComparison(meta, ctx),
      '',
    ].join('\n')
  )
}

export interface PositionedValue {
  position: number
  text: string
}

/** Prints each value under its position, moving a value to a later line when it would touch the next one. */
export function drawDiagram(values: PositionedValue[]): string[] {
  if (values.length === 0) return []

  let pending = values.toSorted((a, b) => b.position - a.position)
  const lines = [drawLine([], pending)]

  while (pending.length > 0) {
    let nextPosition = Infinity
    const firstThatDoesNotFit = pending.findIndex(({ position, text }) => {
      const fits = position + text.length < nextPosition
      nextPosition = position
      return !fits
    })
    const printed = firstThatDoesNotFit === -1 ? pending : pending.slice(0, firstThatDoesNotFit)
    pending = pending.slice(printed.length)
    lines.push(drawLine(printed, pending))
  }
  return lines
}

function drawLine(printed: PositionedValue[], pending: PositionedValue[]): string {
  const bars = pending.map(({ position }) => ({ position, text: '|' }))
  return [...printed, ...bars]
    .sort((a, b) => a.position - b.position)
    .reduce((line, { position, text }) => (position < line.length ? line : line.padEnd(position) + text), '')
}

function describeComparison({ comparison }: AssertionMeta, ctx: Context): string[] {
  const relation = comparison && RELATIONS[comparison.operator]
  if (!relation) return []

  const width = Math.max('expected'.length, relation.length)
  return [
    `${INDENT}${'expected'.padStart(width)}: ${show(comparison.left, ctx)}`,
    `${INDENT}${relation.padStart(width)}: ${show(comparison.right, ctx)}`,
  ]
}

function show(evaluate: Evaluate, ctx: Context): string {
  try {
    return inspect(evaluate.call(ctx, ctx), { depth: 3 }).replace(/\n/g, '\\n')
  } catch (error) {
    return `[threw ${error instanceof Error ? error.message : String(error)}]`
  }
}
