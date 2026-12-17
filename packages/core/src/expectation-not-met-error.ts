export class ExpectationNotMetError extends Error {
  override name = 'ExpectationNotMetError'

  constructor(message: string) {
    super('Expect truthy value but got false: ' + message)
  }
}
