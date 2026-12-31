import type { Piece } from '../rules/types'

// The text of every picture in pieces/, by path: './pieces/white-king.svg'.
const pictures = import.meta.glob<string>('./pieces/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// Such as 'white-king': the value of data-piece, and the name of the picture.
export function pieceName(piece: Piece): string {
  return `${piece.color}-${piece.type}`
}

// The picture is part of the page instead of an <img>, so that the colours in
// src/settings.ts can reach it.
export function drawPiece(piece: Piece): HTMLElement {
  const picture = pictures[`./pieces/${pieceName(piece)}.svg`]
  if (!picture) throw new Error(`There is no picture of a ${pieceName(piece)}`)

  const element = document.createElement('div')
  element.className = `piece ${piece.color}`
  element.role = 'img'
  element.ariaLabel = `${piece.color} ${piece.type}`
  element.innerHTML = picture
  return element
}
