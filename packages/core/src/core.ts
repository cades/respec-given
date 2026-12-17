import co from 'co'
import isObservable from 'is-observable'
import observableToPromise from 'observable-to-promise'
import { isAssertionMeta } from './assertion-meta.ts'
import { BlockManager, createBlock, type Block, type ExpectationClause, type Preparation } from './block-manager.ts'
import { describeClause } from './describe-clause.ts'
import { ExpectationNotMetError } from './expectation-not-met-error.ts'
import { Failure } from './matchers.ts'
import { createNaturalAssertionError } from './natural-assertion-error.ts'
import type {
  Action,
  ClausesOptions,
  Context,
  Core,
  CoreOptions,
  DeclareTest,
  DeclareVariable,
  DefineSuite,
  Expectation,
  GivenClauses,
  TestCallbacks,
} from './types.ts'

/** For a test framework without a `describe` of its own, or with one that runs its callback right away. */
export function createCore<Suite>(options: CoreOptions<Suite>): Core {
  const enclosingBlocks = [createBlock(options.rootSuite)]
  const blocks = new BlockManager(() => enclosingBlocks)

  function describe(title: string, define: DefineSuite): void {
    if (typeof define !== 'function') throw new Error('Correct usage: describe(title, fn). fn must be a function.')
    defineSuite(options.addSuiteCallback(blocks.current.suite, title), define)
  }

  function xdescribe(title: string, define: DefineSuite): void {
    defineSuite(options.addSkippedSuiteCallback(blocks.current.suite, title), define)
  }

  function defineSuite(suite: Suite, define: DefineSuite): void {
    enclosingBlocks.push(createBlock(suite))
    try {
      define.call(suite)
    } finally {
      enclosingBlocks.pop()
    }
  }

  return {
    describe,
    xdescribe,
    it: (title, test) => options.addTestCallback(blocks.current.suite, title, test),
    ...defineClauses(blocks, options),
  }
}

/** For a test framework whose own `describe` is used, and that can tell which suites are being defined. */
export function createClauses<Suite extends object>(options: ClausesOptions<Suite>): GivenClauses {
  const blockOfSuite = new WeakMap<Suite, Block<Suite>>()

  function blockOf(suite: Suite): Block<Suite> {
    const block = blockOfSuite.get(suite) ?? createBlock(suite)
    blockOfSuite.set(suite, block)
    return block
  }

  return defineClauses(new BlockManager(() => options.enclosingSuites().map(blockOf)), options)
}

function defineClauses<Suite>(blocks: BlockManager<Suite>, options: TestCallbacks<Suite>): GivenClauses {
  const declareGiven = (keyword: string): DeclareVariable =>
    variableDeclaration(keyword, (name, fn) => {
      blocks.current.givens.push(name === undefined ? runFor(keyword, fn) : defineLazily(name, fn))
    })

  const declareImmediateGiven = (keyword: string): DeclareVariable =>
    variableDeclaration(keyword, (name, fn) => {
      blocks.current.givens.push(name === undefined ? runFor(keyword, fn) : assignResult(keyword, name, fn))
    })

  const When = variableDeclaration('When', (name, fn) => {
    blocks.current.whens.push(name === undefined ? runFor('When', fn) : assignResultOrError(name, fn))
  })

  function declareThen(keyword: string, args: unknown[]): { label: string; run: () => Promise<void> } {
    const then = expectationClause(keyword, args)
    const label = args.find((arg) => typeof arg === 'string') ?? describeClause(keyword, then.fn, then.meta)
    const { thens, ands } = blocks.current
    const preparations = [...blocks.allGivens(), ...blocks.allWhens()]
    const invariants = blocks.allInvariants()
    const cleanups = blocks.trackCleanups()
    thens.push(then)

    async function run(): Promise<void> {
      const ctx = new ContextObject()
      try {
        for (const prepare of preparations) await prepare(ctx)
        // `ands` is read here because And clauses are declared after their Then.
        for (const clause of [...invariants, then, ...ands])
          if ((await clause.fn.call(ctx, ctx)) === false) throw createNaturalAssertionError(clause, label, ctx)
      } finally {
        for (const cleanup of cleanups()) await runAction(cleanup, ctx).catch(() => {})
      }
    }

    return { label, run }
  }

  const addThen: DeclareTest = (...args: unknown[]) => {
    const { label, run } = declareThen('Then', args)
    options.addTestCallback(blocks.current.suite, label, run)
  }

  const skipThen: DeclareTest = (...args: unknown[]) => {
    options.addSkippedTestCallback(blocks.current.suite, declareThen('Then', args).label)
  }

  const declareFailingThen =
    (keyword: string, verify: (error: unknown) => void): DeclareTest =>
    (...args: unknown[]) => {
      const { label, run } = declareThen(keyword, args)
      options.addTestCallback(blocks.current.suite, label, async () => {
        const failure = await run().then(
          () => undefined,
          (error: unknown) => ({ error })
        )
        if (!failure) throw new Error(`${keyword} expects a failure, but the expression succeeded`)
        verify(failure.error)
      })
    }

  return {
    Given: declareGiven('Given'),
    Let: declareGiven('Let'),
    GivenI: declareImmediateGiven('GivenI'),
    LetI: declareImmediateGiven('LetI'),
    When,
    Then: Object.assign(addThen, { skip: skipThen }),
    ThenError: declareFailingThen('ThenError', () => {}),
    ThenFail: declareFailingThen('ThenFail', (error) => {
      if (!(error instanceof ExpectationNotMetError))
        throw new Error(`ThenFail expects an ExpectationNotMetError, but got ${error}`, { cause: error })
    }),
    Invariant: (...args: unknown[]) => {
      blocks.current.invariants.push(expectationClause('Invariant', args))
    },
    And: (...args: unknown[]) => {
      if (blocks.current.thens.length === 0) throw new Error('cannot use And without Then')
      blocks.current.ands.push(expectationClause('And', args))
    },
    Cleanup: (fn) => {
      blocks.current.cleanups.push(fn as Action<Context>)
    },

    Failure,
  }
}

class ContextObject {}

function variableDeclaration(
  keyword: string,
  declare: (name: string | undefined, fn: Action<Context>) => void
): DeclareVariable {
  function declareChecked(name: string | undefined, fn: unknown): void {
    if (typeof fn !== 'function') throw new Error(`${keyword}: no function provided`)
    declare(name, fn as Action<Context>)
  }

  return (...args: unknown[]) => {
    const [first] = args
    if (typeof first === 'object' && first !== null) {
      for (const [name, fn] of Object.entries(first)) declareChecked(name, fn)
      return
    }
    declareChecked(
      args.find((arg) => typeof arg === 'string'),
      args.find((arg) => typeof arg === 'function')
    )
  }
}

function expectationClause(keyword: string, args: unknown[]): ExpectationClause {
  const fn = args.find((arg) => typeof arg === 'function')
  if (!fn) throw new Error(`${keyword}: no function provided`)
  return { keyword, fn: fn as Expectation<Context>, meta: args.find(isAssertionMeta) }
}

function defineLazily(name: string, fn: Action<Context>): Preparation {
  return (ctx) => {
    let evaluated = false
    let value: unknown

    Object.defineProperty(ctx, name, {
      configurable: true,
      get() {
        if (!evaluated) {
          evaluated = true
          value = (fn as Expectation<Context>).call(ctx, ctx)
        }
        return value
      },
      set(newValue) {
        evaluated = true
        value = newValue
      },
    })
  }
}

function runFor(keyword: string, fn: Action<Context>): Preparation {
  return (ctx) =>
    runAction(fn, ctx).catch((error) => {
      throw createPreparationError(keyword, fn, error)
    })
}

function assignResult(keyword: string, name: string, fn: Action<Context>): Preparation {
  const run = runFor(keyword, fn)
  return async (ctx) => {
    ctx[name] = await run(ctx)
  }
}

function assignResultOrError(name: string, fn: Action<Context>): Preparation {
  return async (ctx) => {
    ctx[name] = await runAction(fn, ctx).catch((error) => error)
  }
}

async function runAction(fn: Action<Context>, ctx: Context): Promise<unknown> {
  if (isGeneratorFunction(fn)) return co.wrap(fn).call(ctx, ctx)
  if (fn.length < 2) return unwrapObservable(await (fn as Expectation<Context>).call(ctx, ctx))
  return new Promise((resolve, reject) => {
    fn.call(ctx, ctx, (error, result) => (error ? reject(error) : resolve(unwrapObservable(result))))
  })
}

function unwrapObservable(value: unknown): unknown {
  return isObservable(value) ? observableToPromise(value) : value
}

function isGeneratorFunction(fn: Function): fn is (...args: any[]) => Generator {
  return Object.prototype.toString.call(fn) === '[object GeneratorFunction]'
}

function createPreparationError(keyword: string, fn: Function, reason: unknown): Error {
  const cause = reason instanceof Error ? reason : new Error(String(reason))
  const error = new Error(`Failing expression: ${describeClause(keyword, fn)}\n\n       Reason: ${cause.message}\n`, {
    cause,
  })
  if (cause.stack) error.stack = cause.stack
  return error
}
