import { defineSharedSpecs } from '../../../specs/index.ts'

defineSharedSpecs({
  describe, context, xdescribe, it,
  Given, GivenI, Let, LetI, When, Then, ThenError, ThenFail, Invariant, And, Cleanup, Failure,
})
