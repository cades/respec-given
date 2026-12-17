import type { Core } from 'respec-given-core'

type Describe = Core['describe'] & { skip: Core['describe'] }

/** What every adapter offers its users. */
export interface Dsl extends Omit<Core, 'describe'> {
  describe: Describe
  context: Describe
}
