import { given } from 'respec-given'
import { defineSharedSpecs } from '../../../specs/index.ts'
import { defineTypedSpecs, type Variables } from '../../../specs/typed-context.spec.ts'

defineSharedSpecs({
  describe, context, xdescribe, it,
  Given, GivenI, Let, LetI, When, Then, ThenError, ThenFail, Invariant, And, Cleanup, Failure,
})

defineTypedSpecs({ describe, context, ...given<Variables>() })
