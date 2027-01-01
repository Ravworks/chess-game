import { expect, test } from 'vitest'
import { readAddress } from './address'
import { bots, createRandom } from './bots'
import { startGame } from './rules'

test('without values: the official start, against Random, by real chance', () => {
  const { start, opponent, random } = readAddress('')
  expect(start).toEqual(startGame())
  expect(opponent).toBe('random')
  expect(random).toBe(Math.random)
})

test('the opponent is any of the bots, or none', () => {
  for (const { name } of bots) {
    expect(readAddress(`?opponent=${name}`).opponent).toBe(name)
  }
  expect(readAddress('?opponent=none').opponent).toBe('person')
})

test.each(['', 'Random', 'person', 'stockfish', ' random'])(
  'the opponent "%s" is an error',
  (value) => {
    const search = `?${new URLSearchParams({ opponent: value })}`
    expect(() => readAddress(search)).toThrow('Invalid opponent')
  },
)

test.each([0, 7, 4294967295])('the seed %i gives its own numbers', (seed) => {
  const { random } = readAddress(`?seed=${seed}`)
  const expected = createRandom(seed)
  for (let i = 0; i < 5; i++) expect(random()).toBe(expected())
})

test.each(['', '-1', '1.5', '4294967296', '1e3', '0x10', ' 7', 'seven', 'NaN'])(
  'the seed "%s" is an error',
  (value) => {
    const search = `?${new URLSearchParams({ seed: value })}`
    expect(() => readAddress(search)).toThrow('Invalid seed')
  },
)

test('all values can be combined', () => {
  const fen = '4k3/8/8/8/8/8/8/R3K3 b - - 0 1'
  const values = new URLSearchParams({ position: fen, opponent: 'greedy', seed: '7' })
  const { start, opponent, random } = readAddress(`?${values}`)
  expect(start).toEqual(startGame(fen))
  expect(opponent).toBe('greedy')
  expect(random()).toBe(createRandom(7)())
})
