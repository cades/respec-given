import type { Dsl } from './dsl.ts'

export default ({ describe, context, it, xdescribe, Given, Then, And }: Dsl) => {
  describe('skipping', () => {
    const executed: string[] = []

    xdescribe('xdescribe', () => {
      Then(() => executed.push('xdescribe'))
      it('it in xdescribe', () => { executed.push('it') })
    })

    describe.skip('describe.skip', () => {
      context('nested', () => {
        Then(() => executed.push('describe.skip'))
      })
    })

    context('Then.skip', () => {
      Then.skip(() => executed.push('Then.skip'))
      And(() => executed.push('And'))
    })

    context('nothing above is executed', () => {
      Given('executed', () => executed)
      Then($ => $.executed.length === 0)
    })
  })
}
