import assert from 'node:assert/strict'
import type { Dsl } from './dsl.ts'

interface Cart {
  items: { price: number; discount?: { percent: number } }[]
  total: number
}

export default ({ describe, context, Given, When, Then, And, ThenError, ThenFail }: Dsl) => {
  describe('modern syntax', () => {
    Given('items', () => [{ price: 100 }, { price: 50, discount: { percent: 10 } }])

    context('optional chaining and nullish coalescing', () => {
      Then($ => ($.items[0].discount?.percent ?? 0) === 0)
      And($ => $.items[1]?.discount.percent === 10)
    })

    context('spread and destructuring', () => {
      Then(({ items }) => [...items, 1].length === 3)
      And($ => ({ ...$.items[0] }).price === 100)
    })

    context('nested functions', () => {
      Then($ => $.items.every((item: { price: number }) => item.price > 0))
    })

    context('async functions', () => {
      When('total', async $ => {
        const { items } = await $
        return items.reduce((sum: number, { price }: { price: number }) => sum + price, 0)
      })
      Then($ => $.total === 150)
    })

    context('typed context', () => {
      When('total', ($: Cart) => $.items.reduce((sum, { price }) => sum + price, 0))
      Then(($: Cart) => $.total as number === 150)
      And<Cart>($ => $.items[0]!.price === 100)
    })

    context('`this` instead of `$`', () => {
      When('total', function () { return this.items.length })
      Then(function () { return this.total === 2 })
    })
  })

  describe('Then that returns a promise', () => {
    ThenFail(async () => false)
    ThenError(() => Promise.reject(new Error('oops!')))
    ThenError(async () => assert.equal(1, 2))
  })
}
