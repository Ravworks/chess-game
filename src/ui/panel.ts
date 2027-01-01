import type { GameState } from '../rules'
import type { CurrentGame } from './game'
import './panel.css'

// Makes the panel beside the board, which says how the game stands.
export function createPanel(game: CurrentGame): HTMLElement {
  const element = document.createElement('div')
  element.className = 'panel'

  const status = document.createElement('p')
  status.className = 'status'
  status.role = 'status' // screen readers say it aloud when it changes
  element.append(status)

  function show(): void {
    status.textContent = describe(game.state)
  }
  game.onEvent(show)
  show()
  return element
}

function describe({ turn, result }: GameState): string {
  if (result) return 'Game over' // #18 says how it ended
  return turn === 'white' ? 'White to move' : 'Black to move'
}
