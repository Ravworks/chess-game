// The types from the Interfaces section of docs/spec.md.
export type Color = 'white' | 'black'
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
export type Piece = { color: Color; type: PieceType }
export type Square = string                       // 'a1' to 'h8'
export type Position = ReadonlyMap<Square, Piece> // empty squares are left out
