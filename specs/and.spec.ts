import assert from 'node:assert/strict'
import type { Dsl } from './dsl.ts'

export default ({ describe, context, it, Given, Then, And }: Dsl) => {
  describe("And(fn)", () => {

    Given('info', () => [])

    describe("And is called after Then", () => {
      Then($ => $.info.push("T"))
      And($ => $.info.push("A"))
      And($ => assert.deepEqual(["T", "A"], $.info))
    })

    describe("And is called only once with multiple Thens", () => {
      Then($ => $.info.push("T"))
      Then($ => $.info.push("T2"))
      And($ => $.info.toString() === "T" || $.info.toString() === "T2")
    })

    describe("Inherited Ands are not run", () => {
      Then($ => $.info.push("T-OUTER"))
      And($ => $.info.push("A-OUTER"))
      And($ => assert.deepEqual($.info, ["T-OUTER", "A-OUTER"]))

      context("inner", () => {
        Then($ => $.info.push("T-INNER"))
        And($ => $.info.push("A-INNER"))
        And($ => assert.deepEqual($.info, ["T-INNER", "A-INNER"]))
      })
    })

    describe("Ands require a Then", () => {
      let message: string | null = null
      try {
        And(() => {})
      } catch (e: any) {
        message = e.message
      }

      it("defines a message", () => {
        assert.match(message!, /and.*without.*then/i)
      })
    })
  })
}
