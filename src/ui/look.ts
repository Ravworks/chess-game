import type { settings } from '../settings'

// Passes the settings to board.css, which uses them as CSS variables.
export function applyLook(look: typeof settings): void {
  const variables = {
    '--page-color': look.pageColor,
    '--light-square-color': look.lightSquareColor,
    '--dark-square-color': look.darkSquareColor,
    '--selected-square-color': look.selectedSquareColor,
    '--label-color': look.labelColor,
    '--white-piece-color': look.whitePieceColor,
    '--white-piece-line-color': look.whitePieceLineColor,
    '--black-piece-color': look.blackPieceColor,
    '--black-piece-line-color': look.blackPieceLineColor,
    '--black-piece-detail-color': look.blackPieceDetailColor,
    '--piece-size': `${look.pieceSize * 100}%`,
    '--dragged-piece-scale': `${look.draggedPieceScale}`,
    '--label-space': `${look.labelSpace}px`,
    '--label-text-size': `${look.labelTextSize}px`,
    '--window-margin': `${look.windowMargin}px`,
    '--board-corner-radius': `${look.boardCornerRadius}px`,
  }
  for (const [name, value] of Object.entries(variables)) {
    document.documentElement.style.setProperty(name, value)
  }
}
