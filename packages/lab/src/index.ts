import { createCore, type Core, type DefineSuite, type GivenClauses, type TestFunction, type TypedClauses } from 'respec-given-core'

type Options = Record<string, unknown>

interface Declare {
  (title: string, options: any, fn: any): void
  skip(title: string, options: any, fn: any): void
}

/** The part of a lab script that is used here. */
export interface LabScript {
  experiment: Declare
  test: Declare
}

export interface RespecGivenLabOptions {
  /** Adds every test to the enclosing experiment, with the suite titles in its label. */
  inlineSuite?: boolean
}

export interface DescribeSuite {
  (title: string, define: DefineSuite): void
  (title: string, options: Options, define: DefineSuite): void
}

export interface DeclareLabTest {
  (title: string, test: TestFunction): void
  (title: string, options: Options, test: TestFunction): void
}

export interface LabSuites {
  describe: DescribeSuite & { skip: DescribeSuite }
  context: DescribeSuite & { skip: DescribeSuite }
  xdescribe: DescribeSuite
  xcontext: DescribeSuite
  it: DeclareLabTest & { skip: DeclareLabTest }
  specify: DeclareLabTest & { skip: DeclareLabTest }
  xit: DeclareLabTest
}

export interface RespecGivenLab extends LabSuites, GivenClauses {}

/** For a test file that declares once, as `C`, which variables `$` holds. */
export interface TypedRespecGivenLab<C extends object> extends LabSuites, TypedClauses<C> {}

function respecGivenLab(lab: LabScript, options?: RespecGivenLabOptions): RespecGivenLab
function respecGivenLab<C extends object>(lab: LabScript, options?: RespecGivenLabOptions): TypedRespecGivenLab<C>
function respecGivenLab(
  lab: LabScript,
  { inlineSuite = false }: RespecGivenLabOptions = {}
): RespecGivenLab | TypedRespecGivenLab<any> {
  const titles: string[] = []
  let skippedSuites = 0

  function addTest(label: string, options: Options, test: TestFunction | undefined, skip = false): void {
    const title = inlineSuite ? [...titles, label].join(' ') : label
    const declare = skip || skippedSuites > 0 ? lab.test.skip : lab.test
    declare(title, options, test ?? (() => {}))
  }

  const ignoreSuite = (): void => {}
  const core: Core = createCore<void>({
    rootSuite: undefined,
    addSuiteCallback: ignoreSuite,
    addSkippedSuiteCallback: ignoreSuite,
    addTestCallback: (_suite, label, test) => addTest(label, {}, test),
    addSkippedTestCallback: (_suite, label) => addTest(label, {}, undefined, true),
  })

  const describe: DescribeSuite = (title: string, ...args: [DefineSuite] | [Options, DefineSuite]) => {
    const [options, define] = withOptions(args)
    const defineSuite = (): void => core.describe(title, define)

    titles.push(title)
    try {
      if (inlineSuite) defineSuite()
      else lab.experiment(title, options, defineSuite)
    } finally {
      titles.pop()
    }
  }

  const xdescribe: DescribeSuite = (title: string, ...args: [DefineSuite] | [Options, DefineSuite]) => {
    skippedSuites++
    try {
      describe(title, ...withOptions(args))
    } finally {
      skippedSuites--
    }
  }

  const it: DeclareLabTest = (title: string, ...args: [TestFunction] | [Options, TestFunction]) =>
    addTest(title, ...withOptions(args))

  const xit: DeclareLabTest = (title: string, ...args: [TestFunction] | [Options, TestFunction]) =>
    addTest(title, ...withOptions(args), true)

  const { describe: _describe, xdescribe: _xdescribe, it: _it, ...clauses } = core
  const describeSuite = Object.assign(describe, { skip: xdescribe })
  const declareTest = Object.assign(it, { skip: xit })

  return {
    ...clauses,
    describe: describeSuite,
    context: describeSuite,
    xdescribe,
    xcontext: xdescribe,
    it: declareTest,
    specify: declareTest,
    xit,
  }
}

function withOptions<Fn>(args: [Fn] | [Options, Fn]): [Options, Fn] {
  return args.length === 1 ? [{}, args[0]] : args
}

export type * from 'respec-given-core'
// `module.exports` is what `require('respec-given-lab')` returns.
export { respecGivenLab as default, respecGivenLab as 'module.exports' }
