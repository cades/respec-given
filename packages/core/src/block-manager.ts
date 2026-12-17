import type { AssertionMeta } from './assertion-meta.ts'
import type { Action, Context, Expectation } from './types.ts'

export interface ExpectationClause {
  keyword: string
  fn: Expectation<Context>
  meta: AssertionMeta | undefined
}

export type Preparation = (ctx: Context) => unknown

export interface Block<Suite> {
  suite: Suite
  givens: Preparation[]
  whens: Preparation[]
  thens: ExpectationClause[]
  invariants: ExpectationClause[]
  ands: ExpectationClause[]
  cleanups: Action<Context>[]
}

export function createBlock<Suite>(suite: Suite): Block<Suite> {
  return { suite, givens: [], whens: [], thens: [], invariants: [], ands: [], cleanups: [] }
}

/** Gives access to what is declared in the suites around the current position, outermost first. */
export class BlockManager<Suite> {
  readonly #enclosingBlocks: () => readonly Block<Suite>[]

  constructor(enclosingBlocks: () => readonly Block<Suite>[]) {
    this.#enclosingBlocks = enclosingBlocks
  }

  get current(): Block<Suite> {
    return this.#enclosingBlocks().at(-1)!
  }

  allGivens(): Preparation[] {
    return this.#enclosingBlocks().flatMap((block) => block.givens)
  }

  allWhens(): Preparation[] {
    return this.#enclosingBlocks().flatMap((block) => block.whens)
  }

  allInvariants(): ExpectationClause[] {
    return this.#enclosingBlocks().flatMap((block) => block.invariants)
  }

  /** Last declared first. Includes the cleanups that are declared after this call. */
  trackCleanups(): () => Action<Context>[] {
    const enclosingBlocks = [...this.#enclosingBlocks()]
    return () => enclosingBlocks.flatMap((block) => block.cleanups).reverse()
  }
}
