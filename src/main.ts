// Starts the game page.
import type { Position } from './rules/types'
import { settings } from './settings'
import { createBoard } from './ui/board'
import { applyLook } from './ui/look'

const app = document.querySelector('#app')
if (!app) throw new Error('index.html has no element with id "app"')

// Not a real game: one of each piece, to judge the board by. Issue #5 replaces it
// with the starting position from src/rules.
const testPosition: Position = new Map([
  ['b8', { color: 'black', type: 'rook' }],
  ['g8', { color: 'black', type: 'king' }],
  ['d7', { color: 'black', type: 'queen' }],
  ['g7', { color: 'black', type: 'pawn' }],
  ['c6', { color: 'black', type: 'knight' }],
  ['e6', { color: 'black', type: 'bishop' }],
  ['c4', { color: 'white', type: 'bishop' }],
  ['e4', { color: 'white', type: 'pawn' }],
  ['f3', { color: 'white', type: 'knight' }],
  ['e2', { color: 'white', type: 'queen' }],
  ['d1', { color: 'white', type: 'rook' }],
  ['g1', { color: 'white', type: 'king' }],
])

applyLook(settings)
const board = createBoard()
board.show(testPosition)
app.append(board.element)
