// The types from the Interfaces section of docs/spec.md.
export type Color = 'white' | 'black'
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
export type Piece = { color: Color; type: PieceType }
export type Square = string                       // 'a1' to 'h8'
export type Position = ReadonlyMap<Square, Piece> // empty squares are left out

export type PromotionType = 'queen' | 'rook' | 'bishop' | 'knight'
export type Move = { from: Square; to: Square; promotion?: PromotionType }

// A move that is allowed, or was played. Castling is the move of the king. A
// promotion is four legal moves, one for each piece.
export type LegalMove = Move & { isCapture: boolean } // also true for en passant

export type DrawClaim = 'threefold-repetition' | 'fifty-moves'
export type Result =
  | { winner: Color; reason: 'checkmate' }
  | {
      winner: null
      reason:
        | 'stalemate'
        | 'insufficient-material'
        | 'fivefold-repetition'
        | 'seventy-five-moves'
        | DrawClaim // ended by claimDraw
    }

export type GameState = {
  readonly position: Position
  readonly turn: Color
  readonly legalMoves: readonly LegalMove[] // empty once the game has ended
  readonly isCheck: boolean                 // also true at checkmate
  readonly result: Result | null            // null while the game goes on
  readonly drawClaim: DrawClaim | null      // null if none, or once the game has ended
  readonly lastMove: LegalMove | null       // null before the first move

  // Only for src/rules itself. Nothing outside it may use these.
  readonly fen: string
  readonly occurrences: ReadonlyMap<string, number> // see `repetitionKey` in game.ts
}
