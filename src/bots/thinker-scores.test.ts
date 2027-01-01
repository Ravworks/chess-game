// Compares Thinker with a plain search, which tries every move of every position
// through the real rules, skips nothing, and counts the pieces at the end again each
// time. They share no code. The plain search is slow, so these positions are small.
import { describe, expect, test } from 'vitest'
import { playMove, startGame } from '../rules'
import type { GameState, LegalMove, PieceType } from '../rules'
import { bots, createRandom } from '.'
import type { Score } from '.'

const thinker = bots.find(({ name }) => name === 'thinker')!

const points = (points: number): Score => ({ kind: 'points', points })

/** Writes a move as 'e2e4' or 'e7e8-queen'. */
function write({ from, to, promotion }: LegalMove): string {
  return from + to + (promotion ? `-${promotion}` : '')
}

const VALUES: Record<PieceType, number> = {
  king: 0, queen: 9, rook: 5, bishop: 3, knight: 3, pawn: 1,
}

/** The score for White, of a position reached after this many single moves. */
function plainScore(state: GameState, after: number): Score {
  if (state.result?.winner) {
    return { kind: 'checkmate', winner: state.result.winner, after }
  }
  if (state.result) return points(0)
  if (after === 3) {
    let white = 0
    let black = 0
    for (const { color, type } of state.position.values()) {
      if (color === 'white') white += VALUES[type]
      else black += VALUES[type]
    }
    return points(white - black)
  }
  const scores = state.legalMoves.map((move) =>
    plainScore(playMove(state, move), after + 1),
  )
  const bestFirst = scores.sort((a, b) => goodForWhite(b) - goodForWhite(a))
  return state.turn === 'white' ? bestFirst[0]! : bestFirst.at(-1)!
}

function goodForWhite(score: Score): number {
  if (score.kind === 'points') return score.points
  if (score.kind === 'chance') throw new Error('Thinker never gives a chance')
  return score.winner === 'white' ? 1e6 / score.after : -1e6 / score.after
}

/** The same score, seen by the side to move. */
function plainScores(state: GameState): Record<string, Score> {
  return Object.fromEntries(
    state.legalMoves.map((move) => {
      const score = plainScore(playMove(state, move), 1)
      const isTurned = state.turn === 'black' && score.kind === 'points'
      // `0 -` instead of a minus sign, because that would turn 0 into -0.
      return [write(move), isTurned ? points(0 - score.points) : score]
    }),
  )
}

describe('every score is that of a plain search', () => {
  test.each([
    ['a promotion, with or without a capture', '3r3k/4P3/8/8/8/8/p7/4K3 w - - 0 1'],
    ['a promotion by Black', '4k3/P7/8/8/8/8/4p3/3R3K b - - 0 1'],
    ['a promotion in the reply', '7k/8/8/8/8/2N5/p3p3/5K2 w - - 0 1'],
    ['en passant now', '4k3/2p5/8/3pP3/8/8/5P2/4K3 w - d6 0 1'],
    ['en passant in the reply', '4k3/8/8/8/1p1p2p1/8/P1P4P/4K3 w - - 0 1'],
    ['en passant in the next move', '4k3/3p1p2/8/4P3/8/8/8/4K3 w - - 0 1'],
    ['en passant that shows a check', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'],
    ['castling', '4k3/8/8/8/8/5p2/7p/R3K2R w KQ - 0 1'],
    ['castling by Black', 'r3k2r/P7/8/8/8/8/8/4K3 b kq - 0 1'],
    ['castling that gives checkmate', '2rkr3/2p1p3/8/8/8/8/8/R3K3 w Q - 0 1'],
    ['pieces that protect each other', '4k3/8/4p3/3p4/8/1B3N2/8/4K3 w - - 0 1'],
    ['a check to answer', '4k3/8/8/8/4r3/8/3P1P2/R3K2R w KQ - 0 1'],
    ['checkmate now or later', '7k/1R6/R7/8/8/8/8/4K3 w - - 0 1'],
    ['checkmate in the reply', 'k3r3/pp6/8/8/8/8/P4PPP/6K1 w - - 0 1'],
    ['stalemate nearby', '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1'],
    ['too few pieces nearby', '4k3/8/8/3p4/8/4N3/8/4K3 w - - 0 1'],
  ])('with %s', (_name, fen) => {
    const state = startGame(fen)
    const { options } = thinker.choose(state, createRandom(1))
    const scores = Object.fromEntries(
      options.map(({ move, score }) => [write(move), score]),
    )
    expect(scores).toEqual(plainScores(state))
  }, 20_000)
})
