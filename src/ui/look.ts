import type { settings } from '../settings'

// Passes the settings to the style sheets, which use them as CSS variables.
export function applyLook(look: typeof settings): void {
  const variables = {
    '--page-color': look.pageColor,
    '--light-square-color': look.lightSquareColor,
    '--dark-square-color': look.darkSquareColor,
    '--selected-square-color': look.selectedSquareColor,
    '--last-move-square-color': look.lastMoveSquareColor,
    '--legal-move-color': look.legalMoveColor,
    '--legal-move-size': `${look.legalMoveSize * 100}%`,
    '--capture-color': look.captureColor,
    '--capture-free-size': `${look.captureFreeSize * 100}%`,
    '--check-color': look.checkColor,
    '--check-size': `${look.checkSize}`,
    '--check-blur': `${look.checkBlur}`,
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
    '--panel-width': `${look.panelWidth}px`,
    '--panel-text-color': look.panelTextColor,
    '--panel-text-size': `${look.panelTextSize}px`,
    '--scores-text-size': `${look.scoresTextSize}px`,
    '--played-option-color': look.playedOptionColor,
    '--written-piece-size': `${look.writtenPieceSize}px`,
    '--button-color': look.buttonColor,
    '--button-hover-color': look.buttonHoverColor,
    '--button-line-color': look.buttonLineColor,
    '--window-margin': `${look.windowMargin}px`,
    '--board-corner-radius': `${look.boardCornerRadius}px`,
  }
  for (const [name, value] of Object.entries(variables)) {
    document.documentElement.style.setProperty(name, value)
  }
}
