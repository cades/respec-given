import { relative } from 'node:path'
import { transform } from 'respec-given-core/transform'

interface TestProject {
  matchesTestGlob(filepath: string): boolean
}

export interface RespecGivenPlugin {
  name: string
  enforce: 'pre'
  configureVitest(context: { project: TestProject }): void
  transform(source: string, id: string): string | undefined
}

/** Vite plugin that lets natural assertions explain their failures. */
export default function respecGiven(): RespecGivenPlugin {
  const projects: TestProject[] = []

  function isTest(filepath: string, source: string): boolean {
    if (filepath.includes('/node_modules/')) return false
    return /(['"])respec-given-vitest\1/.test(source) || projects.some((project) => project.matchesTestGlob(filepath))
  }

  return {
    name: 'respec-given',
    enforce: 'pre',
    configureVitest: ({ project }) => void projects.push(project),
    transform(source, id) {
      const filepath = id.replace(/\?.*/, '')
      if (isTest(filepath, source)) return transform(source, relative(process.cwd(), filepath).replaceAll('\\', '/'))
    },
  }
}
