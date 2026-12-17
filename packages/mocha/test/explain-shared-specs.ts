import { explainAssertionsIn } from 'respec-given-core/loader'

explainAssertionsIn((filepath) => /[\\/]specs[\\/]/.test(filepath))
