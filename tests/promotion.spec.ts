import type { Page } from '@playwright/test'
import {
  boxOf,
  click,
  drag,
  expectPieces,
  middleOf,
  moveMouseTo,
  openPosition,
  SIZES,
  squareOf,
  WAYS_TO_MOVE,
} from './helpers'
import { expect, test } from './test'

test.describe.configure({ mode: 'parallel' })

const CHOICES = ['Queen', 'Rook', 'Bishop', 'Knight'] as const

type Side = {
  color: string
  fen: string
  pieces: Record<string, string>
  from: string
  to: string
  capture: string
  nextTurn: string
}

// For each side, a pawn that can go straight on or capture a knight. The other side
// has a pawn as well, so that a single bishop or knight is not a draw.
const WHITE: Side = {
  color: 'white',
  fen: '3n4/4P3/8/7p/8/k7/8/7K w - - 0 1',
  pieces: {
    d8: 'black-knight', e7: 'white-pawn', h5: 'black-pawn', a3: 'black-king',
    h1: 'white-king',
  },
  from: 'e7',
  to: 'e8',
  capture: 'd8',
  nextTurn: 'Black to move',
}
const BLACK: Side = {
  color: 'black',
  fen: '7k/8/K7/8/7P/8/4p3/3N4 b - - 0 1',
  pieces: {
    d1: 'white-knight', e2: 'black-pawn', h4: 'white-pawn', a6: 'white-king',
    h8: 'black-king',
  },
  from: 'e2',
  to: 'e1',
  capture: 'd1',
  nextTurn: 'White to move',
}
const PAWN_WAITS = { selected: 'e7', legal: 'e8', captures: 'd8' }

const dialogOf = (page: Page) => page.getByRole('dialog')
const choiceOf = (page: Page, name: string) =>
  dialogOf(page).getByRole('button', { name, exact: true })

/** The pieces after the pawn went from one square to another and became `piece`. */
function promoted(
  pieces: Record<string, string>,
  from: string,
  to: string,
  piece: string,
) {
  const rest = Object.entries(pieces).filter(([name]) => name !== from)
  return { ...Object.fromEntries(rest), [to]: piece }
}

for (const [way, move] of WAYS_TO_MOVE) {
  for (const { color, fen, pieces, from, to, capture, nextTurn } of [WHITE, BLACK]) {
    test(`${way} a ${color} pawn to the far side asks for a piece`, async ({ page }) => {
      for (const target of [to, capture]) {
        for (const name of CHOICES) {
          await openPosition(page, fen)
          await move(page, from, target)

          // The click or drop that opened the choice has not answered it.
          await expect(dialogOf(page).getByRole('button')).toHaveCount(4)
          await expectPieces(page, {
            pieces, selected: from, legal: to, captures: capture,
          })
          const choice = choiceOf(page, name)
          const picture = choice.locator('.piece')
          await expect(picture).toHaveAttribute(
            'aria-label',
            `${color} ${name.toLowerCase()}`,
          )

          await choice.click()
          await expect(dialogOf(page)).toHaveCount(0)
          const piece = `${color}-${name.toLowerCase()}`
          await expectPieces(page, {
            pieces: promoted(pieces, from, target, piece),
            lastMove: `${from} ${target}`,
          })
          await expect(page.getByRole('status')).toContainText(nextTurn)
        }
      }
    })
  }

  test(`after ${way}, the choice can be cancelled`, async ({ page }) => {
    const { fen, pieces } = WHITE
    await openPosition(page, fen)
    for (const cancel of [
      () => page.keyboard.press('Escape'),
      () => click(page, 'a1'), // an empty square
      () => click(page, 'h1'), // a piece that could be selected
      () => page.mouse.click(5, 5), // outside the board
    ]) {
      await move(page, 'e7', 'e8')
      await expect(dialogOf(page)).toBeVisible()
      await cancel()
      await expect(dialogOf(page)).toHaveCount(0)
      await expectPieces(page, { pieces })
      await expect(page.getByRole('status')).toContainText('White to move')
    }
    // The same side can still make another move.
    await move(page, 'h1', 'h2')
    await expectPieces(page, {
      pieces: promoted(pieces, 'h1', 'h2', 'white-king'),
      lastMove: 'h1 h2',
    })
  })
}

for (const size of SIZES) {
  test(`the choice is at the pawn's square, inside ${size.width} by ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    for (const { fen, from, to, screenshot } of [
      { fen: '8/P7/8/k7/8/8/8/7K w - - 0 1', from: 'a7', to: 'a8' },
      { fen: '8/7P/8/k7/8/8/8/7K w - - 0 1', from: 'h7', to: 'h8' },
      { fen: '7k/8/8/8/K7/8/p7/8 b - - 0 1', from: 'a2', to: 'a1' },
      { fen: '7k/8/8/8/K7/8/7p/8 b - - 0 1', from: 'h2', to: 'h1' },
      { fen: WHITE.fen, from: 'e7', to: 'e8', screenshot: 'promotion-white' },
      { ...BLACK, screenshot: 'promotion-black' },
    ]) {
      await openPosition(page, fen)
      await drag(page, from, to)
      await expectAtSquare(page, to)
      if (screenshot) {
        await page.screenshot({ path: `artifacts/${screenshot}-${size.width}.png` })
      }
    }
  })
}

/** The queen covers the square, and every choice is inside the window. */
async function expectAtSquare(page: Page, name: string) {
  const window = page.viewportSize()!
  const square = await boxOf(squareOf(page, name))
  const queen = await boxOf(choiceOf(page, 'Queen'))
  expect(Math.hypot(queen.x - square.x, queen.y - square.y)).toBeLessThan(1)
  for (const choice of CHOICES) {
    const box = await boxOf(choiceOf(page, choice))
    expect(box.width).toBeCloseTo(square.width, 0)
    expect(box.height).toBeCloseTo(square.height, 0)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(window.width)
    expect(box.y + box.height).toBeLessThanOrEqual(window.height)
  }
}

test('the choice stays at the square when the window changes size', async ({ page }) => {
  const [small, large] = SIZES as [(typeof SIZES)[0], (typeof SIZES)[0]]
  await page.setViewportSize(large)
  await openPosition(page, WHITE.fen)
  await drag(page, 'e7', 'e8')
  await page.setViewportSize(small)
  await expect(() => expectAtSquare(page, 'e8')).toPass({ timeout: 2000 })
})

test('the keyboard can choose, and cannot leave the choice', async ({ page }) => {
  const { fen, pieces } = WHITE
  await openPosition(page, fen)
  await drag(page, 'e7', 'e8')
  await expect(choiceOf(page, 'Queen')).toBeFocused()
  for (const name of ['Rook', 'Bishop', 'Knight']) {
    await page.keyboard.press('Tab')
    await expect(choiceOf(page, name)).toBeFocused()
    // The browser may send this late for the mouse that still lies on the queen.
    await choiceOf(page, 'Queen').dispatchEvent('mouseenter')
    await expect(choiceOf(page, name)).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expectPieces(page, {
    pieces: promoted(pieces, 'e7', 'e8', 'white-knight'),
    lastMove: 'e7 e8',
  })
})

test('holding Enter too long presses no other button', async ({ page }) => {
  const { fen, pieces } = WHITE
  await openPosition(page, fen)
  await page.getByRole('button', { name: 'New game' }).focus()
  await drag(page, 'e7', 'e8')
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter') // what a held key sends
  await page.keyboard.up('Enter')
  await expectPieces(page, {
    pieces: promoted(pieces, 'e7', 'e8', 'white-queen'),
    lastMove: 'e7 e8',
  })
})

test('only the choice of the mouse or the keyboard is marked', async ({ page }) => {
  await openPosition(page, WHITE.fen)
  await drag(page, 'e7', 'e8')
  const colors = () =>
    dialogOf(page)
      .getByRole('button')
      .evaluateAll((all) => all.map((one) => getComputedStyle(one).backgroundColor))

  const [marked, plain] = await colors()
  expect(marked).not.toBe(plain)
  expect(await colors()).toEqual([marked, plain, plain, plain])
  await choiceOf(page, 'Bishop').hover()
  expect(await colors()).toEqual([plain, plain, marked, plain])
  await page.keyboard.press('Tab')
  expect(await colors()).toEqual([plain, plain, plain, marked])
})

test('nothing else responds while the choice is open', async ({ page }) => {
  const { fen, pieces } = WHITE
  await openPosition(page, fen)
  // Stands for any button beside the board.
  await page.evaluate(() => {
    const button = document.createElement('button')
    button.textContent = 'Beside'
    button.style.cssText = 'position: fixed; left: 0; top: 0'
    button.onclick = () => (document.title = 'pressed')
    document.querySelector('#app')!.append(button)
  })
  const title = await page.title()

  await drag(page, 'e7', 'e8')
  // The mouse and its other buttons.
  await moveMouseTo(page, 'h1')
  const { x, y } = await middleOf(page, 'h1')
  await page.mouse.click(x, y, { button: 'right' })
  await expect(dialogOf(page)).toBeVisible()
  await expectPieces(page, { pieces, ...PAWN_WAITS })

  // A drag of another piece only cancels.
  await drag(page, 'h1', 'h2')
  await expect(dialogOf(page)).toHaveCount(0)
  await expectPieces(page, { pieces })

  // So does a click on a button.
  await drag(page, 'e7', 'e8')
  await page.mouse.click(5, 5)
  await expect(dialogOf(page)).toHaveCount(0)
  expect(await page.title()).toBe(title)
  await page.mouse.click(5, 5) // it does work afterwards
  expect(await page.title()).toBe('pressed')
})

test('a double click on the far side does not choose yet', async ({ page }) => {
  const { fen, pieces } = WHITE
  await openPosition(page, fen)
  await click(page, 'e7')
  const { x, y } = await middleOf(page, 'e8')
  await page.mouse.dblclick(x, y)
  await expect(dialogOf(page)).toBeVisible()
  await expectPieces(page, { pieces, ...PAWN_WAITS })
  await click(page, 'e8') // now the queen is there
  await expectPieces(page, {
    pieces: promoted(pieces, 'e7', 'e8', 'white-queen'),
    lastMove: 'e7 e8',
  })
})

test('fast clicks after cancelling or choosing are not lost', async ({ page }) => {
  await openPosition(page, WHITE.fen)
  const points = []
  // Ask, cancel, ask again, take the rook below it, and answer with the black king.
  for (const name of ['e7', 'e8', 'c4', 'e7', 'e8', 'e7', 'a3', 'b3']) {
    points.push(await middleOf(page, name))
  }
  await Promise.all(
    points.flatMap(({ x, y }) => [
      page.mouse.move(x, y),
      page.mouse.down(),
      page.mouse.up(),
    ]),
  )
  await expectPieces(page, {
    pieces: {
      d8: 'black-knight', e8: 'white-rook', b3: 'black-king', h1: 'white-king',
      h5: 'black-pawn',
    },
    lastMove: 'a3 b3',
  })
})
