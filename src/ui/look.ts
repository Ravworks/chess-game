import type { settings } from '../settings'

// Passes the settings to the style sheets, which use them as CSS variables.
export function applyLook(look: typeof settings): void {
  const variables = {
    '--design-width': `${look.designWidth}`,
    '--design-height': `${look.designHeight}`,
    '--least-square-size': `${look.leastSquareSize}px`,
    '--low-panel-height': `${look.lowPanelHeight}px`,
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
    '--label-space': `round(${inUnits(look.labelSpace)}, 1px)`,
    '--label-text-size': inUnits(look.labelTextSize),
    '--panel-width': inUnits(look.panelWidth),
    '--panel-text-color': look.panelTextColor,
    '--panel-text-size': inUnits(look.panelTextSize),
    '--scores-text-size': inUnits(look.scoresTextSize),
    '--played-option-color': look.playedOptionColor,
    '--written-piece-size': inUnits(look.writtenPieceSize),
    '--button-color': look.buttonColor,
    '--button-hover-color': look.buttonHoverColor,
    '--button-line-color': look.buttonLineColor,
    '--window-margin': inUnits(look.windowMargin),
    '--board-corner-radius': inUnits(look.boardCornerRadius),
  }
  for (const [name, value] of Object.entries(variables)) {
    document.documentElement.style.setProperty(name, value)
  }
}

// A size in pixels of the design, which grow in a window larger than the design. See
// --unit in board.css.
function inUnits(size: number): string {
  return `calc(${size} * var(--unit))`
}
