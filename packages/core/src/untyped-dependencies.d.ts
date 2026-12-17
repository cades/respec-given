declare module 'is-observable' {
  export default function isObservable(value: unknown): boolean
}

declare module 'observable-to-promise' {
  export default function observableToPromise(observable: unknown): Promise<unknown[]>
}
