// Starts the game page.
import { readAddress } from './address'
import { settings } from './settings'
import { createBoard } from './ui/board'
import { letBotsPlay } from './ui/bot-turns'
import { createGame } from './ui/game'
import { applyLook } from './ui/look'
import { letPlayerMove } from './ui/moving'
import { createPanel } from './ui/panel'
import { createSound } from './ui/sound'

const app = document.querySelector('#app')
if (!app) throw new Error('index.html has no element with id "app"')

const { start, opponent, random } = readAddress(window.location.search)
const game = createGame(start, { white: 'person', black: opponent })

applyLook(settings)
const sound = createSound()
game.onEvent((event) => sound.play(event))

const board = createBoard()
app.append(board.element, createPanel(game, sound))
letPlayerMove(board, game)
letBotsPlay(game, random)
