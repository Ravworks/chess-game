import type { Color, GameState } from '../rules'
import type { CurrentGame } from './game'
import './panel.css'
import type { Sound } from './sound'

// Makes the panel beside the board, which says how the game stands and has the
// buttons.
export function createPanel(game: CurrentGame, sound: Sound): HTMLElement {
  const element = document.createElement('div')
  element.className = 'panel'

  const status = document.createElement('p')
  status.role = 'status' // screen readers say it aloud when it changes

  const claimDraw = createButton('Claim draw', () => game.claimDraw())
  const buttons = document.createElement('div')
  buttons.className = 'buttons'
  buttons.append(
    createButton('New game', () => game.startAgain()),
    createSoundButton(sound),
    claimDraw, // stays the last one, see panel.css
  )
  element.append(status, buttons)

  function show(): void {
    const { result, drawClaim } = game.state
    status.className = result ? 'status ended' : 'status'
    status.textContent = describe(game.state)
    claimDraw.hidden = !drawClaim
  }
  game.onEvent(show)
  show()
  return element
}

// The button keeps the name "Sound". Whether it is on is there to see, and screen
// readers get it from `aria-pressed`.
function createSoundButton(sound: Sound): HTMLButtonElement {
  const button = createButton('Sound', () => {
    sound.isOn = !sound.isOn
    show()
  })
  const onOrOff = document.createElement('span')
  onOrOff.ariaHidden = 'true'
  button.append(onOrOff)

  function show(): void {
    button.ariaPressed = `${sound.isOn}`
    onOrOff.textContent = sound.isOn ? ': on' : ': off'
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
