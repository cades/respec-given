/** Holds the variables that `Given` and `When` define. Passed to every clause as `$`. */
export interface Context {
  [name: string]: any
}

export type Done<V = unknown> = (error?: unknown, result?: V) => void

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

/** Computes a variable when it is first used, so there is no waiting for a promise or a callback. */
export type LazyValue<C, V> = (this: C, $: C) => V

interface ObservableLike {
  subscribe(observer: any): unknown
}

/** Computes a variable before the test continues. Returns nothing when it passes the value to `done`. */
export type ImmediateValue<C, V> = (
  this: C,
  $: C,
  done: Done<V>
) => V | PromiseLike<V> | Generator<unknown, V, any> | ObservableLike | void

export interface DeclareTypedLazyVariable<C extends object> {
  (fn: Action<C>): void
  <K extends keyof C & string>(name: K, fn: LazyValue<C, C[K]>): void
  (variables: { [K in keyof C & string]?: LazyValue<C, C[K]> }): void
}

export interface DeclareTypedImmediateVariable<C extends object> {
  (fn: Action<C>): void
  <K extends keyof C & string>(name: K, fn: ImmediateValue<C, C[K]>): void
  (variables: { [K in keyof C & string]?: ImmediateValue<C, C[K]> }): void
}

export type DeclareTypedExpectation<C extends object> = (fn: Expectation<C>) => void

export interface DeclareTypedTest<C extends object> {
  (fn: Expectation<C>): void
  (label: string, fn: Expectation<C>): void
}

export interface DeclareTypedSkippableTest<C extends object> extends DeclareTypedTest<C> {
  skip: DeclareTypedTest<C>
}

/** The clauses of a test file that declares once, as `C`, which variables `$` holds. */
export interface TypedClauses<C extends object> {
  Given: DeclareTypedLazyVariable<C>
  GivenI: DeclareTypedImmediateVariable<C>
  Let: DeclareTypedLazyVariable<C>
  LetI: DeclareTypedImmediateVariable<C>
  When: DeclareTypedImmediateVariable<C>
  Then: DeclareTypedSkippableTest<C>
  ThenError: DeclareTypedTest<C>
  ThenFail: DeclareTypedTest<C>
  Invariant: DeclareTypedExpectation<C>
  And: DeclareTypedExpectation<C>
  Cleanup: (fn: Action<C>) => void
  Failure: MatchFailure
}

export type DefineSuite = (this: any) => void

export type TestFunction = (this: any, ...args: any[]) => unknown

export interface Core extends GivenClauses {
  describe(title: string, define: DefineSuite): void
  xdescribe(title: string, define: DefineSuite): void
  it(title: string, test?: TestFunction): void
}

export interface TestCallbacks<Suite> {
  /** `test` returns a promise for `Then` clauses, and is passed through unchanged for `it`. */
  addTestCallback(suite: Suite, label: string, test: TestFunction | undefined): void
  addSkippedTestCallback(suite: Suite, label: string): void
}

/** Connects the core to a test framework. */
export interface CoreOptions<Suite> extends TestCallbacks<Suite> {
  rootSuite: Suite
  addSuiteCallback(parent: Suite, title: string): Suite
  addSkippedSuiteCallback(parent: Suite, title: string): Suite
}

/** Adds the clauses to a test framework that keeps its own `describe` and `it`. */
export interface ClausesOptions<Suite extends object> {
  /** The suites whose callbacks are running now, from the test file itself to the innermost `describe`. */
  enclosingSuites(): Suite[]
  addTestCallback(suite: Suite, label: string, test: () => Promise<void>): void
  addSkippedTestCallback(suite: Suite, label: string): void
}
