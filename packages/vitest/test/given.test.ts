import * as clauses from 'respec-given-vitest'
import { describe, it } from 'vitest'
import { defineSharedSpecs } from '../../../specs/index.ts'
import { defineTypedSpecs, type Variables } from '../../../specs/typed-context.spec.ts'

defineSharedSpecs({ describe, context: describe, xdescribe: describe.skip, it, ...clauses })

defineTypedSpecs({ describe, context: describe, ...clauses.given<Variables>() })
