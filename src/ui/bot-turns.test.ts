import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createRandom } from '../bots'
import { startGame } from '../rules'
import { settings } from '../settings'
import { letBotsPlay } from './bot-turns'
import { createGame } from './game'
import type { Player } from './game'

const PAUSE = settings.botPause

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** A game in which the bots play, with a list of its events. */
function start(white: Player, black: Player, fen?: string) {
  const game = createGame(startGame(fen), { white, black })
  const events: string[] = []
  game.onEvent((event) => events.push(event))
  letBotsPlay(game, createRandom(1))
  return { game, events }
}

test('a bot moves once, when the pause is over', () => {
  const { game, events } = start('person', 'random')
  vi.advanceTimersByTime(PAUSE * 3)
  expect(events).toEqual([])
  game.play({ from: 'e2', to: 'e4' })
  const before = game.state
  vi.advanceTimersByTime(PAUSE - 1)
  expect(game.state).toBe(before)
  vi.advanceTimersByTime(1)
  expect(game.state.turn).toBe('white')
  expect(game.lastBotTurn?.bot).toBe('random')
  expect(game.lastBotTurn?.before).toBe(before)
  expect(game.lastBotTurn?.choice.options).toHaveLength(20)
  vi.advanceTimersByTime(PAUSE * 3)
  expect(events).toHaveLength(2)
})

test('two bots play a whole game, and stop when it ends', () => {
  const { game, events } = start('random', 'greedy')
  vi.runAllTimers()
  expect(game.state.result).not.toBeNull()
  expect(events.at(-1)).toBe('game-end')
  expect(events.filter((event) => event === 'game-end')).toHaveLength(1)
})

test('the bot that is chosen at the end of the pause moves, without a longer pause', () => {
  const { game } = start('random', 'person')
  vi.advanceTimersByTime(PAUSE - 1)
  game.setPlayer('white', 'greedy')
  vi.advanceTimersByTime(1)
  expect(game.lastBotTurn?.bot).toBe('greedy')
})

test('a person can take over during the pause, and hand over again', () => {
  const { game, events } = start('random', 'person')
  game.setPlayer('white', 'person')
  vi.advanceTimersByTime(PAUSE * 3)
  expect(events).toEqual(['new-player'])
  game.setPlayer('white', 'greedy')
  vi.advanceTimersByTime(PAUSE)
  expect(events).toHaveLength(3)
  expect(game.state.turn).toBe('black')
})

test('a new game gives a bot with White a whole new pause', () => {
  const { game, events } = start('random', 'person')
  vi.advanceTimersByTime(PAUSE - 1)
  game.startAgain()
  vi.advanceTimersByTime(PAUSE - 1)
  expect(events).toEqual(['new-game'])
  vi.advanceTimersByTime(1)
  expect(events).toHaveLength(2)
})
