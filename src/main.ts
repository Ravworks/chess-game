// Starts the game page.
import { startGame } from './rules'
import { settings } from './settings'
import { createBoard } from './ui/board'
import { createGame } from './ui/game'
import { applyLook } from './ui/look'
import { letPlayerMove } from './ui/moving'
import { createPanel } from './ui/panel'
import { createSound } from './ui/sound'

const app = document.querySelector('#app')
if (!app) throw new Error('index.html has no element with id "app"')

// Only the tests open the page with a position, as /?position=<FEN>.
const position = new URLSearchParams(window.location.search).get('position')
const game = createGame(startGame(position ?? undefined))

applyLook(settings)
const sound = createSound()
game.onEvent((event) => sound.play(event))

const board = createBoard()
app.append(board.element, createPanel(game, sound))
letPlayerMove(board, game)
