export class Stack<T> {
  readonly #items: T[]

  constructor(initialContents: T[] = []) {
    this.#items = [...initialContents]
  }

  push(item: T): void {
    this.#items.push(item)
  }

  pop(): T | undefined {
    return this.#items.pop()
  }

  top(): T | undefined {
    return this.#items.at(-1)
  }

  depth(): number {
    return this.#items.length
  }

  empty(): boolean {
    return this.#items.length === 0
  }
}
