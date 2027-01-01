// Starts the game page.
import { startPosition } from './rules'
import { settings } from './settings'
import { createBoard } from './ui/board'
import { applyLook } from './ui/look'
import { letPlayerMove } from './ui/moving'

const app = document.querySelector('#app')
if (!app) throw new Error('index.html has no element with id "app"')

applyLook(settings)
const board = createBoard()
app.append(board.element)
letPlayerMove(board, startPosition())
