import { bots } from '../bots'
import type { Color, GameState } from '../rules'
import type { CurrentGame } from './game'
import './panel.css'
import { createScores } from './scores'
import type { Sound } from './sound'

// Makes the panel beside the board, which says how the game stands, and has the
// controls and the scores of the bot.
export function createPanel(game: CurrentGame, sound: Sound): HTMLElement {
  const element = document.createElement('div')
  element.className = 'panel'

  const status = document.createElement('p')
  status.role = 'status' // screen readers say it aloud when it changes

  const scores = createScores(game)
  const claimDraw = createButton('Claim draw', () => game.claimDraw())
  const controls = document.createElement('div')
  controls.className = 'controls'
  controls.append(
    createButton('New game', () => game.startAgain()),
    createSwitch('Sound', sound.isOn, (isOn) => (sound.isOn = isOn)),
    createOpponentList(game),
    createSwitch('Scores', true, (isOn) => (scores.hidden = !isOn)),
    claimDraw, // stays the last one, see panel.css
  )
  // In a narrow window the scores go beside the rest, see panel.css.
  const main = document.createElement('div')
  main.append(status, controls)
  element.append(main, scores)

  function show(): void {
    const { result } = game.state
    status.className = result ? 'status ended' : 'status'
    status.textContent = describe(game.state)
    claimDraw.hidden = !game.canClaimDraw
  }
  game.onEvent(show)
  show()
  return element
}

// The list with the bots, for the side of Black. Nothing in it is selected if a person
// plays that side.
function createOpponentList(game: CurrentGame): HTMLElement {
  const label = document.createElement('label')
  label.className = 'opponent'
  const list = document.createElement('select')
  list.append(...bots.map((bot) => new Option(bot.label, bot.name)))
  label.append('Opponent', list)

  list.addEventListener('change', () => {
    const bot = bots.find(({ name }) => name === list.value)
    if (bot) game.setPlayer('black', bot.name)
  })
  function show(): void {
    list.selectedIndex = bots.findIndex(({ name }) => name === game.players.black)
  }
  game.onEvent(show)
  show()
  return label
}

// A button that turns something on and off. It keeps its name. Whether it is on is there
// to see, and screen readers get it from `aria-pressed`.
function createSwitch(
  name: string,
  isOnAtStart: boolean,
  onChange: (isOn: boolean) => void,
): HTMLButtonElement {
  let isOn = isOnAtStart
  const button = createButton(name, () => {
    isOn = !isOn
    onChange(isOn)
    show()
  })
  const onOrOff = document.createElement('span')
  onOrOff.ariaHidden = 'true'
  button.append(onOrOff)

  function show(): void {
    button.ariaPressed = `${isOn}`
    onOrOff.textContent = isOn ? ': on' : ': off'
  }
  show()
  return button
}

function createButton(name: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = name
  // A click leaves the keyboard focus alone. Otherwise a later press of the space bar
  // would press the button again, and "New game" would wipe the game.
  button.addEventListener('mousedown', (event) => event.preventDefault())
  button.addEventListener('click', onClick)
  return button
}

const COLOR_NAMES = { white: 'White', black: 'Black' } satisfies Record<Color, string>

// At most two lines in the panel.
const DRAWS = {
  stalemate: 'Draw by stalemate.',
  'insufficient-material': 'Draw. Too few pieces left to win.',
  'fivefold-repetition': 'Draw by five repetitions.',
  'seventy-five-moves': 'Draw by the 75-move rule.',
  'threefold-repetition': 'Draw by three repetitions.',
  'fifty-moves': 'Draw by the 50-move rule.',
}

function describe({ turn, result }: GameState): string {
  if (!result) return `${COLOR_NAMES[turn]} to move`
  if (result.winner) return `Checkmate. ${COLOR_NAMES[result.winner]} wins.`
  return DRAWS[result.reason]
}
