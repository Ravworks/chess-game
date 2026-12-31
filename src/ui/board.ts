import type { Position, Square } from '../rules/types'
import './board.css'
import { drawPiece, pieceName } from './pieces'

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] // the columns, from the left
const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'] // the rows, from the top

export type Board = {
  element: HTMLElement
  // Draws this position in place of the one that is on the board.
  show(position: Position): void
}

// Makes an empty board, seen from White's side.
export function createBoard(): Board {
  const element = document.createElement('div')
  element.className = 'board'

  const squares = new Map<Square, HTMLElement>()
  ranks.forEach((rank, row) => {
    element.append(createLabel('rank', rank))
    files.forEach((file, column) => {
      const square = document.createElement('div')
      const isLight = (row + column) % 2 === 0 // the top left corner is light
      square.className = `square ${isLight ? 'light' : 'dark'}`
      square.dataset.square = file + rank
      squares.set(file + rank, square)
      element.append(square)
    })
  })
  element.append(...files.map((file) => createLabel('file', file)))

  return {
    element,
    show(position) {
      for (const [name, square] of squares) {
        const piece = position.get(name)
        if (piece) {
          square.dataset.piece = pieceName(piece)
          square.replaceChildren(drawPiece(piece))
        } else {
          delete square.dataset.piece
          square.replaceChildren()
        }
      }
    },
  }
}

function createLabel(kind: 'file' | 'rank', text: string): HTMLElement {
  const label = document.createElement('div')
  label.className = `label ${kind}`
  label.textContent = text
  return label
}
