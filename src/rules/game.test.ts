import { describe, expect, test } from 'vitest'
import { claimDraw, playMove, startGame } from '.'
import type { GameState, LegalMove, Move, PromotionType } from '.'

const PROMOTIONS: Record<string, PromotionType> = {
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
}

/** Turns 'e2e4' or 'e7e8q' into a move. */
function move(text: string): Move {
  const promotion = PROMOTIONS[text.slice(4)]
  const squares = { from: text.slice(0, 2), to: text.slice(2, 4) }
  return promotion ? { ...squares, promotion } : squares
}

/** Plays moves written as 'e2e4 e7e5'. */
function play(state: GameState, moves: string): GameState {
  return moves
    .split(' ')
    .reduce((current, text) => playMove(current, move(text)), state)
}

/** The same moves several times in a row. */
function repeat(times: number, moves: string): string {
  return Array(times).fill(moves).join(' ')
}

/** The piece on each of these squares, or null. */
function piecesOn(state: GameState, squares: string) {
  return squares.split(' ').map((square) => {
    const piece = state.position.get(square)
    return piece ? `${piece.color} ${piece.type}` : null
  })
}

function legalMovesFrom(state: GameState, from: string): LegalMove[] {
  return state.legalMoves.filter((legal) => legal.from === from)
}

const draw = (reason: string) => ({ winner: null, reason })

// Four moves after which the same position is back.
const KNIGHTS_OUT_AND_BACK = 'g1f3 g8f6 f3g1 f6g8'
const ROOK_AND_KING_OUT_AND_BACK = 'a1a2 e8d8 a2a1 d8e8'
const ROOK_ENDGAME = '4k3/8/8/8/8/8/8/R3K3 w - -' // add the two counters

describe('startGame', () => {
  test('starts from the official starting position', () => {
    const state = startGame()
    expect(state.position.size).toBe(32)
    expect(piecesOn(state, 'a1 d1 e1 e2 e4 d8 e8 h7')).toEqual([
      'white rook', 'white queen', 'white king', 'white pawn', null,
      'black queen', 'black king', 'black pawn',
    ])
    expect(state).toMatchObject({
      turn: 'white',
      isCheck: false,
      result: null,
      drawClaim: null,
      lastMove: null,
    })
  })

  test('starts from a FEN', () => {
    const state = startGame('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')
    expect(Object.fromEntries(state.position)).toEqual({
      e8: { color: 'black', type: 'king' },
      e2: { color: 'black', type: 'rook' },
      e1: { color: 'white', type: 'king' },
    })
    expect(state.turn).toBe('white')
    expect(state.isCheck).toBe(true)
    expect(state.legalMoves).toContainEqual({
      from: 'e1', to: 'e2', isCapture: true,
    })
  })

  test('accepts an en passant square when no pawn can take there', () => {
    const state = startGame(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
    )
    expect(state.legalMoves).toHaveLength(20)
  })

  test.each([
    ['empty text', ''],
    ['no FEN at all', 'hello'],
    ['missing fields', '4k3/8/8/8/8/8/8/4K3 w'],
    ['a missing king', '8/8/8/8/8/8/8/4K3 w - - 0 1'],
    ['a row that is too long', '4k4/8/8/8/8/8/8/4K3 w - - 0 1'],
    ['a pawn on the last row', '4k2P/8/8/8/8/8/8/4K3 w - - 0 1'],
    ['an unknown side', '4k3/8/8/8/8/8/8/4K3 x - - 0 1'],
    ['misspelled castling rights', '4k3/8/8/8/8/8/8/4K2R w KK - 0 1'],
    ['empty castling rights', '4k3/8/8/8/8/8/8/4K2R w  - 0 1'],
    ['a counter that is not a number', '4k3/8/8/8/8/8/8/4K3 w - - 1x 1'],
    ['castling without a rook', '4k3/8/8/8/8/8/8/4K3 w K - 0 1'],
    ['castling without a rook for Black', '4k3/8/8/8/8/8/8/4K3 w q - 0 1'],
    ['castling with a moved king', '3k3r/8/8/8/8/8/8/4K3 b k - 0 1'],
    ['en passant of an own pawn', '4k3/8/8/3PP3/8/8/8/4K3 w - e6 0 1'],
    ['en passant to an occupied square', '4k3/8/4n3/3Pp3/8/8/8/4K3 w - e6 0 1'],
    ['en passant without a pawn', '4k3/8/8/3P4/8/8/8/4K3 w - e6 0 1'],
  ])('throws on %s', (_name, fen) => {
    expect(() => startGame(fen)).toThrow('Invalid FEN')
  })
})

describe('legal moves', () => {
  // Known numbers from https://www.chessprogramming.org/Perft_Results.
  // The last move of each line is counted in `legalMoves` without playing it.
  function countLines(state: GameState, depth: number): number {
    if (depth === 1) return state.legalMoves.length
    return state.legalMoves.reduce(
      (sum, legal) => sum + countLines(playMove(state, legal), depth - 1),
      0,
    )
  }

  test.each([
    ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]],
  ])('reach the known number of positions from %s', (fen, counts) => {
    const state = startGame(fen)
    expect(counts.map((_, i) => countLines(state, i + 1))).toEqual(counts)
  }, 15_000)

  test('alternate between the sides', () => {
    const state = play(startGame(), 'e2e4')
    expect(state.turn).toBe('black')
    expect(state.legalMoves).toHaveLength(20)
    expect(legalMovesFrom(state, 'd2')).toEqual([])
    expect(play(state, 'e7e5').turn).toBe('white')
  })

  test.each([
    ['w', 'e1g1', 'e1 f1 g1 h1', [null, 'white rook', 'white king', null]],
    ['w', 'e1c1', 'a1 b1 c1 d1 e1', [null, null, 'white king', 'white rook', null]],
    ['b', 'e8g8', 'e8 f8 g8 h8', [null, 'black rook', 'black king', null]],
    ['b', 'e8c8', 'a8 b8 c8 d8 e8', [null, null, 'black king', 'black rook', null]],
  ])('castle for %s with %s', (side, castling, squares, pieces) => {
    const start = startGame(`r3k2r/8/8/8/8/8/8/R3K2R ${side} KQkq - 0 1`)
    const state = play(start, castling)
    expect(piecesOn(state, squares)).toEqual(pieces)
    expect(state.position.size).toBe(6)
    expect(state.lastMove).toEqual({ ...move(castling), isCapture: false })
  })

  test.each([
    ['4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1', 'e2e4', 'd4e3', 'd4 e4 e3', 'black pawn'],
    ['4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', 'd7d5', 'e5d6', 'e5 d5 d6', 'white pawn'],
  ])('take en passant from %s', (fen, step, capture, squares, pawn) => {
    const before = play(startGame(fen), step)
    const taken = { ...move(capture), isCapture: true }
    expect(before.legalMoves).toContainEqual(taken)

    const state = play(before, capture)
    expect(piecesOn(state, squares)).toEqual([null, null, pawn])
    expect(state.position.size).toBe(3)
    expect(state.lastMove).toEqual(taken)
  })

  test('mark captures, and only captures', () => {
    const state = play(startGame(), 'e2e4 d7d5')
    expect(legalMovesFrom(state, 'e4')).toEqual(
      expect.arrayContaining([
        { from: 'e4', to: 'd5', isCapture: true },
        { from: 'e4', to: 'e5', isCapture: false },
      ]),
    )
    expect(state.legalMoves.filter((legal) => legal.isCapture)).toHaveLength(1)
  })

  test.each(Object.entries(PROMOTIONS))(
    'promote with %s to a %s',
    (letter, type) => {
      const start = startGame('3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1')
      expect(legalMovesFrom(start, 'e7')).toHaveLength(8)

      const straight = play(start, `e7e8${letter}`)
      expect(piecesOn(straight, 'e7 e8')).toEqual([null, `white ${type}`])
      expect(straight.lastMove).toEqual({
        from: 'e7', to: 'e8', promotion: type, isCapture: false,
      })

      const taking = play(start, `e7d8${letter}`)
      expect(piecesOn(taking, 'e7 d8')).toEqual([null, `white ${type}`])
      expect(taking.lastMove?.isCapture).toBe(true)
    },
  )
})

describe('the end of a game', () => {
  function expectEnded(state: GameState, result: unknown) {
    expect(state.result).toEqual(result)
    expect(state.legalMoves).toEqual([])
    expect(state.drawClaim).toBeNull()
  }

  test('checkmate, won by either side', () => {
    const before = play(startGame(), 'f2f3 e7e5 g2g4')
    expect(before.result).toBeNull()
    const black = play(before, 'd8h4')
    expectEnded(black, { winner: 'black', reason: 'checkmate' })
    expect(black.isCheck).toBe(true)

    const white = play(startGame(), 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7')
    expectEnded(white, { winner: 'white', reason: 'checkmate' })
  })

  test('check alone does not end it', () => {
    const state = play(startGame(), 'e2e4 f7f6 d1h5')
    expect(state.isCheck).toBe(true)
    expect(state.result).toBeNull()
    expect(state.legalMoves).toEqual([{ from: 'g7', to: 'g6', isCapture: false }])
  })

  test('stalemate', () => {
    const before = startGame('k7/8/2K5/8/8/8/8/1Q6 w - - 0 1')
    expect(before.result).toBeNull()
    const state = play(before, 'b1b6')
    expectEnded(state, draw('stalemate'))
    expect(state.isCheck).toBe(false)
  })

  test.each([
    ['king against king', '4k3/8/8/8/8/8/8/4K3'],
    ['a bishop', '4k3/8/8/8/8/8/8/4KB2'],
    ['a knight', '4k1n1/8/8/8/8/8/8/4K3'],
    ['a bishop each, on one colour', '2b1k3/8/8/8/8/8/8/4KB2'],
    ['three bishops on one colour', '2b1k3/8/8/8/8/3B4/8/4KB2'],
  ])('too few pieces: %s', (_name, pieces) => {
    expectEnded(
      startGame(`${pieces} w - - 0 1`),
      draw('insufficient-material'),
    )
  })

  test.each([
    ['two knights', '4k3/8/8/8/8/8/8/1N2K1N1'],
    ['a knight each', '4k1n1/8/8/8/8/8/8/4K1N1'],
    ['a bishop against a knight', '4k1n1/8/8/8/8/8/8/4KB2'],
    ['a bishop each, on both colours', '4kb2/8/8/8/8/8/8/4KB2'],
    ['two bishops on both colours', '4k3/8/8/8/8/8/8/2B1KB2'],
    ['a pawn', '4k3/8/8/8/8/8/4P3/4K3'],
    ['a rook', '4k3/8/8/8/8/8/8/R3K3'],
  ])('enough pieces: %s', (_name, pieces) => {
    expect(startGame(`${pieces} w - - 0 1`).result).toBeNull()
  })

  test('too few pieces after a capture', () => {
    const before = startGame('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1')
    expect(before.result).toBeNull()
    expectEnded(play(before, 'e1e2'), draw('insufficient-material'))
  })

  test('the fifth repetition, and not the fourth', () => {
    const fourth = play(startGame(), repeat(3, KNIGHTS_OUT_AND_BACK))
    expect(fourth.result).toBeNull()
    const almost = play(fourth, 'g1f3 g8f6 f3g1')
    expect(almost.result).toBeNull()
    expectEnded(play(almost, 'f6g8'), draw('fivefold-repetition'))
  })

  test('75 moves by each side, and not one single move less', () => {
    const almost = play(startGame(`${ROOK_ENDGAME} 148 90`), 'a1a2')
    expect(almost.result).toBeNull()
    expectEnded(play(almost, 'e8d8'), draw('seventy-five-moves'))
  })

  test('a capture or a pawn move starts the 75 moves again', () => {
    const start = startGame('4k3/8/8/8/8/8/r3P3/R3K3 w - - 149 90')
    for (const text of ['a1a2', 'e2e4']) {
      const state = play(start, text)
      expect(state.result).toBeNull()
      expect(state.drawClaim).toBeNull()
    }
    expectEnded(play(start, 'e1f1'), draw('seventy-five-moves'))
  })

  test('the first reason in the order counts', () => {
    const mate = play(startGame('6k1/5ppp/8/8/8/8/8/R3K3 w - - 149 90'), 'a1a8')
    expectEnded(mate, { winner: 'white', reason: 'checkmate' })

    const stalemate = play(
      startGame('k7/8/2K5/8/8/8/8/1Q6 w - - 149 90'),
      'b1b6',
    )
    expectEnded(stalemate, draw('stalemate'))

    expectEnded(
      startGame('k7/8/1K6/8/8/8/7B/8 b - - 0 1'), // also a single bishop
      draw('stalemate'),
    )
    expectEnded(
      startGame('4k3/8/8/8/8/8/8/4K3 w - - 150 90'),
      draw('insufficient-material'),
    )

    const almost = play(
      startGame(`${ROOK_ENDGAME} 134 90`),
      `${repeat(3, ROOK_AND_KING_OUT_AND_BACK)} a1a2 e8d8 a2a1`,
    )
    expect(almost.result).toBeNull()
    expectEnded(play(almost, 'd8e8'), draw('fivefold-repetition'))
  })

  test('a game can start in a finished position', () => {
    expectEnded(
      startGame('R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1'),
      { winner: 'white', reason: 'checkmate' },
    )
    expectEnded(
      startGame(`${ROOK_ENDGAME} 150 90`),
      draw('seventy-five-moves'),
    )
  })
})

describe('claiming a draw', () => {
  test('is possible at the third repetition, while it is on the board', () => {
    const almost = play(
      startGame(),
      `${KNIGHTS_OUT_AND_BACK} g1f3 g8f6 f3g1`,
    )
    expect(almost.drawClaim).toBeNull()
    const third = play(almost, 'f6g8')
    expect(third.drawClaim).toBe('threefold-repetition')
    expect(third.result).toBeNull()
    expect(third.legalMoves).toHaveLength(20)

    expect(play(third, 'e2e4').drawClaim).toBeNull()

    const fourth = play(third, KNIGHTS_OUT_AND_BACK)
    expect(fourth.drawClaim).toBe('threefold-repetition')
  })

  test('is possible after 50 moves by each side, until a capture', () => {
    const start = startGame('4k3/8/8/8/8/8/r7/R3K3 w - - 98 90')
    const almost = play(start, 'e1f1')
    expect(almost.drawClaim).toBeNull()
    const fifty = play(almost, 'e8d8')
    expect(fifty.drawClaim).toBe('fifty-moves')
    expect(fifty.result).toBeNull()
    expect(play(fifty, 'f1g1').drawClaim).toBe('fifty-moves')
    expect(play(fifty, 'a1a2').drawClaim).toBeNull()
  })

  test('ends the game with the reason of the claim', () => {
    const fifty = startGame(`${ROOK_ENDGAME} 100 90`)
    const repeated = play(startGame(), repeat(2, KNIGHTS_OUT_AND_BACK))
    for (const [state, reason] of [
      [fifty, 'fifty-moves'],
      [repeated, 'threefold-repetition'],
    ] as const) {
      const ended = claimDraw(state)
      expect(ended).toEqual({
        ...state,
        legalMoves: [],
        result: draw(reason),
        drawClaim: null,
      })
      expect(() => claimDraw(ended)).toThrow('no draw to claim')
      expect(() => playMove(ended, state.legalMoves[0]!)).toThrow('Not a legal')
    }
  })

  test('names the repetition when both reasons apply', () => {
    const almost = play(
      startGame(`${ROOK_ENDGAME} 92 90`),
      `${ROOK_AND_KING_OUT_AND_BACK} a1a2 e8d8 a2a1`,
    )
    expect(almost.drawClaim).toBeNull()
    expect(play(almost, 'd8e8').drawClaim).toBe('threefold-repetition')
  })

  test('throws when there is nothing to claim', () => {
    expect(() => claimDraw(startGame())).toThrow('no draw to claim')
  })
})

describe('which positions count as the same', () => {
  const KINGS_OUT_AND_BACK = 'e8d8 g1f1 d8e8 f1g1'

  test('a pinned pawn has no real chance to take en passant', () => {
    const start = startGame('4k3/8/8/8/4p3/8/3P4/4R1K1 w - - 0 1')
    const second = play(start, `d2d4 ${KINGS_OUT_AND_BACK}`)
    expect(second.drawClaim).toBeNull()
    const almost = play(second, 'e8d8 g1f1 d8e8')
    expect(almost.drawClaim).toBeNull()
    expect(play(almost, 'f1g1').drawClaim).toBe('threefold-repetition')
  })

  test('a real chance to take en passant makes a difference', () => {
    const start = startGame('4k3/8/8/8/4p3/8/3P4/6K1 w - - 0 1')
    const state = play(start, `d2d4 ${repeat(2, KINGS_OUT_AND_BACK)}`)
    expect(state.drawClaim).toBeNull()
    // The position after the first king move never had that chance.
    expect(play(state, 'e8d8').drawClaim).toBe('threefold-repetition')
  })

  test('castling rights make a difference', () => {
    const start = startGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
    const state = play(start, repeat(2, 'e1e2 e8e7 e2e1 e7e8'))
    expect(state.position).toEqual(start.position)
    expect(state.drawClaim).toBeNull()
    // By now, the position without any rights has been there three times.
    expect(play(state, 'e1e2 e8e7').drawClaim).toBe('threefold-repetition')
  })

  test('the side to move makes a difference', () => {
    const start = startGame(`${ROOK_ENDGAME} 0 1`)
    const blackToMove = play(start, 'a1a2 e8d8 a2a3 d8e8 a3a1')
    const whiteToMove = play(blackToMove, 'e8d8 a1a2 d8d7 a2a1 d7e8')
    for (const state of [blackToMove, whiteToMove]) {
      expect(state.position).toEqual(start.position)
    }
    expect([blackToMove.turn, whiteToMove.turn]).toEqual(['black', 'white'])
    expect(whiteToMove.drawClaim).toBeNull()
  })
})

describe('game states', () => {
  test('never change', () => {
    const state = play(startGame(), repeat(2, KNIGHTS_OUT_AND_BACK))
    const copy = structuredClone(state)
    playMove(state, move('e2e4'))
    claimDraw(state)
    expect(state).toEqual(copy)
  })

  test('can be played on from more than once', () => {
    const second = play(startGame(), KNIGHTS_OUT_AND_BACK)
    for (let attempt = 0; attempt < 3; attempt++) {
      // If the attempts shared a count, a later one would be able to claim here.
      const almost = play(second, 'g1f3 g8f6 f3g1')
      expect(almost.drawClaim).toBeNull()
      expect(play(almost, 'f6g8').drawClaim).toBe('threefold-repetition')
    }
  })

  test.each([
    ['a move the piece cannot make', 'e2e5'],
    ['a piece of the other side', 'e7e5'],
    ['an empty square', 'e4e5'],
    ['a promotion that is not one', 'e2e4q'],
    ['squares that do not exist', 'x9y0'],
  ])('refuse %s', (_name, text) => {
    expect(() => playMove(startGame(), move(text))).toThrow('Not a legal move')
  })

  test('refuse to leave a king in check', () => {
    const pinned = startGame('4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1')
    expect(() => playMove(pinned, move('e2c3'))).toThrow('Not a legal move')
  })

  test('refuse a promotion without a choice', () => {
    const start = startGame('7k/4P3/8/8/8/8/8/4K3 w - - 0 1')
    expect(() => playMove(start, move('e7e8'))).toThrow('Not a legal move')
  })

  test('refuse any move after the end', () => {
    const ended = play(startGame(), 'f2f3 e7e5 g2g4 d8h4')
    expect(() => playMove(ended, move('a2a3'))).toThrow('Not a legal move')
  })
})
