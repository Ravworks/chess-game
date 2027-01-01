import type { Piece, PieceType, Position, Square } from './types'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

// The pieces behind the pawns, from the a-file to the h-file.
const BACK_RANK: Record<(typeof FILES)[number], PieceType> = {
  a: 'rook',
  b: 'knight',
  c: 'bishop',
  d: 'queen',
  e: 'king',
  f: 'bishop',
  g: 'knight',
  h: 'rook',
}

/** The official starting position, with all 32 pieces. */
export function startPosition(): Position {
  const position = new Map<Square, Piece>()
  for (const file of FILES) {
    position.set(`${file}1`, { color: 'white', type: BACK_RANK[file] })
    position.set(`${file}2`, { color: 'white', type: 'pawn' })
    position.set(`${file}7`, { color: 'black', type: 'pawn' })
    position.set(`${file}8`, { color: 'black', type: BACK_RANK[file] })
  }
  return position
}

/**
 * Returns a new position with the piece moved, replacing any piece on `to`.
 * Returns the same object if `from` is empty or equal to `to`. Throws if a
 * square is not 'a1' to 'h8'. There are no turns or chess rules yet.
 */
export function movePiece(
  position: Position,
  from: Square,
  to: Square,
): Position {
  checkSquare(from)
  checkSquare(to)

  const piece = position.get(from)
  if (!piece || from === to) return position

  const next = new Map(position)
  next.delete(from)
  next.set(to, piece)
  return next
}

function checkSquare(square: Square): void {
  if (!/^[a-h][1-8]$/.test(square)) {
    throw new Error(`Not a square from a1 to h8: "${square}"`)
  }
}
