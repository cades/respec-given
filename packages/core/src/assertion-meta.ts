import type { Context } from './types.ts'

export type Evaluate = (this: Context, $: Context) => unknown

/** What the natural assertion transform passes to a clause, next to the function it was given. */
export interface AssertionMeta {
  /** The asserted expression, on one line. */
  source: string
  location: string
  /** `position` is the column in `source` under which the value is printed. */
  evaluators: { position: number; evaluate: Evaluate }[]
  comparison?: { operator: string; left: Evaluate; right: Evaluate }
}

export function isAssertionMeta(value: unknown): value is AssertionMeta {
  return typeof value === 'object' && value !== null && 'evaluators' in value && 'location' in value
}
