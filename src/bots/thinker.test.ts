import { describe, expect, test } from 'vitest'
import { startGame } from '../rules'
import type { LegalMove } from '../rules'
import { bots, createRandom } from '.'
import type { Score } from '.'

const thinker = bots.find(({ name }) => name === 'thinker')!

const points = (points: number): Score => ({ kind: 'points', points })

/** Writes a move as 'e2e4' or 'e7e8-queen'. */
function write({ from, to, promotion }: LegalMove): string {
  return from + to + (promotion ? `-${promotion}` : '')
}

/** What Thinker thinks of this position, with the score of each move by its name. */
function think(fen: string) {
  const { options, equallyGood } = thinker.choose(startGame(fen), createRandom(1))
  const scores = Object.fromEntries(
    options.map(({ move, score }) => [write(move), score]),
  )
  return { options, equallyGood, scores, played: write(options[0]!.move) }
}

describe('positions to check by hand', () => {
  test('does not take a protected pawn with its queen', () => {
    // White has 9 points and Black 2. After Qxd5 exd5 that is 0 against 1, and the
    // king is too far away to take back. Any other move of the queen that keeps it safe
    // and attacks a pawn can win one in the next move: 9 against 1.
    const { scores, played } = think('4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1')
    expect(scores['d1d5']).toEqual(points(-1))
    expect(scores[played]).toEqual(points(8))
  })

  test('wins a rook with a fork', () => {
    // White has 4 points and Black 5. Nc7+ attacks the king and the rook. The king has
    // to move, and then Nxa8 leaves 4 against 0. No other move wins the rook.
    const { scores, played, equallyGood } = think(
      'r3k3/8/8/3N4/8/8/P7/4K3 w - - 0 1',
    )
    expect(played).toBe('d5c7')
    expect(scores['d5c7']).toEqual(points(4))
    expect(equallyGood).toBe(1)
  })

  test('prefers a stalemate to being far behind', () => {
    // White has 1 point and Black 6. After Kf1, no black piece can move: a draw. After
    // any other move, Black promotes on f1.
    const { options, played, equallyGood } = think(
      '8/8/8/8/p7/P7/4Kp1p/6bk w - - 0 1',
    )
    expect(played).toBe('e2f1')
    expect(options[0]!.score).toEqual(points(0))
    expect(equallyGood).toBe(1)
    const second = options[1]!.score
    expect(second.kind === 'points' && second.points).toBeLessThan(-5)
  })

  test('does not take the last pawn when too few pieces are left to win', () => {
    // A king and a knight cannot win against a king, so Nxd5 is a draw: 0, and not 3.
    // Leaving the pawn alone keeps 3 against 1.
    const { scores, played } = think('4k3/8/8/3p4/8/4N3/8/4K3 w - - 0 1')
    expect(scores['e3d5']).toEqual(points(0))
    expect(scores[played]).toEqual(points(2))
  })
})

describe('checkmate', () => {
  test.each([
    ['White', '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'],
    ['Black', 'r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1', 'a8a1'],
    // Rxa7 would win a queen.
    ['White, with a queen to win', '6k1/q4ppp/8/8/8/8/8/R3R2K w - - 0 1', 'e1e8'],
  ])('is played at once by %s', (_name, fen, move) => {
    const { options, played, equallyGood } = think(fen)
    expect(played).toBe(move)
    expect(options[0]!.score).toEqual({
      kind: 'checkmate', winner: startGame(fen).turn, after: 1,
    })
    expect(equallyGood).toBe(1)
  })

  test('sooner is better than later', () => {
    // The rook on b7 keeps the king on the last row. Ra8 is checkmate now. After a king
    // move, Black can only play Kg8, and then Ra8 is checkmate too.
    const { options, scores } = think('7k/1R6/R7/8/8/8/8/4K3 w - - 0 1')
    const now: Score = { kind: 'checkmate', winner: 'white', after: 1 }
    const later: Score = { kind: 'checkmate', winner: 'white', after: 3 }
    expect(scores['a6a8']).toEqual(now)
    expect(scores['e1d1']).toEqual(later)
    expect(options[0]!.score).toEqual(now)
    expect(options[1]!.score).toEqual(later)
  })

  test('being checkmated is the worst, even after winning a queen', () => {
    // The rook has to guard its own first row: after Rxa7, Re1 is checkmate.
    const { options, scores } = think('4r1k1/q4ppp/8/8/8/8/5PPP/R5K1 w - - 0 1')
    const lost: Score = { kind: 'checkmate', winner: 'black', after: 2 }
    expect(scores['a1a7']).toEqual(lost)
    expect(options.at(-1)!.score).toEqual(lost)
    expect(options[0]!.score.kind).toBe('points')
  })
})

test.each([
  ['busy', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'],
  ['usual', 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 8'],
  ['full of queens', 'q2qk2q/1ppp1ppp/8/3q4/3Q4/8/1PPP1PPP/Q2QK2Q w - - 0 1'],
])('chooses within a quarter of a second in a position that is %s', (_name, fen) => {
  const state = startGame(fen)
  // The fastest of a few tries, so that a busy computer does not fail the test.
  const times = Array.from({ length: 5 }, () => {
    const start = performance.now()
    thinker.choose(state, createRandom(1))
    return performance.now() - start
  })
  expect(Math.min(...times)).toBeLessThanOrEqual(250)
})
