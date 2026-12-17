import type { GivenClauses } from 'respec-given-core'

declare global {
  var Given: GivenClauses['Given']
  var GivenI: GivenClauses['GivenI']
  var Let: GivenClauses['Let']
  var LetI: GivenClauses['LetI']
  var When: GivenClauses['When']
  var Then: GivenClauses['Then']
  var ThenError: GivenClauses['ThenError']
  var ThenFail: GivenClauses['ThenFail']
  var Invariant: GivenClauses['Invariant']
  var And: GivenClauses['And']
  var Cleanup: GivenClauses['Cleanup']
  var Failure: GivenClauses['Failure']
}
