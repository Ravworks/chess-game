import type { Color, LegalMove, PieceType } from '../rules'
import './move.css'
import { drawPiece } from './pieces'

// How a move is written for the player: a small piece with the square it leaves and the
// one it goes to, "×" in between for a capture, and the new piece after a promotion.
// A temporary form, until the player chooses one. The move list of M4 will use it too.
export function drawMove(move: LegalMove, color: Color, type: PieceType): HTMLElement {
  const element = document.createElement('span')
  element.className = 'written-move'

  const sign = document.createElement('span')
  sign.textContent = move.isCapture ? '×' : '→'
  sign.role = 'img' // so that screen readers say a word instead of the sign
  sign.ariaLabel = move.isCapture ? 'takes' : 'to'

  element.append(drawPiece({ color, type }), move.from, sign, move.to)
  if (move.promotion) element.append(drawPiece({ color, type: move.promotion }))
  return element
}
