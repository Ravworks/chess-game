import { describe, expect, test } from 'vitest'
import { playMove, startGame, startLookAhead } from '.'
import type { GameState, LookAhead, Move } from '.'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const BUSY = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
const ENDGAME = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'
const PROMOTIONS =
  'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1'

const lookAt = (fen: string) => startLookAhead(startGame(fen))

/** 'e2e4' or 'e7e8queen'. */
const nameOf = ({ from, to, promotion }: Move) => from + to + (promotion ?? '')

/** Plays moves written as 'e2e4 e7e5'. */
function play(ahead: LookAhead, moves: string): void {
  for (const name of moves.split(' ')) {
    const move = ahead.legalMoves().find((legal) => nameOf(legal) === name)
    if (!move) throw new Error(`Not a legal move: ${name}`)
    ahead.play(move)
  }
}

/** Everything that can be asked about the position. */
function describePosition(ahead: LookAhead) {
  return {
    turn: ahead.turn,
    legalMoves: ahead.legalMoves(),
    hasLegalMove: ahead.hasLegalMove(),
    isCheck: ahead.isCheck(),
    isInsufficientMaterial: ahead.isInsufficientMaterial(),
  }
}

/** The moves in a fixed order, with what they take according to the position. */
function expectedMoves(state: GameState): string[] {
  return state.legalMoves
    .map((move) => {
      const taken = state.position.get(move.to)?.type ?? 'pawn' // en passant
      return `${nameOf(move)} ${move.isCapture ? taken : null}`
    })
    .sort()
}

function foundMoves(ahead: LookAhead): string[] {
  return ahead
    .legalMoves()
    .map((move) => `${nameOf(move)} ${move.captured}`)
    .sort()
}

/** Gives the same numbers from 0 up to 1 for the same seed. */
function createRandom(seed: number): () => number {
  let value = seed
  return () => {
    value = (value * 48271) % 2147483647
    return value / 2147483647
  }
}

describe('the number of positions', () => {
  // Plays the last move too, so that this also tests `play` and `undo`.
  function countLines(ahead: LookAhead, depth: number): number {
    if (depth === 0) return 1
    let count = 0
    for (const move of ahead.legalMoves()) {
      ahead.play(move)
      count += countLines(ahead, depth - 1)
      ahead.undo()
    }
    return count
  }

  // Known numbers from https://www.chessprogramming.org/Perft_Results.
  test.each([
    [START, [20, 400, 8902, 197281]],
    [BUSY, [48, 2039, 97862]],
    [ENDGAME, [14, 191, 2812, 43238]],
    [PROMOTIONS, [6, 264, 9467]],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ])('is known from %s', (fen, counts) => {
    const ahead = lookAt(fen)
    expect(counts.map((_, i) => countLines(ahead, i + 1))).toEqual(counts)
  }, 15_000)
})

describe('random games', () => {
  // The games end by the rules of `playMove`, or after this many moves.
  const MOST_MOVES = 120

  test.each([
    ['the official start', START, 12],
    ['a busy position', BUSY, 8],
    ['an endgame with pawns', ENDGAME, 8],
    ['a position with promotions', PROMOTIONS, 8],
    ['a few pieces, often too few', '4k3/1p6/8/2n5/5B2/8/6P1/4K3 w - - 0 1', 12],
  ])('agree with the rules from %s', (_name, fen, games) => {
    for (let seed = 1; seed <= games; seed++) {
      const random = createRandom(seed)
      let state = startGame(fen)
      const ahead = startLookAhead(state)

      for (let count = 0; ; count++) {
        // The rules list no moves once the game is a draw by too few pieces or
        // repetition, but the look-ahead only describes the position.
        const reason = state.result?.reason
        if (!reason || reason === 'checkmate' || reason === 'stalemate') {
          expect(foundMoves(ahead)).toEqual(expectedMoves(state))
        }
        expect(ahead.turn).toBe(state.turn)
        expect(ahead.isCheck()).toBe(state.isCheck)
        expect(ahead.hasLegalMove()).toBe(ahead.legalMoves().length > 0)
        expect(ahead.isInsufficientMaterial()).toBe(
          reason === 'insufficient-material',
        )
        // Starting here is the same as arriving here.
        expect(describePosition(startLookAhead(state))).toEqual(
          describePosition(ahead),
        )
        if (state.result || count === MOST_MOVES) break

        const moves = ahead.legalMoves()
        const move = moves[Math.floor(random() * moves.length)]!
        state = playMove(state, move)
        ahead.play(move)
      }
    }
  }, 15_000)
})

describe('check, checkmate and stalemate', () => {
  test.each([
    ['check', 'rnbqkbnr/ppppp1pp/5p2/7Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2', true, 1],
    ['checkmate', 'R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1', true, 0],
    ['stalemate', 'k7/8/1QK5/8/8/8/8/8 b - - 0 1', false, 0],
  ])('%s', (_name, fen, isCheck, count) => {
    const ahead = lookAt(fen)
    expect(ahead.isCheck()).toBe(isCheck)
    expect(ahead.legalMoves()).toHaveLength(count)
    expect(ahead.hasLegalMove()).toBe(count > 0)
  })
})

describe('too few pieces', () => {
  test.each([
    ['king against king', '4k3/8/8/8/8/8/8/4K3', true],
    ['a bishop', '4k3/8/8/8/8/8/8/4KB2', true],
    ['a knight', '4k1n1/8/8/8/8/8/8/4K3', true],
    ['a bishop each, on one colour', '2b1k3/8/8/8/8/8/8/4KB2', true],
    ['three bishops on one colour', '2b1k3/8/8/8/8/3B4/8/4KB2', true],
    ['two knights', '4k3/8/8/8/8/8/8/1N2K1N1', false],
    ['a knight each', '4k1n1/8/8/8/8/8/8/4K1N1', false],
    ['a bishop against a knight', '4k1n1/8/8/8/8/8/8/4KB2', false],
    ['a bishop each, on both colours', '4kb2/8/8/8/8/8/8/4KB2', false],
    ['a pawn', '4k3/8/8/8/8/8/4P3/4K3', false],
    ['a rook', '4k3/8/8/8/8/8/8/R3K3', false],
  ])('%s', (_name, pieces, expected) => {
    const state = startGame(`${pieces} w - - 0 1`)
    expect(startLookAhead(state).isInsufficientMaterial()).toBe(expected)
    expect(state.result !== null).toBe(expected)
  })
})

describe('playing and undoing', () => {
  const CASTLING = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'
  const EN_PASSANT = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'
  const PROMOTING = '3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1'

  test.each([
    ['castling to the right', CASTLING, 'e1g1'],
    ['castling to the left', CASTLING, 'e1c1'],
    ['taking a rook that could castle', CASTLING, 'h1h8'],
    ['en passant', EN_PASSANT, 'e5d6'],
    ['a move that gives up en passant', EN_PASSANT, 'e1e2'],
    ['a promotion', PROMOTING, 'e7e8knight'],
    ['a promotion that takes', PROMOTING, 'e7d8queen'],
  ])('%s gives the position of the rules, and back', (_name, fen, name) => {
    const state = startGame(fen)
    const ahead = startLookAhead(state)
    const before = describePosition(ahead)
    play(ahead, name)

    const after = playMove(
      state,
      state.legalMoves.find((legal) => nameOf(legal) === name)!,
    )
    expect(describePosition(ahead)).toEqual(
      describePosition(startLookAhead(after)),
    )
    expect(foundMoves(ahead)).toEqual(expectedMoves(after))

    ahead.undo()
    expect(describePosition(ahead)).toEqual(before)
  })

  test.each([
    START, BUSY, ENDGAME, PROMOTIONS, CASTLING, EN_PASSANT, PROMOTING,
  ])('gives back the same answers two moves deep from %s', (fen) => {
    const ahead = lookAt(fen)

    function tryAll(depth: number): void {
      const before = describePosition(ahead)
      for (const move of before.legalMoves) {
        ahead.play(move)
        if (depth > 1) tryAll(depth - 1)
        ahead.undo()
        // Comparing text is much faster than `toEqual`, this many times.
        if (JSON.stringify(describePosition(ahead)) !== JSON.stringify(before)) {
          expect(describePosition(ahead), nameOf(move)).toEqual(before)
        }
      }
    }
    tryAll(2)
  }, 15_000)

  test('a right to castle stays lost when the rook returns', () => {
    const ahead = lookAt(CASTLING)
    play(ahead, 'h1h2 e8e7 h2h1 e7e8')
    const names = ahead.legalMoves().map(nameOf)
    expect(names).toContain('e1c1')
    expect(names).not.toContain('e1g1')
  })

  test('undo takes back a whole line, and then throws', () => {
    const ahead = lookAt(START)
    const before = describePosition(ahead)
    expect(() => ahead.undo()).toThrow('no move to take back')
    play(ahead, 'e2e4 d7d5 e4d5 d8d5')
    for (let count = 0; count < 4; count++) ahead.undo()
    expect(describePosition(ahead)).toEqual(before)
    expect(() => ahead.undo()).toThrow('no move to take back')
    expect(describePosition(ahead)).toEqual(before)
  })
})

describe('startLookAhead', () => {
  test('never changes the state, and each look-ahead is separate', () => {
    const state = startGame(BUSY)
    const copy = structuredClone(state)
    const [first, second] = [startLookAhead(state), startLookAhead(state)]
    play(first, 'e1g1 h3g2')
    expect(state).toEqual(copy)
    expect(describePosition(second)).toEqual(
      describePosition(startLookAhead(state)),
    )
  })

  test('only describes the position of a game that has ended', () => {
    const state = startGame('4k3/8/8/8/8/8/8/R3K3 w - - 150 90')
    expect(state.result).not.toBeNull()
    expect(startLookAhead(state).legalMoves()).toHaveLength(15)
  })
})
