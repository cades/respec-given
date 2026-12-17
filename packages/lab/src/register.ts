import { explainAssertionsIn } from 'respec-given-core/loader'

explainAssertionsIn((_filepath, source) => /(['"])respec-given-lab\1/.test(source))
