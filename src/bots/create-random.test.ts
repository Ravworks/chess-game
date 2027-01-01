import { expect, test } from 'vitest'
import { createRandom } from '.'

function numbers(seed: number, count: number): number[] {
  const random = createRandom(seed)
  return Array.from({ length: count }, () => random())
}

test('gives the same numbers for the same seed, and others for another', () => {
  expect(numbers(7, 100)).toEqual(numbers(7, 100))
  const firstNumbers = [0, 1, 2, 7, 4294967295].map((seed) => numbers(seed, 1)[0])
  expect(new Set(firstNumbers).size).toBe(5)
})

test('two that are used in turn do not disturb each other', () => {
  const [a, b] = [createRandom(7), createRandom(7)]
  expect([a(), b(), a(), b()]).toEqual(
    [0, 0, 1, 1].map((index) => numbers(7, 2)[index]),
  )
})

test('spreads its numbers evenly from 0 up to but not including 1', () => {
  const counts = Array<number>(10).fill(0)
  for (const number of numbers(1, 100_000)) {
    expect(number >= 0 && number < 1).toBe(true)
    counts[Math.floor(number * 10)]!++
  }
  for (const count of counts) {
    expect(count).toBeGreaterThan(9_500)
    expect(count).toBeLessThan(10_500)
  }
})
