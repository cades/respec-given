import respecGiven from './index.ts'

const { Mocha } = globalThis as unknown as { Mocha: { interfaces: Record<string, unknown> } }

Mocha.interfaces['respec-given'] = respecGiven
