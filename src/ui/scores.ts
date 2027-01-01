import { bots } from '../bots'
import type { Score, ScoredMove } from '../bots'
import type { Color } from '../rules'
import type { BotTurn, CurrentGame } from './game'
import { drawMove } from './move'
import './scores.css'

const MOST_OPTIONS = 5 // the move the bot played and up to four others

// Makes the list with the last move of a bot, the best other options, and the score the
// bot gave each of them. It only shows what the bot worked out.
export function createScores(game: CurrentGame): HTMLElement {
  const element = document.createElement('section') // has the role "region"
  element.className = 'scores'
  element.ariaLabel = 'Bot scores'

  function show(): void {
    const turn = game.lastBotTurn
    element.replaceChildren(...(turn ? drawTurn(turn) : [drawHint()]))
  }
  game.onEvent(show)
  show()
  return element
}

function drawHint(): HTMLElement {
  const hint = document.createElement('p')
  hint.textContent = 'The scores of the bot appear here after its move.'
  return hint
}

function drawTurn(turn: BotTurn): HTMLElement[] {
  const { options, equallyGood } = turn.choice

  // The name of the bot that made this move: another one may have been chosen since.
  const name = document.createElement('strong')
  name.textContent = bots.find((bot) => bot.name === turn.bot)?.label ?? turn.bot
  const count = document.createElement('span')
  count.dataset.equallyGood = `${equallyGood}`
  count.textContent = equallyGood === 1 ? '1 best move' : `${equallyGood} equally good`
  const heading = document.createElement('p')
  heading.className = 'heading'
  heading.append(name, count)

  const list = document.createElement('ol')
  list.append(
    ...options.slice(0, MOST_OPTIONS).map((option, index) => {
      const item = drawOption(turn, option)
      if (index === 0) item.dataset.played = 'true' // the bot plays the first one
      return item
    }),
  )
  return [heading, list]
}

function drawOption({ before }: BotTurn, { move, score }: ScoredMove): HTMLElement {
  const piece = before.position.get(move.from)
  if (!piece) throw new Error(`There is no piece on ${move.from}`)

  const item = document.createElement('li')
  item.dataset.option =
    move.from + move.to + (move.promotion ? `-${move.promotion}` : '')
  const scoreText = document.createElement('span')
  scoreText.dataset.score = ''
  scoreText.textContent = describeScore(score, before.turn)
  item.append(drawMove(move, piece.color, piece.type), scoreText)
  return item
}

function describeScore(score: Score, color: Color): string {
  switch (score.kind) {
    case 'chance':
      return `1 in ${score.oneIn}`
    case 'points':
      if (score.points === 0) return '0'
      return `${score.points > 0 ? '+' : '−'}${Math.abs(score.points)}`
    case 'checkmate': {
      if (score.winner !== color) return 'Gets checkmated'
      // Counted in moves of the bot itself: 3 single moves are 2 of its own.
      const ownMoves = (score.after + 1) / 2
      return ownMoves === 1 ? 'Checkmate' : `Checkmate in ${ownMoves}`
    }
  }
}
