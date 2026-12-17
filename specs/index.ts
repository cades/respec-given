import and from './and.spec.ts'
import cleanup from './cleanup.spec.ts'
import type { Dsl } from './dsl.ts'
import fail from './fail.spec.ts'
import failure from './failure.spec.ts'
import given from './given.spec.ts'
import immediateGiven from './immediate-given.spec.ts'
import invariant from './invariant.spec.ts'
import jsRequirement from './js-requirement.spec.ts'
import letSpec from './let.spec.ts'
import modernSyntax from './modern-syntax.spec.ts'
import naturalAssertion from './natural-assertion.spec.ts'
import skip from './skip.spec.ts'
import then from './then.spec.ts'
import when from './when.spec.ts'

/** The behavior that all adapters share. */
export function defineSharedSpecs(dsl: Dsl): void {
  for (const define of [
    and,
    cleanup,
    fail,
    failure,
    given,
    immediateGiven,
    invariant,
    jsRequirement,
    letSpec,
    modernSyntax,
    naturalAssertion,
    skip,
    then,
    when,
  ])
    define(dsl)
}
