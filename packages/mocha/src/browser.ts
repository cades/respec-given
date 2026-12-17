import { defineInterface } from './interface.ts'

const { Mocha } = globalThis as unknown as { Mocha: { interfaces: Record<string, unknown> } }

Mocha.interfaces['respec-given'] = defineInterface
