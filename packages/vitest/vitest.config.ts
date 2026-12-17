import { transform } from 'respec-given-core/transform'
import respecGiven from 'respec-given-vitest/plugin'
import { defineConfig } from 'vitest/config'

const explainSharedSpecs = {
  name: 'explain-shared-specs',
  enforce: 'pre' as const,
  transform: (source: string, id: string) => (/[\\/]specs[\\/]/.test(id) ? transform(source, id) : undefined),
}

export default defineConfig({
  plugins: [respecGiven(), explainSharedSpecs],
  test: { include: ['test/*.test.ts'] },
})
