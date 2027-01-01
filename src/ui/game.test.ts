import { describe, expect, test } from 'vitest'
import { playMove, startGame } from '../rules'
import type { Move } from '../rules'
import { createGame } from './game'
import type { BotTurn, CurrentGame, Player } from './game'

/** A game, with a list of its events. A person plays both sides, unless told otherwise. */
function start(fen?: string, white: Player = 'person', black: Player = 'person') {
  const game = createGame(startGame(fen), { white, black })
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

/** A turn in which the bot chose this move. */
function botTurn(game: CurrentGame, text: string): BotTurn {
  const { from, to } = move(text)
  const legal = game.state.legalMoves.find((one) => one.from === from && one.to === to)
  if (!legal) throw new Error(`Not legal: ${text}`)
  const options = [{ move: legal, score: { kind: 'points', points: 0 } as const }]
  return { bot: 'greedy', before: game.state, choice: { options, equallyGood: 1 } }
}

describe('the players', () => {
  test('a person picks up nothing while a bot has the move', () => {
    const { game, events } = start(undefined, 'person', 'random')
    expect(game.players).toEqual({ white: 'person', black: 'random' })
    game.play(move('e2e4'))
    for (const square of game.state.position.keys()) game.pickUp(square)
    expect(game.selected).toBeNull()
    expect(events).toEqual(['move'])

    game.playBotTurn(botTurn(game, 'e7e5'))
    game.pickUp('e5')
    expect(game.selected).toBeNull()
    game.pickUp('g1')
    expect(game.selected).toBe('g1')
  })

  test('another player goes on with the same game', () => {
    const { game, events } = start(undefined, 'person', 'random')
    game.play(move('e2e4'))
    const before = game.state
    game.setPlayer('black', 'greedy')
    expect(game.players).toEqual({ white: 'person', black: 'greedy' })
    expect(game.state).toBe(before)
    expect(events).toEqual(['move', 'new-player'])

    game.setPlayer('black', 'greedy') // already is
    expect(events).toEqual(['move', 'new-player'])

    game.setPlayer('black', 'person')
    game.pickUp('e7')
    expect(game.selected).toBe('e7')
  })

  test('a new player clears the selection only of the side to move', () => {
    const { game, events } = start(undefined, 'person', 'random')
    game.pickUp('e2')
    game.setPlayer('black', 'greedy')
    expect(game.selected).toBe('e2')
    game.setPlayer('white', 'random')
    expect(game.selected).toBeNull()
    expect(events).toEqual(['pick-up', 'new-player', 'new-player'])
  })

  test('a bot can play White', () => {
    const { game } = start(undefined, 'greedy', 'person')
    game.pickUp('e2')
    expect(game.selected).toBeNull()
    game.playBotTurn(botTurn(game, 'e2e4'))
    game.pickUp('e7')
    expect(game.selected).toBe('e7')
  })

  test('starting again keeps the players and forgets the last turn of a bot', () => {
    const { game } = start(undefined, 'random', 'person')
    game.setPlayer('black', 'greedy')
    game.playBotTurn(botTurn(game, 'e2e4'))
    expect(game.lastBotTurn).not.toBeNull()
    game.startAgain()
    expect(game.players).toEqual({ white: 'random', black: 'greedy' })
    expect(game.lastBotTurn).toBeNull()
  })
})

describe('the turn of a bot', () => {
  test.each([
    ['move', undefined, 'e2e4'],
    ['capture', '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4d5'],
    ['check', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'],
    ['game-end', MATE_IN_ONE, 'a1a8'],
  ])('gives the event of its move: %s', (event, fen, text) => {
    const { game, events } = start(fen, 'greedy')
    expect(game.lastBotTurn).toBeNull()
    const turn = botTurn(game, text)
    game.playBotTurn(turn)
    expect(game.state).toEqual(playMove(turn.before, move(text)))
    expect(game.lastBotTurn).toBe(turn)
    expect(events).toEqual([event])
  })

  test('plays the first option, also if it is a promotion', () => {
    const { game } = start('7k/P7/8/8/8/8/8/K7 w - - 0 1', 'greedy')
    const options = game.state.legalMoves
      .filter(({ promotion }) => promotion === 'rook' || promotion === 'queen')
      .sort((a) => (a.promotion === 'rook' ? -1 : 1))
      .map((move) => ({ move, score: { kind: 'points', points: 8 } as const }))
    const choice = { options, equallyGood: 1 }
    game.playBotTurn({ bot: 'greedy', before: game.state, choice })
    expect(game.state.position.get('a8')).toEqual({ color: 'white', type: 'rook' })
  })

  test('throws and changes nothing if the game went on', () => {
    const { game, events } = start(undefined, 'greedy')
    const late = botTurn(game, 'e2e4')
    game.startAgain()
    const before = game.state
    expect(() => game.playBotTurn(late)).toThrow('another position')
    expect(game.state).toBe(before)
    expect(game.lastBotTurn).toBeNull()
    expect(events).toEqual(['new-game'])
  })

  test('the last turn stays until the next one', () => {
    const { game } = start(undefined, 'person', 'random')
    game.play(move('e2e4'))
    const turn = botTurn(game, 'e7e5')
    game.playBotTurn(turn)
    game.pickUp('d2')
    game.play(move('d2d4'))
    game.setPlayer('black', 'greedy')
    expect(game.lastBotTurn).toBe(turn)
  })
})

test('a draw can only be claimed when a person has the move', () => {
  const { game, events } = start(FIFTY_MOVES, 'random')
  expect(game.state.drawClaim).toBe('fifty-moves')
  expect(game.canClaimDraw).toBe(false)
  expect(() => game.claimDraw()).toThrow('no draw to claim')
  expect(game.state.result).toBeNull()

  game.setPlayer('white', 'person')
  expect(game.canClaimDraw).toBe(true)
  game.claimDraw()
  expect(game.canClaimDraw).toBe(false)
  expect(events).toEqual(['new-player', 'game-end'])
})
