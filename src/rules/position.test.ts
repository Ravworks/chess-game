import { describe, expect, test } from 'vitest'
import { movePiece, startPosition } from '.'
import type { Piece, Position } from '.'

// Written out in full, so that it does not repeat the logic it checks.
const START: Record<string, string> = {
  a8: 'black rook', b8: 'black knight', c8: 'black bishop', d8: 'black queen',
  e8: 'black king', f8: 'black bishop', g8: 'black knight', h8: 'black rook',
  a7: 'black pawn', b7: 'black pawn', c7: 'black pawn', d7: 'black pawn',
  e7: 'black pawn', f7: 'black pawn', g7: 'black pawn', h7: 'black pawn',
  a2: 'white pawn', b2: 'white pawn', c2: 'white pawn', d2: 'white pawn',
  e2: 'white pawn', f2: 'white pawn', g2: 'white pawn', h2: 'white pawn',
  a1: 'white rook', b1: 'white knight', c1: 'white bishop', d1: 'white queen',
  e1: 'white king', f1: 'white bishop', g1: 'white knight', h1: 'white rook',
}

function describePieces(position: Position): Record<string, string> {
  return Object.fromEntries(
    [...position].map(([square, { color, type }]) => [
      square,
      `${color} ${type}`,
    ]),
  )
}

/** The starting pieces with some squares changed. `null` empties a square. */
function startWith(changes: Record<string, string | null>) {
  return Object.fromEntries(
    Object.entries({ ...START, ...changes }).filter(([, piece]) => piece),
  )
}

describe('startPosition', () => {
  test('has all 32 pieces on their official squares, and nothing else', () => {
    const position = startPosition()
    expect(position.size).toBe(32)
    expect(describePieces(position)).toEqual(START)
  })
})

describe('movePiece', () => {
  test.each(Object.entries(START))(
    'moves the piece on %s (%s) to an empty square',
    (from, piece) => {
      const moved = movePiece(startPosition(), from, 'e4')
      expect(describePieces(moved)).toEqual(
        startWith({ [from]: null, e4: piece }),
      )
    },
  )

  test.each([
    ['a piece of the other colour', 'd1', 'd7', 'white queen'],
    ['a piece of the same colour', 'a1', 'b1', 'white rook'],
    ['the king of the other colour', 'h7', 'e1', 'black pawn'],
    ['the king of the same colour', 'd8', 'e8', 'black queen'],
  ])('replaces %s', (_name, from, to, piece) => {
    const moved = movePiece(startPosition(), from, to)
    expect(describePieces(moved)).toEqual(
      startWith({ [from]: null, [to]: piece }),
    )
  })

  test('lets the same colour move twice in a row', () => {
    const once = movePiece(startPosition(), 'e2', 'e4')
    const twice = movePiece(once, 'e4', 'e5')
    expect(describePieces(twice)).toEqual(
      startWith({ e2: null, e5: 'white pawn' }),
    )
  })

  test('returns the same object when `from` is empty', () => {
    const position = startPosition()
    expect(movePiece(position, 'e4', 'e5')).toBe(position)
    expect(movePiece(position, 'e4', 'e2')).toBe(position)
    expect(describePieces(position)).toEqual(START)
  })

  test('returns the same object when `from` is equal to `to`', () => {
    const position = startPosition()
    expect(movePiece(position, 'e2', 'e2')).toBe(position)
    expect(movePiece(position, 'e4', 'e4')).toBe(position)
    expect(describePieces(position)).toEqual(START)
  })

  test.each(['', 'e', 'e0', 'e9', 'i1', 'E2', '2e', 'e22', ' e2', 'e2\n'])(
    'throws when a square is %j',
    (square) => {
      const position = startPosition()
      expect(() => movePiece(position, square, 'e4')).toThrow('Not a square')
      expect(() => movePiece(position, 'e2', square)).toThrow('Not a square')
      // Also where a valid square would have changed nothing.
      expect(() => movePiece(position, 'e4', square)).toThrow('Not a square')
      expect(() => movePiece(position, square, square)).toThrow('Not a square')
    },
  )

  test('leaves the position it is given unchanged', () => {
    const pawn: Piece = { color: 'white', type: 'pawn' }
    const rook: Piece = { color: 'black', type: 'rook' }
    const position: Position = new Map([
      ['e2', pawn],
      ['e4', rook],
    ])
    const moved = movePiece(position, 'e2', 'e4')
    expect(moved).not.toBe(position)
    expect(describePieces(position)).toEqual({
      e2: 'white pawn',
      e4: 'black rook',
    })
  })
})
