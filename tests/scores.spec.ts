import type { Page } from '@playwright/test'
import { bots, createRandom } from '../src/bots'
import type { BotName } from '../src/bots'
import { playMove, startGame } from '../src/rules'
import type { GameState, LegalMove } from '../src/rules'
import { settings } from '../src/settings'
import { boxOf, click, drag, openPage, SIZES, squareOf } from './helpers'
import { expect, test } from './test'

test.describe.configure({ mode: 'parallel' })

const PAUSE = settings.botPause

// After any move of Black, White gives checkmate on e8. Most are promotions.
const LOST = '7k/5p1p/7P/8/8/8/p3R2K/1N6 b - - 99 90'

const statusOf = (page: Page) => page.getByRole('status')
const opponentOf = (page: Page) => page.getByRole('combobox', { name: 'Opponent' })
const buttonOf = (page: Page, name: string) => page.getByRole('button', { name })
const scoresOf = (page: Page) => page.getByRole('region', { name: 'Bot scores' })
const optionsOf = (page: Page) => scoresOf(page).locator('[data-option]')

// Time on the page stands still, except when a test lets it go on.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(1000)
})

/** Writes a move as in data-option: 'g8f6' or 'a2a1-queen'. */
function write({ from, to, promotion }: LegalMove): string {
  return from + to + (promotion ? `-${promotion}` : '')
}

/** What the bot with this name chooses here, if this is its first turn with this seed. */
function choose(name: BotName, state: GameState, seed: number) {
  return bots.find((bot) => bot.name === name)!.choose(state, createRandom(seed))
}

/** The moves in the panel from top to bottom, each as 'g8f6 1 in 20'. */
function readOptions(page: Page) {
  return optionsOf(page).evaluateAll((options) =>
    (options as HTMLElement[]).map((option) => {
      const score = option.querySelector('[data-score]')?.textContent
      return `${option.dataset.option} ${score}`
    }),
  )
}

/** The first move in the panel, and no other, is the one that was played on the board. */
async function expectPlayedOnTop(page: Page) {
  const played = scoresOf(page).locator('[data-played="true"]')
  await expect(played).toHaveCount(1)
  const move = await optionsOf(page).first().getAttribute('data-option')
  await expect(played).toHaveAttribute('data-option', move!)
  const squares = (end: string) => page.locator(`[data-last-move="${end}"]`)
  await expect(squares('from')).toHaveAttribute('data-square', move!.slice(0, 2))
  await expect(squares('to')).toHaveAttribute('data-square', move!.slice(2, 4))
}

// The scores follow from the rules of each bot, worked out by hand.
for (const { name, bot, fen, scores, equallyGood, text } of [
  {
    name: 'a chance, with fewer than five moves',
    bot: 'random',
    fen: '7k/8/8/8/8/8/8/K6R b - - 0 1',
    scores: ['1 in 2', '1 in 2'],
    equallyGood: 2,
    text: '2 equally good',
  },
  {
    name: 'points for a capture, a promotion and both',
    bot: 'greedy', // a rook is 5, and becoming a queen, rook, bishop or knight 8, 4 or 2
    fen: '7k/8/8/8/8/8/p7/1R5K b - - 0 1',
    scores: ['+13', '+9', '+8', '+7', '+7'],
    equallyGood: 1,
    text: '1 best move',
  },
  {
    name: 'zero points',
    bot: 'greedy',
    fen: '3qk3/8/8/8/8/3R3P/8/4K3 b - - 0 1',
    scores: ['+5', '0', '0', '0', '0'],
    equallyGood: 1,
    text: '1 best move',
  },
  {
    name: 'points below zero',
    bot: 'thinker', // 4 points against 12, and after axb1 Rxb1 3 against 7
    fen: '7k/p5pp/8/8/8/8/p5PP/1R2R2K b - - 0 1',
    scores: ['−4', '−4', '−8', '−8', '−8'],
    equallyGood: 2,
    text: '2 equally good',
  },
  {
    name: 'checkmate now',
    bot: 'thinker',
    fen: '7k/5ppp/8/8/8/8/p5PP/1R5K b - - 0 1',
    scores: ['Checkmate', 'Checkmate', '+4', '+4', '−3'],
    equallyGood: 2,
    text: '2 equally good',
  },
  {
    name: 'checkmate one move later',
    bot: 'thinker',
    fen: '7K/8/8/8/1r6/r7/8/4k3 b - - 0 1',
    scores: [...Array<string>(4).fill('Checkmate in 2'), '+10'],
    equallyGood: 4,
    text: '4 equally good',
  },
  {
    name: 'being checkmated',
    bot: 'thinker',
    fen: LOST,
    scores: Array<string>(5).fill('Gets checkmated'),
    equallyGood: 11,
    text: '11 equally good',
  },
] as const) {
  test(`shows the scores of ${bot}: ${name}`, async ({ page }) => {
    const seed = 3
    await openPage(page, { opponent: bot, position: fen, seed: `${seed}` })
    await expect(scoresOf(page)).toBeVisible()
    await expect(optionsOf(page)).toHaveCount(0)
    await page.clock.runFor(PAUSE)

    const { options } = choose(bot, startGame(fen), seed)
    expect(await readOptions(page)).toEqual(
      scores.map((score, index) => `${write(options[index]!.move)} ${score}`),
    )
    await expectPlayedOnTop(page)
    const count = scoresOf(page).locator('[data-equally-good]')
    await expect(count).toHaveAttribute('data-equally-good', `${equallyGood}`)
    await expect(count).toHaveText(text)
  })
}

test('a move shows its piece, and a promotion also the new one', async ({ page }) => {
  await openPage(page, {
    opponent: 'greedy',
    position: '7k/8/8/8/8/8/p7/1R5K b - - 0 1',
  })
  await page.clock.runFor(PAUSE)
  const pictures = (option: string) =>
    scoresOf(page)
      .locator(`[data-option="${option}"]`)
      .getByRole('img', { name: 'black' })
      .evaluateAll((all) => all.map((one) => one.ariaLabel))
  expect(await pictures('a2b1-queen')).toEqual(['black pawn', 'black queen'])
  expect(await pictures('a2b1-rook')).toEqual(['black pawn', 'black rook'])
  await expect(squareOf(page, 'b1')).toHaveAttribute('data-piece', 'black-queen')

  await openPage(page, { opponent: 'random', position: '7k/8/8/8/8/8/8/K6R b - - 0 1' })
  await page.clock.runFor(PAUSE)
  expect(await pictures('h8g8')).toEqual(['black king'])
})

test('keeps the last bot move until the next one or a new game', async ({ page }) => {
  await openPage(page, { opponent: 'greedy', seed: '5' })
  await drag(page, 'e2', 'e4')
  expect(await readOptions(page)).toEqual([])
  await page.clock.runFor(PAUSE)
  const afterFirst = await readOptions(page)
  expect(afterFirst).toHaveLength(5)
  await expect(scoresOf(page)).toContainText('Greedy')

  await click(page, 'd2') // thinking
  await opponentOf(page).selectOption('Random')
  expect(await readOptions(page)).toEqual(afterFirst)
  await expect(scoresOf(page)).toContainText('Greedy')
  await click(page, 'd3')
  expect(await readOptions(page)).toEqual(afterFirst)

  await page.clock.runFor(PAUSE)
  const afterSecond = await readOptions(page)
  for (const option of afterSecond) expect(option).toMatch(/ 1 in \d+$/)
  await expect(scoresOf(page)).toContainText('Random')
  await expect(scoresOf(page)).not.toContainText('Greedy')
  await expectPlayedOnTop(page)

  await buttonOf(page, 'New game').click()
  await expect(optionsOf(page)).toHaveCount(0)
  await expect(scoresOf(page)).toBeVisible()
})

test('keeps the last bot move after the game has ended', async ({ page }) => {
  // The bot gives checkmate.
  await openPage(page, {
    opponent: 'thinker',
    position: 'r3k3/8/8/8/8/8/5PPP/6K1 b - - 0 1',
  })
  await page.clock.runFor(PAUSE)
  await expect(statusOf(page)).toHaveText('Checkmate. Black wins.')
  expect((await readOptions(page))[0]).toBe('a8a1 Checkmate')

  // The player gives checkmate.
  await openPage(page, { opponent: 'thinker', position: LOST })
  await page.clock.runFor(PAUSE)
  const before = await readOptions(page)
  await drag(page, 'e2', 'e8')
  await expect(statusOf(page)).toHaveText('Checkmate. White wins.')
  expect(await readOptions(page)).toEqual(before)
})

test('"Scores" hides and shows the panel, while the game goes on', async ({ page }) => {
  const seed = 8
  await openPage(page, { opponent: 'random', seed: `${seed}` })
  const button = buttonOf(page, 'Scores')
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect(scoresOf(page)).toBeHidden()

  await drag(page, 'e2', 'e4')
  await page.clock.runFor(PAUSE)
  await expect(statusOf(page)).toHaveText('White to move')
  await expect(scoresOf(page)).toBeHidden()

  await button.focus()
  await page.keyboard.press('Space')
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(scoresOf(page)).toBeVisible()
  const { options } = choose(
    'random', playMove(startGame(), { from: 'e2', to: 'e4' }), seed,
  )
  expect(await readOptions(page)).toEqual(
    options.slice(0, 5).map(({ move }) => `${write(move)} 1 in 20`),
  )
  await expectPlayedOnTop(page)
  await page.keyboard.press('Enter')
  await expect(scoresOf(page)).toBeHidden()

  // "New game" leaves the choice alone.
  await buttonOf(page, 'New game').click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect(scoresOf(page)).toBeHidden()
})

test('a game against Thinker, with its scores after each move', async ({ page }) => {
  const seed = 11
  const random = createRandom(seed)
  const thinker = bots.find(({ name }) => name === 'thinker')!
  await openPage(page, { seed: `${seed}` })
  await opponentOf(page).selectOption('Thinker')

  let state = startGame()
  for (let turn = 0; turn < 8 && !state.result; turn++) {
    const { move } = choose('greedy', state, turn).options[0]! // for White
    if (move.promotion) throw new Error('This test cannot choose a promotion')
    await drag(page, move.from, move.to)
    state = playMove(state, move)
    if (state.result) break
    const { options } = thinker.choose(state, random)
    await page.clock.runFor(PAUSE)
    state = playMove(state, options[0]!.move)
    const shown = await optionsOf(page).evaluateAll((all) =>
      (all as HTMLElement[]).map(({ dataset }) => dataset.option),
    )
    expect(shown).toEqual(options.slice(0, 5).map(({ move }) => write(move)))
    await expectPlayedOnTop(page)
  }
  expect(state.result).toBeNull() // so it played all eight moves
  await expect(statusOf(page)).toHaveText('White to move')
})

// Open positions with something to win, for a look at the panel of each bot.
for (const { label, name } of bots) {
  test(`a picture of the scores of ${label}`, async ({ page }) => {
    await openPage(page, {
      opponent: name,
      position: 'r1bqkb1r/ppp2ppp/2n2n2/3pp1B1/3PP3/2N2N2/PPP2PPP/R2QKB1R b KQkq - 0 1',
      seed: '4',
    })
    await page.clock.runFor(PAUSE)
    await expect(optionsOf(page)).toHaveCount(5)
    await page.screenshot({ path: `artifacts/scores-${name}.png` })
  })
}

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`

  test(`nothing moves or is covered by the scores at ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    // With this seed the king moves, so that the draw can be claimed after it. The
    // other four are promotions, the widest moves, with the longest score.
    const values = { opponent: 'thinker', position: LOST, seed: '20' }
    await openPage(page, values)
    const fixed = () =>
      Promise.all(
        [
          page.locator('.board'), statusOf(page), buttonOf(page, 'New game'),
          buttonOf(page, 'Sound'), opponentOf(page), buttonOf(page, 'Scores'),
        ].map(boxOf),
      )
    const before = await fixed()
    const scoresBefore = await boxOf(scoresOf(page))

    await page.clock.runFor(PAUSE)
    await expect(buttonOf(page, 'Claim draw')).toBeVisible()
    await expect(optionsOf(page).locator('[data-score]')).toHaveText(
      Array<string>(5).fill('Gets checkmated'),
    )
    await expect(scoresOf(page).locator('[data-option$="-queen"]').first()).toBeVisible()
    expect(await fixed()).toEqual(before)
    const scores = await boxOf(scoresOf(page))
    expect(scores.y).toBe(scoresBefore.y) // also when "Claim draw" appears

    const h8 = await boxOf(squareOf(page, 'h8'))
    const a1 = await boxOf(squareOf(page, 'a1'))
    const claim = await boxOf(buttonOf(page, 'Claim draw'))
    expect(scores.y).toBeGreaterThanOrEqual(claim.y + claim.height)
    expect(scores.y + scores.height).toBeLessThanOrEqual(a1.y + a1.height)
    await expect(scoresOf(page)).toBeInViewport({ ratio: 1 })

    // Every text and piece stays inside the panel, beside the board, and on its own
    // place: no two parts of a row overlap.
    const rows = await scoresOf(page)
      .locator('.heading, [data-option]')
      .evaluateAll((all) =>
        all.map((row) => {
          const box = row.getBoundingClientRect()
          const parts = [...row.children].map((part) => part.getBoundingClientRect())
          return {
            left: box.left,
            right: box.right,
            parts: parts.map((part) => [part.left, part.right] as const),
          }
        }),
      )
    expect(rows).toHaveLength(6)
    for (const { left, right, parts } of rows) {
      expect(left).toBeGreaterThan(h8.x + h8.width)
      expect(right).toBeLessThan(size.width)
      let end = left
      for (const [partLeft, partRight] of parts) {
        expect(partLeft).toBeGreaterThanOrEqual(end)
        end = partRight
      }
      expect(end).toBeLessThanOrEqual(right)
    }
    const canScroll = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement
      return scrollWidth > innerWidth || scrollHeight > innerHeight
    })
    expect(canScroll).toBe(false)
    await page.screenshot({ path: `artifacts/scores-${name}.png` })

    await buttonOf(page, 'Scores').click()
    await expect(scoresOf(page)).toBeHidden()
    expect(await fixed()).toEqual(before)
  })
}
