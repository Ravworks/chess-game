import type { Page } from '@playwright/test'
import { bots, createRandom } from '../src/bots'
import { playMove, startGame } from '../src/rules'
import type { GameState, LegalMove } from '../src/rules'
import { settings } from '../src/settings'
import {
  boxOf,
  click,
  drag,
  expectBoard,
  expectPieces,
  openPage,
  SIZES,
  squareOf,
} from './helpers'
import { expect, test } from './test'

test.describe.configure({ mode: 'parallel' })

const PAUSE = settings.botPause

// After any move of White, Black can win a rook with its queen, and nothing else.
const FREE_ROOK = '3qk3/8/8/8/8/3R4/7P/4K3 w - - 0 1'
const KINGS_AND_ROOKS = '4k2r/8/8/8/8/8/8/R3K3' // no captures after a1a2

const statusOf = (page: Page) => page.getByRole('status')
const opponentOf = (page: Page) => page.getByRole('combobox', { name: 'Opponent' })
const claimButton = (page: Page) => page.getByRole('button', { name: 'Claim draw' })
const newGameButton = (page: Page) => page.getByRole('button', { name: 'New game' })

// Time on the page stands still, except when a test lets it go on with
// `page.clock.runFor`. The tests are faster this way, and exact about the pause.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(1000)
})

/** The pieces of a state, as the page writes them. */
function piecesOf({ position }: GameState): Record<string, string> {
  return Object.fromEntries(
    [...position].map(([square, { color, type }]) => [square, `${color}-${type}`]),
  )
}

/** The page shows exactly this state, with nothing selected. */
async function expectState(page: Page, state: GameState) {
  const { lastMove } = state
  await expectPieces(page, {
    pieces: piecesOf(state),
    lastMove: lastMove ? `${lastMove.from} ${lastMove.to}` : '',
  })
}

/** The move the bot with this name makes here, if this is its first with this seed. */
function firstChoice(name: string, state: GameState, seed: number): LegalMove {
  const bot = bots.find((one) => one.name === name)!
  return bot.choose(state, createRandom(seed)).options[0]!.move
}

/** Every piece and mark on the board. */
function readBoard(page: Page) {
  return page
    .locator('[data-square]')
    .evaluateAll((squares) =>
      (squares as HTMLElement[]).map(({ dataset }) => ({ ...dataset })),
    )
}

test('the page opens with Random, which answers after the pause', async ({ page }) => {
  await page.goto('/')
  await expect(opponentOf(page)).toHaveValue('random')
  await expect(opponentOf(page).locator('option')).toHaveText(
    bots.map(({ label }) => label),
  )
  await page.clock.runFor(PAUSE * 3)
  await expectBoard(page, {}) // it waits for White

  await drag(page, 'e2', 'e4')
  const moved = { e2: null, e4: 'white-pawn' }
  await page.clock.runFor(PAUSE - 1)
  await expectBoard(page, moved, { lastMove: 'e2 e4' })
  await expect(statusOf(page)).toHaveText('Black to move')

  await page.clock.runFor(1)
  await expect(statusOf(page)).toHaveText('White to move')
  const from = page.locator('[data-last-move="from"]')
  const to = page.locator('[data-last-move="to"]')
  await expect(from).not.toHaveAttribute('data-piece')
  await expect(to).toHaveAttribute('data-piece', /^black-/)
  await page.screenshot({ path: 'artifacts/against-a-bot.png' })

  const board = await readBoard(page)
  await page.clock.runFor(PAUSE * 3)
  expect(await readBoard(page)).toEqual(board) // one move, not more
})

test('a whole game: each move gets one legal answer, until a bot ends it', async ({ page }) => {
  // With these numbers, Black gives checkmate after nine moves by each side.
  const seed = 42
  const randomOfWhite = createRandom(1042)
  const randomOfBlack = createRandom(seed)
  const random = bots.find(({ name }) => name === 'random')!

  await openPage(page, { opponent: 'random', seed: `${seed}` })
  let state = startGame()
  while (!state.result) {
    const isWhite = state.turn === 'white'
    const choice = random.choose(state, isWhite ? randomOfWhite : randomOfBlack)
    const { move } = choice.options[0]!
    if (isWhite) await drag(page, move.from, move.to)
    else await page.clock.runFor(PAUSE)
    state = playMove(state, move)
    await expectState(page, state)
  }
  expect(state.result).toEqual({ winner: 'black', reason: 'checkmate' })
  await expect(statusOf(page)).toHaveText('Checkmate. Black wins.')
  await page.clock.runFor(PAUSE * 3)
  await expectState(page, state)
})

test('the bot does not move after White ends the game', async ({ page }) => {
  await openPage(page, {
    opponent: 'random',
    position: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1',
  })
  await drag(page, 'a1', 'a8')
  await expect(statusOf(page)).toHaveText('Checkmate. White wins.')
  const board = await readBoard(page)
  await page.clock.runFor(PAUSE * 3)
  expect(await readBoard(page)).toEqual(board)
})

test('another bot goes on with the game, also when chosen in the pause', async ({ page }) => {
  // The game after h2h3, in which Random would not take the rook with this seed.
  const seed = 1
  const afterMove = playMove(startGame(FREE_ROOK), { from: 'h2', to: 'h3' })
  const moveOfRandom = firstChoice('random', afterMove, seed)
  expect(moveOfRandom.to).not.toBe('d3')
  const values = { position: FREE_ROOK, seed: `${seed}` }

  await openPage(page, { ...values, opponent: 'greedy' })
  await expect(opponentOf(page)).toHaveValue('greedy')
  await drag(page, 'h2', 'h3')
  await page.clock.runFor(PAUSE - 1)
  await opponentOf(page).selectOption('Random')
  await expectState(page, afterMove)
  await page.clock.runFor(1)
  await expectState(page, playMove(afterMove, moveOfRandom))

  await openPage(page, { ...values, opponent: 'random' })
  await click(page, 'h2')
  await opponentOf(page).selectOption('Greedy')
  await expect(squareOf(page, 'h2')).toHaveAttribute('data-selected', 'true')
  await click(page, 'h3')
  await page.clock.runFor(PAUSE)
  const afterGreedy = playMove(afterMove, { from: 'd8', to: 'd3' })
  await expectState(page, afterGreedy)

  await newGameButton(page).click()
  await expectBoard(page, {})
  await expect(opponentOf(page)).toHaveValue('greedy')
  await drag(page, 'e2', 'e4')
  await page.clock.runFor(PAUSE)
  await expect(statusOf(page)).toHaveText('White to move')
})

test('choosing another bot during a drag does not drop the piece', async ({ page }) => {
  await openPage(page, { opponent: 'random' })
  const { x, y } = await boxOf(squareOf(page, 'e2'))
  await page.mouse.move(x + 10, y + 10)
  await page.mouse.down()
  await page.mouse.move(x + 30, y - 30)
  await opponentOf(page).selectOption('Greedy') // by keyboard, for example
  const e4 = await boxOf(squareOf(page, 'e4'))
  await page.mouse.move(e4.x + 10, e4.y + 10, { steps: 3 })
  await page.mouse.up()
  const moved = { e2: null, e4: 'white-pawn' }
  await expectBoard(page, moved, { lastMove: 'e2 e4' })
})

test('the player can do nothing on the board while the bot has the move', async ({ page }) => {
  await openPage(page, { opponent: 'random' })
  const hand = (name: string) =>
    squareOf(page, name).evaluate((square) => getComputedStyle(square).cursor)
  expect(await hand('d2')).toBe('grab')
  await drag(page, 'e2', 'e4')
  const board = await readBoard(page)
  for (const [from, to] of [['e7', 'e5'], ['d2', 'd4']] as const) {
    expect(await hand(from)).not.toBe('grab')
    await click(page, from)
    expect(await readBoard(page)).toEqual(board)
    await click(page, to)
    await drag(page, from, to)
    expect(await readBoard(page)).toEqual(board)
  }

  // A press that began in the turn of the bot does not become a move after it.
  const d2 = await boxOf(squareOf(page, 'd2'))
  const d4 = await boxOf(squareOf(page, 'd4'))
  await page.mouse.move(d2.x + 10, d2.y + 10)
  await page.mouse.down()
  await page.clock.runFor(PAUSE)
  await expect(statusOf(page)).toHaveText('White to move')
  const answered = await readBoard(page)
  await page.mouse.move(d4.x + 10, d4.y + 10, { steps: 3 })
  await page.mouse.up()
  expect(await readBoard(page)).toEqual(answered)
  await click(page, 'd2')
  await expect(squareOf(page, 'd2')).toHaveAttribute('data-selected', 'true')
})

test('a draw can be claimed in the turn of the player only', async ({ page }) => {
  await openPage(page, {
    opponent: 'random',
    position: `${KINGS_AND_ROOKS} w - - 99 80`,
  })
  await drag(page, 'a1', 'a2')
  await expect(statusOf(page)).toHaveText('Black to move')
  await expect(claimButton(page)).toBeHidden()
  await page.clock.runFor(PAUSE)
  await expect(claimButton(page)).toBeVisible()
  await claimButton(page).click()
  await expect(statusOf(page)).toHaveText('Draw by the 50-move rule.')
  const board = await readBoard(page)
  await page.clock.runFor(PAUSE * 3)
  expect(await readBoard(page)).toEqual(board)
})

test('"New game" in the pause stops the move of the bot', async ({ page }) => {
  await openPage(page, { opponent: 'random' })
  await drag(page, 'e2', 'e4')
  await page.clock.runFor(PAUSE / 2)
  await newGameButton(page).click()
  await page.clock.runFor(PAUSE * 3)
  await expectBoard(page, {})
  await expect(statusOf(page)).toHaveText('White to move')

  // A move just after "New game" gets its own whole pause, and one answer.
  await drag(page, 'e2', 'e4')
  await page.clock.runFor(PAUSE - 100)
  await newGameButton(page).click()
  await drag(page, 'd2', 'd4')
  const moved = { d2: null, d4: 'white-pawn' }
  await page.clock.runFor(PAUSE - 1)
  await expectBoard(page, moved, { lastMove: 'd2 d4' })
  await page.clock.runFor(1)
  await expect(statusOf(page)).toHaveText('White to move')
})

test('a bot starts when Black has the move, and can promote', async ({ page }) => {
  // Becoming a queen wins the most.
  const fen = '7k/8/K7/8/8/8/4p3/8 b - - 0 1'
  await openPage(page, { opponent: 'greedy', position: fen })
  await expect(statusOf(page)).toHaveText('Black to move')
  await page.clock.runFor(PAUSE)
  await expectPieces(page, {
    pieces: { h8: 'black-king', a6: 'white-king', e1: 'black-queen' },
    lastMove: 'e2 e1',
  })
})

test('the list works by keyboard, and is empty without a bot', async ({ page }) => {
  await openPage(page)
  await expect(opponentOf(page)).toHaveValue('')
  await opponentOf(page).focus()
  await page.keyboard.type('Gre')
  await expect(opponentOf(page)).toHaveValue('greedy')
  await drag(page, 'e2', 'e4')
  await page.clock.runFor(PAUSE)
  await expect(statusOf(page)).toHaveText('White to move')
})

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`

  test(`the list is beside the board, with every button, at ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openPage(page, {
      opponent: 'random',
      position: `${KINGS_AND_ROOKS} w - - 100 80`,
    })
    await expect(page.getByRole('button')).toHaveCount(4)
    await expect(claimButton(page)).toBeVisible()

    const h8 = await boxOf(squareOf(page, 'h8'))
    const a1 = await boxOf(squareOf(page, 'a1'))
    let lastBottom = h8.y
    for (const part of [
      statusOf(page), newGameButton(page), page.getByRole('button', { name: 'Sound' }),
      opponentOf(page), page.getByRole('button', { name: 'Scores' }), claimButton(page),
    ]) {
      await expect(part).toBeInViewport({ ratio: 1 })
      const box = await boxOf(part)
      expect(box.x).toBeGreaterThan(h8.x + h8.width)
      expect(box.y).toBeGreaterThanOrEqual(lastBottom) // below the one before
      lastBottom = box.y + box.height
    }
    expect(lastBottom).toBeLessThanOrEqual(a1.y + a1.height)
    const canScroll = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement
      return scrollWidth > innerWidth || scrollHeight > innerHeight
    })
    expect(canScroll).toBe(false)
    await page.screenshot({ path: `artifacts/opponent-${name}.png` })
  })
}
