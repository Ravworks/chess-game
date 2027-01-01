import { describe, expect, test } from 'vitest'
import { playMove, startGame } from '../rules'
import type { Move } from '../rules'
import { createGame } from './game'

/** A game, with a list of its events. */
function start(fen?: string) {
  const game = createGame(startGame(fen))
  const events: string[] = []
  game.onEvent((event) => events.push(event))
  return { game, events }
}

/** Turns 'e2e4' into a move. */
function move(text: string): Move {
  return { from: text.slice(0, 2), to: text.slice(2, 4) }
}

const MATE_IN_ONE = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1' // a1a8
const FIFTY_MOVES = '4k3/8/8/8/8/8/8/R3K3 w - - 100 80' // a draw can be claimed

describe('picking up and putting back', () => {
  test('selects a piece of the side to move', () => {
    const { game, events } = start()
    expect(game.selected).toBeNull()
    game.pickUp('e2')
    expect(game.selected).toBe('e2')
    expect(events).toEqual(['pick-up'])
  })

  test('another piece of the same side is one event', () => {
    const { game, events } = start()
    game.pickUp('e2')
    game.pickUp('g1')
    expect(game.selected).toBe('g1')
    expect(events).toEqual(['pick-up', 'pick-up'])
  })

  test('does nothing for the selected piece, other squares and the other side', () => {
    const { game, events } = start()
    game.pickUp('e2')
    for (const square of ['e2', 'e4', 'e7']) game.pickUp(square)
    expect(game.selected).toBe('e2')
    expect(events).toEqual(['pick-up'])
  })

  test('putting back gives an event only if something was selected', () => {
    const { game, events } = start()
    game.putBack()
    expect(events).toEqual([])
    game.pickUp('e2')
    game.putBack()
    game.putBack()
    expect(game.selected).toBeNull()
    expect(events).toEqual(['pick-up', 'put-back'])
  })
})

describe('a move gives one event, the most important', () => {
  test.each([
    ['move', undefined, 'e2e4'],
    ['move', 'r3k3/8/8/8/8/8/8/R3K2R w KQq - 0 1', 'e1c1'], // castling
    ['capture', '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5'],
    ['capture', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6'], // en passant
    ['check', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'],
    ['check', 'r3k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'], // also a capture
    ['game-end', MATE_IN_ONE, 'a1a8'], // also a check
    ['game-end', 'r5k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'], // and a capture
    ['game-end', '7k/8/8/8/8/8/5q2/6K1 w - - 0 1', 'g1f2'], // a draw, by a capture
  ])('%s: %s %s', (event, fen, text) => {
    const { game, events } = start(fen)
    game.pickUp(text.slice(0, 2))
    const before = game.state
    game.play(move(text))
    expect(events).toEqual(['pick-up', event])
    expect(game.state).toEqual(playMove(before, move(text)))
    expect(game.selected).toBeNull()
  })

  test('a move that is not legal throws and changes nothing', () => {
    const { game, events } = start()
    game.pickUp('e2')
    const before = game.state
    expect(() => game.play(move('e2e5'))).toThrow('Not a legal move')
    expect(game.state).toBe(before)
    expect(game.selected).toBe('e2')
    expect(events).toEqual(['pick-up'])
  })
})

describe('claiming a draw', () => {
  test('ends the game and clears the selection', () => {
    const { game, events } = start(FIFTY_MOVES)
    game.pickUp('a1')
    game.claimDraw()
    expect(game.state.result).toEqual({ winner: null, reason: 'fifty-moves' })
    expect(game.selected).toBeNull()
    expect(events).toEqual(['pick-up', 'game-end'])
  })

  test('throws and changes nothing when there is none to claim', () => {
    const { game, events } = start()
    game.pickUp('e2')
    expect(() => game.claimDraw()).toThrow('no draw to claim')
    expect(game.selected).toBe('e2')
    expect(events).toEqual(['pick-up'])
  })
})

test('after the end no piece can be picked up', () => {
  const checkmate = start(MATE_IN_ONE)
  checkmate.game.play(move('a1a8'))
  const claimed = start(FIFTY_MOVES)
  claimed.game.claimDraw()

  for (const { game, events } of [checkmate, claimed]) {
    for (const square of game.state.position.keys()) game.pickUp(square)
    expect(game.selected).toBeNull()
    expect(events).toEqual(['game-end'])
  }
})

test('starting again gives the official starting position', () => {
  const { game, events } = start(MATE_IN_ONE)
  game.pickUp('a1')
  game.startAgain()
  expect(game.state).toEqual(startGame())
  expect(game.selected).toBeNull()

  game.play(move('e2e4'))
  game.startAgain()
  expect(game.state).toEqual(startGame())
  expect(events).toEqual(['pick-up', 'new-game', 'move', 'new-game'])
})

test('every listener hears the event when the game is up to date', () => {
  const { game } = start()
  const seen: unknown[] = []
  for (const name of ['first', 'second']) {
    game.onEvent((event) =>
      seen.push([name, event, game.selected, game.state.turn]),
    )
  }
  game.pickUp('e2')
  game.play(move('e2e4'))
  expect(seen).toEqual([
    ['first', 'pick-up', 'e2', 'white'],
    ['second', 'pick-up', 'e2', 'white'],
    ['first', 'move', null, 'black'],
    ['second', 'move', null, 'black'],
  ])
})
