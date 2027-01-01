// Everything the rest of the game may use from the rules.
export type {
  Color,
  DrawClaim,
  GameState,
  LegalMove,
  Move,
  Piece,
  PieceType,
  Position,
  PromotionType,
  Result,
  Square,
} from './types'
export { claimDraw, playMove, startGame } from './game'
export type { LookAhead, LookAheadMove } from './look-ahead'
export { startLookAhead } from './look-ahead'
