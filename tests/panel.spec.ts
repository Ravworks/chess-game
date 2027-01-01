import type { Page } from '@playwright/test'
import {
  boxOf,
  click,
  drag,
  expectBoard,
  openPage,
  openPosition,
  SIZES,
  squareOf,
} from './helpers'
import { expect, test } from './test'

const KNIGHTS_OUT_AND_BACK = 'g1f3 g8f6 f3g1 f6g8'
const ONE_MOVE_BEFORE_MATE = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1' // a1a8
const ROOK_ENDGAME = '4k3/8/8/8/8/8/8/R3K3 w - -' // add the two counters

const claimButton = (page: Page) => page.getByRole('button', { name: 'Claim draw' })
const newGameButton = (page: Page) => page.getByRole('button', { name: 'New game' })

/** Plays moves written as 'e2e4 e7e5'. */
async function play(page: Page, moves: string) {
  for (const move of moves.split(' ')) {
    await drag(page, move.slice(0, 2), move.slice(2, 4))
  }
}

/** The square of a king in check, or null if no square should have the mark. */
async function expectCheck(page: Page, square: string | null) {
  const marked = await page
    .locator('[data-check]')
    .evaluateAll((elements) =>
      (elements as HTMLElement[]).map(({ dataset }) => [dataset.square, dataset.check]),
    )
  expect(marked).toEqual(square ? [[square, 'true']] : [])
}

/** Every piece and mark on the board. */
function readBoard(page: Page) {
  return page
    .locator('[data-square]')
    .evaluateAll((squares) =>
      (squares as HTMLElement[]).map(({ dataset }) => ({ ...dataset })),
    )
}

/** The game shows this result, and a piece of either side can no longer move. */
async function expectEnded(page: Page, text: string, attempts: string) {
  await expect(page.getByRole('status')).toHaveText(text)
  await expect(claimButton(page)).toBeHidden()
  const board = await readBoard(page)
  for (const attempt of attempts.split(' ')) {
    const [from, to] = [attempt.slice(0, 2), attempt.slice(2, 4)]
    await expect(squareOf(page, from)).toHaveAttribute('data-piece')
    await click(page, from)
    expect(await readBoard(page)).toEqual(board) // not selected
    await click(page, to)
    await drag(page, from, to)
    expect(await readBoard(page)).toEqual(board)
  }
  await expect(page.getByRole('status')).toHaveText(text)
}

test('the panel says whose turn it is', async ({ page }) => {
  await openPage(page)
  const status = page.getByRole('status')
  await expect(status).toHaveText('White to move')
  await drag(page, 'e2', 'e4')
  await expect(status).toHaveText('Black to move')
  await drag(page, 'e7', 'e4') // not allowed
  await expect(status).toHaveText('Black to move')
  await click(page, 'e7')
  await click(page, 'e5')
  await expect(status).toHaveText('White to move')
})

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`

  test(`the turn is visible beside the board at ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openPage(page)
    const status = page.getByRole('status')
    await expect(status).toBeInViewport({ ratio: 1 })

    const h8 = await boxOf(squareOf(page, 'h8'))
    const a1 = await boxOf(squareOf(page, 'a1'))
    const text = await boxOf(status)
    expect(text.x).toBeGreaterThan(h8.x + h8.width)
    expect(text.y).toBeGreaterThanOrEqual(h8.y)
    expect(text.y + text.height).toBeLessThanOrEqual(a1.y + a1.height)
  })
}

test('a king in check is marked until the check is answered', async ({ page }) => {
  await openPage(page)
  await expectCheck(page, null)
  await play(page, 'd2d4 e7e6 c2c4 f8b4')
  await expectCheck(page, 'e1')
  await play(page, 'a2a3') // not allowed
  await expectCheck(page, 'e1')
  await play(page, 'c1d2')
  await expectCheck(page, null)

  await play(page, 'f7f6 d1a4 a7a6 a4d7') // takes a pawn next to the king
  await expectCheck(page, 'e8')
  await expect(page.getByRole('status')).toHaveText('Black to move')
  await play(page, 'd8d7')
  await expectCheck(page, null)
})

test('the mark of a check stays visible beside the other marks', async ({ page }) => {
  await openPosition(page, '4k3/8/8/8/8/8/3r4/5K2 b - - 0 1')
  const king = squareOf(page, 'f1')
  const shadowOf = () => king.evaluate((square) => getComputedStyle(square).boxShadow)
  expect(await shadowOf()).toBe('none')
  await play(page, 'd2f2')
  await expectCheck(page, 'f1')
  const shadow = await shadowOf()
  expect(shadow).toContain('inset')
  await page.screenshot({ path: 'artifacts/check.png' })

  await click(page, 'f1')
  await expect(king).toHaveAttribute('data-selected', 'true')
  await expectCheck(page, 'f1')
  expect(await shadowOf()).toBe(shadow)
  await page.screenshot({ path: 'artifacts/check-selected-king.png' })
})

test('checkmate shows that Black won', async ({ page }) => {
  await openPage(page)
  await play(page, 'f2f3 e7e5 g2g4 d8h4')
  await expectCheck(page, 'e1')
  await expectEnded(page, 'Checkmate. Black wins.', 'e1f2 a2a3 h4e1')
  await page.screenshot({ path: 'artifacts/checkmate.png' })
})

test('checkmate shows that White won', async ({ page }) => {
  await openPosition(page, ONE_MOVE_BEFORE_MATE)
  await play(page, 'a1a8')
  await expectCheck(page, 'g8')
  await expectEnded(page, 'Checkmate. White wins.', 'g8h8 h7h6 a8a7')
})

for (const { name, fen, moves, text, attempts } of [
  {
    name: 'stalemate',
    fen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1',
    moves: 'b1b6',
    text: 'Draw by stalemate.',
    attempts: 'a8b8 b6b7',
  },
  {
    name: 'too few pieces',
    fen: '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1',
    moves: 'e1e2',
    text: 'Draw. Too few pieces left to win.',
    attempts: 'e8e7 e2e3',
  },
  {
    name: '75 moves',
    fen: `${ROOK_ENDGAME} 148 90`,
    moves: 'a1a2 e8d8',
    text: 'Draw by the 75-move rule.',
    attempts: 'a2a3 d8d7',
  },
  {
    name: 'five repetitions',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves: Array(4).fill(KNIGHTS_OUT_AND_BACK).join(' '),
    text: 'Draw by five repetitions.',
    attempts: 'e2e4 e7e5',
  },
]) {
  test(`the game ends by itself as a draw: ${name}`, async ({ page }) => {
    await openPosition(page, fen)
    const allMoves = moves.split(' ')
    await play(page, allMoves.slice(0, -1).join(' ') || 'a5a6') // or an empty square
    await expect(page.getByRole('status')).toHaveText(/ to move$/)
    await play(page, allMoves.slice(-1).join(' '))
    await expectCheck(page, null)
    await expectEnded(page, text, attempts)
  })
}

test('three repetitions let the player claim a draw', async ({ page }) => {
  await openPage(page)
  await play(page, `${KNIGHTS_OUT_AND_BACK} g1f3 g8f6 f3g1`)
  await expect(claimButton(page)).toBeHidden()
  await play(page, 'f6g8')
  await expect(claimButton(page)).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('White to move')
  await page.screenshot({ path: 'artifacts/claim-draw.png' })

  // Without claiming, the game goes on.
  await play(page, 'e2e4')
  await expect(claimButton(page)).toBeHidden()
  await expect(page.getByRole('status')).toHaveText('Black to move')
  await newGameButton(page).click()

  await play(page, `${KNIGHTS_OUT_AND_BACK} ${KNIGHTS_OUT_AND_BACK}`)
  await click(page, 'e2') // a selected piece is no obstacle
  await claimButton(page).dblclick() // the second click must not do anything
  await expect(page.locator('[data-selected], [data-legal]')).toHaveCount(0)
  await expectEnded(page, 'Draw by three repetitions.', 'e2e4 e7e5')
})

test('50 moves let the player claim a draw', async ({ page }) => {
  await openPosition(page, '4k3/8/8/8/8/8/r7/R3K3 w - - 98 90')
  await play(page, 'e1f1')
  await expect(claimButton(page)).toBeHidden()
  await play(page, 'e8d8')
  await expect(claimButton(page)).toBeVisible()
  await play(page, 'f1g1') // still possible one move later
  await expect(claimButton(page)).toBeVisible()
  await play(page, 'a2a1') // a capture starts the count again
  await expect(claimButton(page)).toBeHidden()

  await openPosition(page, `${ROOK_ENDGAME} 100 90`)
  await claimButton(page).click()
  await expectEnded(page, 'Draw by the 50-move rule.', 'a1a2 e8e7')
})

for (const { name, fen, prepare } of [
  { name: 'at the start', fen: null, prepare: async () => {} },
  {
    name: 'halfway, with a piece selected',
    fen: null,
    prepare: async (page: Page) => {
      await play(page, 'e2e4 d7d5')
      await click(page, 'e4')
      await expect(page.locator('[data-legal]')).toHaveCount(2)
    },
  },
  {
    name: 'in check, with the other side to move',
    fen: null,
    prepare: async (page: Page) => {
      await play(page, 'e2e4 f7f6 d1h5')
      await expectCheck(page, 'e8')
    },
  },
  {
    name: 'after checkmate',
    fen: ONE_MOVE_BEFORE_MATE,
    prepare: async (page: Page) => {
      await play(page, 'a1a8')
      await expect(page.getByRole('status')).toHaveText('Checkmate. White wins.')
    },
  },
  {
    name: 'when a draw can be claimed',
    fen: `${ROOK_ENDGAME} 100 90`,
    prepare: (page: Page) => expect(claimButton(page)).toBeVisible(),
  },
  {
    name: 'after a claimed draw',
    fen: `${ROOK_ENDGAME} 100 90`,
    prepare: (page: Page) => claimButton(page).click(),
  },
]) {
  test(`"New game" starts again ${name}`, async ({ page }) => {
    await (fen ? openPosition(page, fen) : openPage(page))
    await prepare(page)
    await newGameButton(page).click()
    await expectBoard(page, {})
    await expectCheck(page, null)
    await expect(page.getByRole('status')).toHaveText('White to move')
    await expect(claimButton(page)).toBeHidden()

    await play(page, 'e2e4')
    const moved = { e2: null, e4: 'white-pawn' }
    await expectBoard(page, moved, { lastMove: 'e2 e4' })
    await expect(page.getByRole('status')).toHaveText('Black to move')
  })
}

test('"New game" works by keyboard, but not by accident after a click', async ({ page }) => {
  await openPage(page)
  await newGameButton(page).click()
  await play(page, 'e2e4')
  const moved = { e2: null, e4: 'white-pawn' }
  for (const key of ['Space', 'Enter']) {
    await page.keyboard.press(key)
    await expectBoard(page, moved, { lastMove: 'e2 e4' })
  }

  await page.keyboard.press('Tab')
  await expect(newGameButton(page)).toBeFocused()
  await page.keyboard.press('Space')
  await expectBoard(page, {})
})

for (const size of SIZES) {
  const name = `${size.width}x${size.height}`

  test(`the panel stays beside the board at ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openPage(page)
    const board = page.locator('.board')
    const boardBefore = await boxOf(board)
    const newGameBefore = await boxOf(newGameButton(page))

    async function expectLayout() {
      expect(await boxOf(board)).toEqual(boardBefore)
      expect(await boxOf(newGameButton(page))).toEqual(newGameBefore)
      const h8 = await boxOf(squareOf(page, 'h8'))
      const a1 = await boxOf(squareOf(page, 'a1'))
      const parts = [page.getByRole('status'), ...(await page.getByRole('button').all())]
      for (const part of parts) {
        await expect(part).toBeInViewport({ ratio: 1 })
        const box = await boxOf(part)
        expect(box.x).toBeGreaterThan(h8.x + h8.width)
        expect(box.y).toBeGreaterThanOrEqual(h8.y)
        expect(box.y + box.height).toBeLessThanOrEqual(a1.y + a1.height)
      }
      const canScroll = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return scrollWidth > innerWidth || scrollHeight > innerHeight
      })
      expect(canScroll).toBe(false)
    }

    await expectLayout()
    await openPosition(page, `${ROOK_ENDGAME} 100 90`)
    await expect(page.getByRole('button')).toHaveCount(4)
    await expectLayout()
    await openPosition(page, '4k3/8/8/8/8/8/8/4K3 w - - 0 1') // the longest text
    await expect(page.getByRole('status')).toHaveText('Draw. Too few pieces left to win.')
    await expectLayout()
  })
}
