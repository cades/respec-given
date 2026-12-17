import type { ErrorClass, FailureMatcher, MatchFailure } from './types.ts'

export const Failure: MatchFailure = (...args: (ErrorClass | string | RegExp | undefined)[]): FailureMatcher => {
  const type = args.find((arg) => typeof arg === 'function')
  const pattern = args.find((arg) => typeof arg === 'string' || arg instanceof RegExp)

  return {
    matches(error) {
      if (!type && pattern === undefined)
        throw new Error('neither a constructor function nor a pattern is provided to Failure()')
      if (type && !(error instanceof type))
        throw new Error(`object is not an instance of ${type.name}`)
      if (pattern !== undefined && !messageOf(error).match(pattern))
        throw new Error(
          `error message not match.\n        pattern: ${pattern}\n        message: ${messageOf(error)}`
        )
    },
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String((error as { message?: unknown } | null)?.message)
}
