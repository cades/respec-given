import Lab from '@hapi/lab'
import respecGivenLab from 'respec-given-lab'
import { defineSharedSpecs } from '../../../specs/index.ts'
import { defineTypedSpecs, type Variables } from '../../../specs/typed-context.spec.ts'

export const lab = Lab.script()

defineSharedSpecs(respecGivenLab(lab))
defineSharedSpecs(respecGivenLab(lab, { inlineSuite: true }))
defineTypedSpecs(respecGivenLab<Variables>(lab))
