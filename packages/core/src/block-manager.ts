import type { AssertionMeta } from './assertion-meta.ts'
import type { Action, Context, Expectation } from './types.ts'

export interface ExpectationClause {
  keyword: string
  fn: Expectation<Context>
  meta: AssertionMeta | undefined
}

export type Preparation = (ctx: Context) => unknown

interface Block<Suite> {
  suite: Suite
  givens: Preparation[]
  whens: Preparation[]
  thens: ExpectationClause[]
  invariants: ExpectationClause[]
  ands: ExpectationClause[]
  cleanups: Action<Context>[]
}

/** Tracks the nested suites being declared, outermost first. */
export class BlockManager<Suite> {
  readonly #blocks: Block<Suite>[] = []

  constructor(rootSuite: Suite) {
    this.enter(rootSuite)
  }

  get current(): Block<Suite> {
    return this.#blocks[this.#blocks.length - 1]!
  }

  enter(suite: Suite): void {
    this.#blocks.push({ suite, givens: [], whens: [], thens: [], invariants: [], ands: [], cleanups: [] })
  }

  exit(): void {
    this.#blocks.pop()
  }

  allGivens(): Preparation[] {
    return this.#blocks.flatMap((block) => block.givens)
  }

  allWhens(): Preparation[] {
    return this.#blocks.flatMap((block) => block.whens)
  }

  allInvariants(): ExpectationClause[] {
    return this.#blocks.flatMap((block) => block.invariants)
  }

  /** Last declared first. Includes the cleanups that are declared after this call. */
  trackCleanups(): () => Action<Context>[] {
    const enclosingBlocks = [...this.#blocks]
    return () => enclosingBlocks.flatMap((block) => block.cleanups).reverse()
  }
}
