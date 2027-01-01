// The official rules. chess.js knows how the pieces move. This file decides when
// a game ends, because chess.js ends it too early (see D-4 and D-5).
import { Chess, DEFAULT_POSITION } from 'chess.js'
import type { Square as ChessJsSquare } from 'chess.js'
import type {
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

// Counted in single moves, so 50 and 75 moves by each side.
const FIFTY_MOVES = 100
const SEVENTY_FIVE_MOVES = 150

const COLORS = { w: 'white', b: 'black' } as const
const TYPES = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
} as const satisfies Record<string, PieceType>
const PROMOTION_LETTERS = {
  queen: 'q',
  rook: 'r',
  bishop: 'b',
  knight: 'n',
} as const satisfies Record<PromotionType, string>

/**
 * Starts from the official starting position, or from a position in FEN.
 * Throws if the FEN is not valid.
 */
export function startGame(fen: string = DEFAULT_POSITION): GameState {
  return describeState(readFen(fen), new Map(), null)
}

/** Throws if the move is not one of `legalMoves`. */
export function playMove(state: GameState, move: Move): GameState {
  const legalMove = state.legalMoves.find(
    ({ from, to, promotion }) =>
      from === move.from && to === move.to && promotion === move.promotion,
  )
  if (!legalMove) throw new Error(`Not a legal move: ${JSON.stringify(move)}`)

  const { from, to, promotion } = legalMove
  const chess = new Chess(state.fen)
  chess.move({
    from,
    to,
    promotion: promotion && PROMOTION_LETTERS[promotion],
  })
  return describeState(chess, state.occurrences, legalMove)
}

/** Ends the game as a draw. Throws if `drawClaim` is null. */
export function claimDraw(state: GameState): GameState {
  if (!state.drawClaim) throw new Error('There is no draw to claim')
  return {
    ...state,
    legalMoves: [],
    result: { winner: null, reason: state.drawClaim },
    drawClaim: null,
  }
}

/** `earlier` is how often each position occurred before this one. */
function describeState(
  chess: Chess,
  earlier: ReadonlyMap<string, number>,
  lastMove: LegalMove | null,
): GameState {
  const fen = chess.fen()
  const key = repetitionKey(fen)
  const repetitions = (earlier.get(key) ?? 0) + 1
  const quietMoves = Number(fen.split(' ')[4]) // since a capture or pawn move
  const legalMoves = listLegalMoves(chess)
  const result = findResult(chess, legalMoves, repetitions, quietMoves)

  return {
    position: readPosition(chess),
    turn: COLORS[chess.turn()],
    legalMoves: result ? [] : legalMoves,
    isCheck: chess.isCheck(),
    result,
    drawClaim: result ? null : findDrawClaim(repetitions, quietMoves),
    lastMove,
    fen,
    occurrences: new Map(earlier).set(key, repetitions),
  }
}

// The order matters: if several reasons apply, the first one counts.
function findResult(
  chess: Chess,
  legalMoves: readonly LegalMove[],
  repetitions: number,
  quietMoves: number,
): Result | null {
  if (legalMoves.length === 0) {
    if (!chess.isCheck()) return { winner: null, reason: 'stalemate' }
    const winner: Color = chess.turn() === 'w' ? 'black' : 'white'
    return { winner, reason: 'checkmate' }
  }
  if (chess.isInsufficientMaterial()) {
    return { winner: null, reason: 'insufficient-material' }
  }
  if (repetitions >= 5) return { winner: null, reason: 'fivefold-repetition' }
  if (quietMoves >= SEVENTY_FIVE_MOVES) {
    return { winner: null, reason: 'seventy-five-moves' }
  }
  return null
}

function findDrawClaim(
  repetitions: number,
  quietMoves: number,
): DrawClaim | null {
  if (repetitions >= 3) return 'threefold-repetition'
  if (quietMoves >= FIFTY_MOVES) return 'fifty-moves'
  return null
}

/**
 * What makes two positions the same: the pieces, the side to move, the castling
 * rights and a real chance to take en passant. These are the first four fields of
 * the FEN that chess.js writes. The other two only count moves.
 */
function repetitionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ')
}

function listLegalMoves(chess: Chess): LegalMove[] {
  return chess.moves({ verbose: true }).map((move) => {
    const legalMove: LegalMove = {
      from: move.from,
      to: move.to,
      isCapture: move.captured !== undefined, // also set for en passant
    }
    if (move.promotion) {
      legalMove.promotion = TYPES[move.promotion] as PromotionType
    }
    return legalMove
  })
}

function readPosition(chess: Chess): Position {
  const position = new Map<Square, Piece>()
  for (const found of chess.board().flat()) {
    if (!found) continue
    const { square, color, type } = found
    position.set(square, { color: COLORS[color], type: TYPES[type] })
  }
  return position
}

// The fields after the pieces. The castling rights may not be empty.
const FEN_FIELDS =
  /^\S+ [wb] (?:-|(?=\S)K?Q?k?q?) (?:-|[a-h][36]) \d+ [1-9]\d*$/

/**
 * chess.js checks most of a FEN. It lets through fields that are missing or
 * misspelled, castling without the king and rook in place, and en passant without
 * a pawn to take. The last two would give impossible moves.
 */
function readFen(fen: string): Chess {
  if (!FEN_FIELDS.test(fen)) throw new Error(`Invalid FEN: "${fen}"`)
  const chess = new Chess(fen)

  const [, , castling, target] = fen.split(' ') as [
    string, string, string, ChessJsSquare | '-',
  ]

  // First, because `fen()` tries the capture, which would add a missing pawn.
  if (target !== '-') {
    const pawnSquare = target.replace('3', '4').replace('6', '5')
    const pawn = chess.get(pawnSquare as ChessJsSquare)
    if (pawn?.type !== 'p' || pawn.color === chess.turn() || chess.get(target)) {
      throw new Error(`Invalid FEN: no pawn to take en passant in "${fen}"`)
    }
  }

  // Changes no right by itself, but drops those of both sides that the pieces do
  // not allow.
  chess.setCastlingRights('w', {})
  if (chess.fen().split(' ')[2] !== castling) {
    throw new Error(`Invalid FEN: castling is not possible in "${fen}"`)
  }
  return chess
}
