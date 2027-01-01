// Lets the bots make their moves, each after a short pause.
import { bots } from '../bots'
import type { Bot } from '../bots'
import type { GameState } from '../rules'
import { settings } from '../settings'
import type { CurrentGame } from './game'

// Also starts at once if a bot has the move now.
export function letBotsPlay(game: CurrentGame, random: () => number): void {
  let waitingIn: GameState | null = null // the state in which the last pause began

  function wait(): void {
    const before = game.state
    // Another event in the same state, such as choosing another bot, does not start
    // the pause again.
    if (!botToMove(game) || waitingIn === before) return
    waitingIn = before

    setTimeout(() => {
      if (game.state !== before) return // such as after "New game"
      waitingIn = null
      const bot = botToMove(game) // perhaps another one than when the pause began
      if (!bot) return
      const choice = bot.choose(before, random)
      game.playBotTurn({ bot: bot.name, before, choice })
    }, settings.botPause)
  }

  game.onEvent(wait)
  wait()
}

/** The bot that has the move, or null if a person has it or the game has ended. */
function botToMove({ state, players }: CurrentGame): Bot | null {
  const player = players[state.turn]
  if (state.result || player === 'person') return null
  const bot = bots.find(({ name }) => name === player)
  if (!bot) throw new Error(`There is no bot with the name ${player}`)
  return bot
}
