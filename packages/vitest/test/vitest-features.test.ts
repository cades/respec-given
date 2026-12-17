import { setTimeout } from 'node:timers/promises'
import { And, Cleanup, Given, Then, When } from 'respec-given-vitest'
import { afterEach, beforeEach, describe, expect } from 'vitest'

Given('outermost', () => 'outermost')
Then('outside of any describe', $ => $.outermost === 'outermost')

describe('hooks', () => {
  const events: string[] = []

  describe('of a suite', () => {
    beforeEach(() => { events.push('beforeEach') })
    afterEach(() => { events.push('afterEach') })
    When(() => events.push('When'))
    Then(() => events.push('Then'))
    Cleanup(() => events.push('Cleanup'))
  })

  describe('only run for that suite', () => {
    Then(() => events.join() === 'beforeEach,When,Then,Cleanup,afterEach')
  })
})

describe.each([{ a: 1, b: 2, sum: 3 }, { a: 2, b: 3, sum: 5 }])('describe.each: $a + $b', ({ a, b, sum }) => {
  When('result', () => a + b)
  Then($ => $.result === sum)
})

describe('an async suite', async () => {
  Given('before', () => 1)
  await setTimeout(1)
  Given('after', () => 2)
  Then($ => $.before + $.after === 3)
})

describe.concurrent('tests that run at the same time', () => {
  describe.each([1, 2, 3])('%i', (id) => {
    Given('id', () => id)
    When('result', async $ => { await setTimeout(10 - id * 3); return $.id })
    Then($ => $.result === id)
  })
})

describe('retries', { retry: 1 }, () => {
  const contexts = new Set<object>()
  Then('with a new $', $ => contexts.add($).size === 2)
})

describe('expect', () => {
  Given('value', () => ({ a: 1 }))
  Then($ => { expect($.value).toEqual({ a: 1 }) })
  And($ => { expect($.value).toHaveProperty('a') })
})

describe('sibling suites', () => {
  describe('first', () => {
    Given('sibling', () => 1)
    Then($ => $.sibling === 1)
  })

  describe('second', () => {
    Then($ => !('sibling' in $))
  })
})

describe('a Given after an inner suite', () => {
  describe('inner', () => {
    Then('applies to it, like a beforeEach would', $ => $.declaredLater === true)
  })

  Given('declaredLater', () => true)
})
