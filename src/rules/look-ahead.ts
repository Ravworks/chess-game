// A fast way to try moves and take them back, for a bot that looks ahead (see D-16).
// It knows how the pieces move by itself. The moves that are really played go
// through `playMove`, and the tests compare the two.
import type {
  Color,
  GameState,
  Move,
  PieceType,
  PromotionType,
  Square,
} from './types'

export type LookAheadMove = Move & {
  readonly captured: PieceType | null // 'pawn' for en passant
}

/**
 * One position that changes with each move, unlike a GameState. It knows nothing of
 * repetitions or the 50 and 75 moves.
 */
export type LookAhead = {
  readonly turn: Color
  legalMoves(): LookAheadMove[]     // empty at checkmate and stalemate
  hasLegalMove(): boolean           // the same as legalMoves().length > 0, but faster
  isCheck(): boolean
  isInsufficientMaterial(): boolean // the same answer as `startGame` and `playMove`
  play(move: LookAheadMove): void   // only a move that legalMoves() gave for this position
  undo(): void                      // takes back the last play(), throws if there is none
}

// --- The board ---------------------------------------------------------------
// The board is a row of numbers. A piece is its type, positive for White and
// negative for Black, so -QUEEN is a black queen. That makes a side 1 or -1.
type Side = 1 | -1
const WHITE = 1
const BLACK = -1

const EMPTY = 0
const PAWN = 1
const KNIGHT = 2
const BISHOP = 3
const ROOK = 4
const QUEEN = 5
const KING = 6

const TYPES: readonly (PieceType | null)[] = [
  null, 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king',
]
const FEN_LETTERS = ' pnbrqk' // in the same order
const PROMOTIONS: readonly PromotionType[] = ['queen', 'rook', 'bishop', 'knight']

// A square is 16 * row + column, both from 0, so a1 is 0, b1 is 1 and a2 is 16.
// Only 8 of every 16 columns exist. A step over any edge of the board lands on a
// number that is not a square, which `isOnBoard` sees at once.
const BOARD_SIZE = 128
const isOnBoard = (square: number) => (square & 0x88) === 0
const rowOf = (square: number) => square >> 4
const columnOf = (square: number) => square & 7

const UP = 16
const RIGHT = 1
const STRAIGHT = [UP, -UP, RIGHT, -RIGHT]
const DIAGONAL = [UP + RIGHT, UP - RIGHT, -UP + RIGHT, -UP - RIGHT]
const ALL_DIRECTIONS = [...STRAIGHT, ...DIAGONAL]
const KNIGHT_JUMPS = [
  2 * UP + RIGHT, 2 * UP - RIGHT, -2 * UP + RIGHT, -2 * UP - RIGHT,
  UP + 2 * RIGHT, UP - 2 * RIGHT, -UP + 2 * RIGHT, -UP - 2 * RIGHT,
]

// Names and numbers of the squares.
const SQUARES: number[] = []
const NAMES: Square[] = []
const NUMBERS = new Map<Square, number>()
for (let square = 0; square < BOARD_SIZE; square++) {
  if (!isOnBoard(square)) continue
  const name = 'abcdefgh'.charAt(columnOf(square)) + (rowOf(square) + 1)
  SQUARES.push(square)
  NAMES[square] = name
  NUMBERS.set(name, square)
}
const numberOf = (name: Square) => NUMBERS.get(name)!

// A castling right is lost once a piece leaves or reaches one of its two squares.
type CastlingRight = { letter: string; side: Side; king: number; rook: number }
const CASTLING: readonly CastlingRight[] = [
  { letter: 'K', side: WHITE, king: numberOf('e1'), rook: numberOf('h1') },
  { letter: 'Q', side: WHITE, king: numberOf('e1'), rook: numberOf('a1') },
  { letter: 'k', side: BLACK, king: numberOf('e8'), rook: numberOf('h8') },
  { letter: 'q', side: BLACK, king: numberOf('e8'), rook: numberOf('a8') },
]

// A move on the board, with what is needed to take it back.
type Step = {
  from: number
  to: number
  piece: number
  captured: number   // EMPTY if nothing was
  capturedAt: number // differs from `to` for en passant
}

// --- Looking ahead -----------------------------------------------------------

/** Starts from the position of this state, which it never changes. */
export function startLookAhead(state: GameState): LookAhead {
  const [pieces, turn, castling, target] = state.fen.split(' ') as [
    string, string, string, string,
  ]
  const board = readPieces(pieces)
  let side: Side = turn === 'w' ? WHITE : BLACK
  let rights = CASTLING.filter(({ letter }) => castling.includes(letter))
  // The square that a pawn has just stepped over.
  let enPassant: number | null = target === '-' ? null : numberOf(target)

  const history: {
    step: Step
    rights: CastlingRight[]
    enPassant: number | null
  }[] = []

  /** Moves the piece, and the rook when castling, but does not promote. */
  function move(from: number, to: number): Step {
    const piece = board[from]!
    const isPawn = piece === PAWN * side
    const capturedAt = isPawn && to === enPassant ? to - UP * side : to
    const captured = board[capturedAt]!
    board[capturedAt] = EMPTY
    board[from] = EMPTY
    board[to] = piece
    if (isCastling(piece, from, to)) moveRook(from, to, false)
    return { from, to, piece, captured, capturedAt }
  }

  function takeBack({ from, to, piece, captured, capturedAt }: Step): void {
    if (isCastling(piece, from, to)) moveRook(from, to, true)
    board[to] = EMPTY
    board[capturedAt] = captured
    board[from] = piece
  }

  /** Puts the rook beside the king that castles, or back in its corner. */
  function moveRook(kingFrom: number, kingTo: number, back: boolean): void {
    const corner = kingTo > kingFrom ? kingFrom + 3 : kingFrom - 4
    const beside = (kingFrom + kingTo) / 2
    const [from, to] = back ? [beside, corner] : [corner, beside]
    board[to] = board[from]!
    board[from] = EMPTY
  }

  /** Whether `by` could take a piece of the other side on this square. */
  function isAttacked(square: number, by: Side): boolean {
    const behind = square - UP * by // where a pawn of `by` comes from
    if (
      isPieceAt(behind - RIGHT, PAWN * by) ||
      isPieceAt(behind + RIGHT, PAWN * by)
    ) {
      return true
    }
    for (const jump of KNIGHT_JUMPS) {
      if (isPieceAt(square + jump, KNIGHT * by)) return true
    }
    for (const direction of ALL_DIRECTIONS) {
      if (isPieceAt(square + direction, KING * by)) return true
    }
    return (
      isAttackedAlong(STRAIGHT, square, ROOK * by, QUEEN * by) ||
      isAttackedAlong(DIAGONAL, square, BISHOP * by, QUEEN * by)
    )
  }

  function isPieceAt(square: number, piece: number): boolean {
    return isOnBoard(square) && board[square] === piece
  }

  /** Whether the first piece in one of these directions is one of these two. */
  function isAttackedAlong(
    directions: readonly number[],
    square: number,
    slider: number,
    queen: number,
  ): boolean {
    for (const direction of directions) {
      let at = square + direction
      while (isOnBoard(at) && board[at] === EMPTY) at += direction
      if (isPieceAt(at, slider) || isPieceAt(at, queen)) return true
    }
    return false
  }

  function isKingAttacked(): boolean {
    return isAttacked(board.indexOf(KING * side), opponentOf(side))
  }

  /** Where the piece on `from` may go, if its king did not matter. */
  function targetsFrom(from: number): number[] {
    const targets: number[] = []
    const type = board[from]! * side

    /** Adds the squares in each direction, up to and including a capture. */
    function addTargets(directions: readonly number[], isSlider: boolean) {
      for (const direction of directions) {
        let to = from + direction
        while (isOnBoard(to) && board[to]! * side <= 0) {
          targets.push(to)
          if (!isSlider || board[to] !== EMPTY) break
          to += direction
        }
      }
    }

    if (type === PAWN) addPawnTargets(from, targets)
    else if (type === KNIGHT) addTargets(KNIGHT_JUMPS, false)
    else if (type === BISHOP) addTargets(DIAGONAL, true)
    else if (type === ROOK) addTargets(STRAIGHT, true)
    else if (type === QUEEN) addTargets(ALL_DIRECTIONS, true)
    else if (type === KING) {
      addTargets(ALL_DIRECTIONS, false)
      addCastlingTargets(targets)
    }
    return targets
  }

  function addPawnTargets(from: number, targets: number[]): void {
    const forward = UP * side
    const homeRow = side === WHITE ? 1 : 6
    if (board[from + forward] === EMPTY) {
      targets.push(from + forward)
      if (rowOf(from) === homeRow && board[from + 2 * forward] === EMPTY) {
        targets.push(from + 2 * forward)
      }
    }
    for (const to of [from + forward - RIGHT, from + forward + RIGHT]) {
      if (!isOnBoard(to)) continue
      if (board[to]! * side < 0 || to === enPassant) targets.push(to)
    }
  }

  // The square where the king arrives is checked with all other moves.
  function addCastlingTargets(targets: number[]): void {
    for (const right of rights) {
      if (right.side !== side) continue
      const { king, rook } = right
      const direction = rook > king ? RIGHT : -RIGHT
      if (
        isFreeBetween(king, rook, direction) &&
        !isAttacked(king, opponentOf(side)) &&
        !isAttacked(king + direction, opponentOf(side))
      ) {
        targets.push(king + 2 * direction)
      }
    }
  }

  function isFreeBetween(from: number, to: number, direction: number): boolean {
    for (let at = from + direction; at !== to; at += direction) {
      if (board[at] !== EMPTY) return false
    }
    return true
  }

  /** Whether the own king is safe after this move. */
  function isSafe(from: number, to: number): boolean {
    const step = move(from, to)
    const safe = !isKingAttacked()
    takeBack(step)
    return safe
  }

  return {
    get turn() {
      return side === WHITE ? 'white' : 'black'
    },

    legalMoves() {
      const moves: LookAheadMove[] = []
      for (const from of SQUARES) {
        if (board[from]! * side <= 0) continue
        const isPawn = board[from] === PAWN * side
        for (const to of targetsFrom(from)) {
          if (!isSafe(from, to)) continue
          const captured =
            isPawn && to === enPassant ? 'pawn' : TYPES[Math.abs(board[to]!)]!
          const found = { from: NAMES[from]!, to: NAMES[to]!, captured }
          if (isPawn && (rowOf(to) === 0 || rowOf(to) === 7)) {
            for (const promotion of PROMOTIONS) {
              moves.push({ ...found, promotion })
            }
          } else {
            moves.push(found)
          }
        }
      }
      return moves
    },

    hasLegalMove() {
      for (const from of SQUARES) {
        if (board[from]! * side <= 0) continue
        for (const to of targetsFrom(from)) {
          if (isSafe(from, to)) return true
        }
      }
      return false
    },

    isCheck: isKingAttacked,

    // True for a single knight, or any number of bishops that all stand on squares
    // of one colour.
    isInsufficientMaterial() {
      let knights = 0
      const bishops = [0, 0] // on dark and on light squares
      for (const square of SQUARES) {
        const type = Math.abs(board[square]!)
        if (type === EMPTY || type === KING) continue
        if (type === KNIGHT) knights++
        else if (type === BISHOP) {
          bishops[(rowOf(square) + columnOf(square)) % 2]!++
        } else return false
      }
      const [dark, light] = bishops as [number, number]
      if (knights > 0) return knights === 1 && dark + light === 0
      return dark === 0 || light === 0
    },

    play(chosen) {
      const from = numberOf(chosen.from)
      const to = numberOf(chosen.to)
      const step = move(from, to)
      history.push({ step, rights, enPassant })

      if (chosen.promotion) {
        board[to] = TYPES.indexOf(chosen.promotion) * side
      }
      const isLost = ({ king, rook }: CastlingRight) =>
        from === king || from === rook || to === king || to === rook
      if (rights.some(isLost)) {
        rights = rights.filter((right) => !isLost(right))
      }
      const isDoubleStep =
        step.piece === PAWN * side && Math.abs(to - from) === 2 * UP
      enPassant = isDoubleStep ? (from + to) / 2 : null
      side = opponentOf(side)
    },

    undo() {
      const last = history.pop()
      if (!last) throw new Error('There is no move to take back')
      takeBack(last.step)
      rights = last.rights
      enPassant = last.enPassant
      side = opponentOf(side)
    },
  }
}

function opponentOf(side: Side): Side {
  return side === WHITE ? BLACK : WHITE
}

function isCastling(piece: number, from: number, to: number): boolean {
  return Math.abs(piece) === KING && Math.abs(to - from) === 2 * RIGHT
}

/** Reads the first field of a FEN: the rows from 8 to 1, each from a to h. */
function readPieces(text: string): number[] {
  const board: number[] = Array(BOARD_SIZE).fill(EMPTY)
  text.split('/').forEach((row, index) => {
    let square = numberOf('a8') - index * UP
    for (const letter of row) {
      const type = FEN_LETTERS.indexOf(letter.toLowerCase())
      if (type === -1) {
        square += Number(letter) // this many empty squares
      } else {
        board[square] = letter === letter.toLowerCase() ? -type : type
        square++
      }
    }
  })
  return board
}
