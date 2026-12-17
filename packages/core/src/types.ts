/** Holds the variables that `Given` and `When` define. Passed to every clause as `$`. */
export interface Context {
  [name: string]: any
}

export type Done = (error?: unknown, result?: unknown) => void

/** Anything, but spelled out so that TypeScript can infer the type of `yield` in a generator. */
type ActionResult = Generator<unknown, unknown, any> | {} | null | undefined | void

/** May finish synchronously, or through `done`, a promise, a generator or an observable. */
export type Action<C> = (this: C, $: C, done: Done) => ActionResult

/** Fails when it throws, rejects or returns `false`. */
export type Expectation<C> = (this: C, $: C) => unknown

export interface DeclareVariable {
  <C extends object = Context>(fn: Action<C>): void
  <C extends object = Context>(name: string, fn: Action<C>): void
  <C extends object = Context>(variables: Record<string, Action<C>>): void
}

export interface DeclareExpectation {
  <C extends object = Context>(fn: Expectation<C>): void
}

export interface DeclareTest {
  <C extends object = Context>(fn: Expectation<C>): void
  <C extends object = Context>(label: string, fn: Expectation<C>): void
}

export interface DeclareSkippableTest extends DeclareTest {
  skip: DeclareTest
}

export interface FailureMatcher {
  matches(error: unknown): void
}

export type ErrorClass = abstract new (...args: any[]) => unknown

export interface MatchFailure {
  (type: ErrorClass, message?: string | RegExp): FailureMatcher
  (message: string | RegExp): FailureMatcher
}

export interface GivenClauses {
  Given: DeclareVariable
  GivenI: DeclareVariable
  Let: DeclareVariable
  LetI: DeclareVariable
  When: DeclareVariable
  Then: DeclareSkippableTest
  ThenError: DeclareTest
  ThenFail: DeclareTest
  Invariant: DeclareExpectation
  And: DeclareExpectation
  Cleanup: <C extends object = Context>(fn: Action<C>) => void
  Failure: MatchFailure
}

export type DefineSuite = (this: any) => void

export type TestFunction = (this: any, ...args: any[]) => unknown

export interface Core extends GivenClauses {
  describe(title: string, define: DefineSuite): void
  xdescribe(title: string, define: DefineSuite): void
  it(title: string, test?: TestFunction): void
}

/** Connects the core to a test framework. */
export interface CoreOptions<Suite> {
  rootSuite: Suite
  addSuiteCallback(parent: Suite, title: string): Suite
  addSkippedSuiteCallback(parent: Suite, title: string): Suite
  /** `test` returns a promise for `Then` clauses, and is passed through unchanged for `it`. */
  addTestCallback(suite: Suite, label: string, test: TestFunction | undefined): void
  addSkippedTestCallback(suite: Suite, label: string): void
}
