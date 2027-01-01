// Every value that changes how the game looks, sounds and feels, in one place.
// Change one, save, and the page shows it at once.
export const settings = {
  // The size of the window this page was designed for, in pixels. In a window that is
  // larger in both directions, or when zoomed out, everything grows together. All sizes
  // in pixels below are for a window up to this size.
  designWidth: 1252,
  designHeight: 950,

  // The page around the board. Keep it quiet, so that the board stands out.
  pageColor: '#f3f1ea',

  // The two kinds of squares. The pieces must stay easy to see on both.
  lightSquareColor: '#ecebdc',
  darkSquareColor: '#8ea488',

  // The square of the selected piece, or of the piece that is being dragged.
  selectedSquareColor: '#dcc873',

  // The two squares of the last move: where the piece came from and where it went.
  lastMoveSquareColor: '#a9c3cf',

  // The dot on an empty square where the selected piece may go.
  legalMoveColor: '#48624e',

  // The width of that dot, as a part of its square.
  legalMoveSize: 0.28,

  // The corners of a square where the selected piece may capture.
  captureColor: '#c4694f',

  // How much of the square stays free of those corners, as the width of a circle in
  // the middle. 1 touches the edges of the square, higher leaves smaller corners.
  captureFreeSize: 1.06,

  // The glow along the edges of the square of a king in check.
  checkColor: '#c2402f',

  // How far that glow is solid from the edge, and how wide it then fades out on both
  // sides of that line, as parts of a square.
  checkSize: 0.08,
  checkBlur: 0.3,

  // The letters and numbers along the edges of the board.
  labelColor: '#5f6b5c',

  // White's pieces: the inside, and the lines around and inside them.
  whitePieceColor: '#fffefa',
  whitePieceLineColor: '#2b2d2a',

  // Black's pieces: the inside, the line around them, and the lines inside them.
  blackPieceColor: '#363a37',
  blackPieceLineColor: '#1d1f1d',
  blackPieceDetailColor: '#ecebdc',

  // The height and width of a piece, as a part of its square. 1 fills the square.
  pieceSize: 0.92,

  // How much larger a piece is while it is dragged. 1 keeps it the same.
  draggedPieceScale: 1.1,

  // How far the mouse moves with the button down before it is a drag instead of a
  // click, in pixels. Higher forgives an unsteady click, lower picks up sooner.
  dragStartDistance: 5,

  // The strip beside the board that holds the letters and numbers, in pixels.
  labelSpace: 28,

  // The height of the letters and numbers, in pixels.
  labelTextSize: 14,

  // The panel beside the board. It always keeps this width, in pixels, so that the
  // board does not move when the text changes. Wide enough for the longest score.
  panelWidth: 276,
  panelTextColor: '#3f473d',
  panelTextSize: 18, // in pixels

  // The scores of the bot, below the buttons: the height of the text in pixels, and the
  // colour behind the move it played, which fits the squares of the last move.
  scoresTextSize: 15,
  playedOptionColor: '#d3e0e5',

  // The height and width of the small pieces in a written move, in pixels.
  writtenPieceSize: 22,

  // The buttons in the panel: the inside, the inside under the mouse, and the line
  // around them.
  buttonColor: '#faf9f4',
  buttonHoverColor: '#e4e8dc',
  buttonLineColor: '#a9b5a2',

  // The least empty space between the board with its labels and the edge of the
  // window, in pixels. The board is as large as the rest of the window allows.
  windowMargin: 16,

  // The least height and width of a square, in pixels. In a window too small for that,
  // the page scrolls.
  leastSquareSize: 24,

  // The height of the panel when it is below the board in a narrow window, in pixels.
  // The board leaves this much room for it, if it can.
  lowPanelHeight: 212,

  // How round the corners of the board are, in pixels. 0 is square.
  boardCornerRadius: 4,

  // How long a bot waits before it moves, in milliseconds. Long enough to see your own
  // move first, short enough not to wait for it.
  botPause: 600,

  // How loud all sounds are. 1 plays the files in src/ui/sounds as they are, 0.5 at
  // half of that, and 0 is silent.
  soundVolume: 1,
}
