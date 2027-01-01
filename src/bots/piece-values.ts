import type { PieceType } from '../rules'

/** What each piece is worth to a bot, in points (see D-9). */
export const PIECE_VALUES: Readonly<Record<PieceType, number>> = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0, // never taken, and both sides always have one
}
