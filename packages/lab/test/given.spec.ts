import Lab from '@hapi/lab'
import respecGivenLab from 'respec-given-lab'
import { defineSharedSpecs } from '../../../specs/index.ts'

export const lab = Lab.script()

defineSharedSpecs(respecGivenLab(lab))
defineSharedSpecs(respecGivenLab(lab, { inlineSuite: true }))
