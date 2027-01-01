// The page in other windows than the two of AC-7. Zooming the browser does the same as
// changing the window: at 200%, a window of 1920 by 950 has room for 960 by 475 pixels.
import type { Page } from '@playwright/test'
import { settings } from '../src/settings'
import { boxOf, click, drag, expectPieces, openPage, openPosition, squareOf } from './helpers'
import { expect, test } from './test'

// Real scrollbars, which take room from the page as they do on Windows. Playwright
// hides them otherwise.
test.use({
  launchOptions: [
    async ({ launchOptions }, use) => {
      await use({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] })
    },
    { scope: 'worker' },
  ],
})

// A draw can be claimed after the move of Thinker, and the scores are the longest ones.
const FULL_PANEL = {
  opponent: 'thinker',
  position: '7k/5p1p/7P/8/8/8/p3R2K/1N6 b - - 99 90',
  seed: '20',
}

// Time on the page stands still, except when a test lets it go on.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(1000)
})

// `side` is where the panel goes, and `scrolls` whether it may be partly out of view.
const WINDOWS = [
  { about: '1920 by 950 at 50%', width: 3840, height: 1900, side: 'right', scrolls: false },
  { about: 'a large screen', width: 2560, height: 1300, side: 'right', scrolls: false },
  { about: '1920 by 950 at 80%', width: 2400, height: 1188, side: 'right', scrolls: false },
  { about: '1920 by 950 at 150%', width: 1280, height: 633, side: 'right', scrolls: false },
  { about: 'just high enough', width: 1280, height: 540, side: 'right', scrolls: false },
  { about: '1920 by 950 at 200%', width: 960, height: 475, side: 'right', scrolls: false },
  { about: '1920 by 950 at 300%', width: 640, height: 317, side: 'right', scrolls: true },
  { about: 'very low', width: 1280, height: 300, side: 'right', scrolls: true },
  { about: 'half a screen', width: 960, height: 950, side: 'right', scrolls: false },
  { about: 'narrow', width: 700, height: 900, side: 'below', scrolls: false },
  { about: 'almost room for two columns', width: 560, height: 800, side: 'below', scrolls: true },
  { about: 'narrower', width: 500, height: 800, side: 'below', scrolls: true },
  { about: '1920 by 950 at 500%', width: 384, height: 190, side: 'below', scrolls: true },
  { about: 'very narrow', width: 340, height: 700, side: 'below', scrolls: true },
] as const

/** The status, the controls and the scores, from top to bottom. */
function partsOf(page: Page) {
  return [
    page.getByRole('status'),
    ...['New game', 'Sound', 'Scores', 'Claim draw'].map((name) =>
      page.getByRole('button', { name }),
    ),
    page.getByRole('combobox', { name: 'Opponent' }),
    page.getByRole('region', { name: 'Bot scores' }),
  ]
}

async function openFullPanel(page: Page) {
  await openPage(page, FULL_PANEL)
  await page.clock.runFor(settings.botPause)
  await expect(page.getByRole('button', { name: 'Claim draw' })).toBeVisible()
}

const readLayout = (page: Page) =>
  Promise.all([page.locator('.board'), ...partsOf(page)].map(boxOf))

for (const { about, width, height, side, scrolls } of WINDOWS) {
  test(`everything is in its place and within reach: ${about}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openFullPanel(page)
    await page.screenshot({ path: `artifacts/window-${width}x${height}.png` })

    // `width` leaves out the room for a scrollbar, also when that is not there.
    const room = await page.evaluate(() => {
      const { clientHeight, scrollHeight } = document.documentElement
      scrollTo(50, 0)
      const sideways = scrollX
      scrollTo(0, 0)
      return { width: document.body.clientWidth, clientHeight, scrollHeight, sideways }
    })
    expect(room.sideways, 'no scrolling sideways').toBe(0)
    if (!scrolls) expect(room.scrollHeight).toBe(room.clientHeight)

    // The board has square squares of one size.
    const a8 = await boxOf(squareOf(page, 'a8'))
    const h1 = await boxOf(squareOf(page, 'h1'))
    const size = a8.width
    expect(size).toBeGreaterThanOrEqual(settings.leastSquareSize)
    expect(a8.height).toBe(size)
    expect(h1.x - a8.x).toBeCloseTo(7 * size, 3)
    expect(h1.y - a8.y).toBeCloseTo(7 * size, 3)

    // The whole board is in view, and is the main thing on the page.
    const board = await boxOf(page.locator('.board'))
    expect(board.x).toBeGreaterThanOrEqual(0)
    expect(board.y).toBeGreaterThanOrEqual(0)
    expect(board.x + board.width).toBeLessThanOrEqual(room.width)
    if (height >= 300) expect(board.y + board.height).toBeLessThanOrEqual(height)
    expect(size * 8).toBeGreaterThan(Math.min(width, height) * 0.6)

    // Nothing covers the board or another part, or starts above the page.
    const boxes = [board, ...(await Promise.all(partsOf(page).map(boxOf)))]
    for (const [index, one] of boxes.entries()) {
      expect(one.y).toBeGreaterThanOrEqual(0)
      for (const other of boxes.slice(index + 1)) {
        const isApart =
          one.x + one.width <= other.x + 0.01 || other.x + other.width <= one.x + 0.01 ||
          one.y + one.height <= other.y + 0.01 || other.y + other.height <= one.y + 0.01
        expect(isApart, JSON.stringify([one, other])).toBe(true)
      }
    }
    const status = boxes[1]!
    if (side === 'right') expect(status.x).toBeGreaterThan(h1.x + h1.width)
    else expect(status.y).toBeGreaterThanOrEqual(board.y + board.height)

    // No text is cut off or runs out of its button or row.
    const tooWide = await page
      .locator('.panel button, .panel .heading, .panel li, .panel p')
      .evaluateAll((all) =>
        all.filter((one) => one.scrollWidth > one.clientWidth).map((one) => one.outerHTML),
      )
    expect(tooWide).toEqual([])

    for (const part of partsOf(page)) {
      if (scrolls) await part.evaluate((one) => one.scrollIntoView({ block: 'end' }))
      await expect(part).toBeInViewport({ ratio: height >= 300 ? 1 : 0.5 })
      // Beside the board, scrolling to the rest of the panel leaves the board in view.
      if (side === 'right' && !(scrolls && height < 300)) {
        await expect(squareOf(page, 'e4')).toBeInViewport({ ratio: 1 })
      }
    }
  })
}

test('the page looks as designed up to the design size, then grows as a whole', async ({
  page,
}) => {
  const textOf = (size: { width: number; height: number }) =>
    page.setViewportSize(size).then(() =>
      page.getByRole('status').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
    )
  await openPage(page)
  for (const [width, height] of [[1280, 600], [1920, 950], [960, 475], [340, 700]]) {
    expect(await textOf({ width: width!, height: height! })).toBe(settings.panelTextSize)
  }
  expect(await textOf({ width: 3840, height: 1900 })).toBe(2 * settings.panelTextSize)
})

test('changing the window gives the same page as opening it in that size', async ({
  page,
}) => {
  const layouts = []
  for (const { width, height } of WINDOWS) {
    await page.setViewportSize({ width, height })
    await openFullPanel(page)
    layouts.push(await readLayout(page))
  }
  // Without opening the page again: from a window that scrolls, and from a large one.
  for (const from of [{ width: 400, height: 400 }, { width: 1920, height: 950 }]) {
    for (const [index, { about, width, height }] of WINDOWS.entries()) {
      await page.setViewportSize(from)
      await readLayout(page)
      await page.setViewportSize({ width, height })
      expect(await readLayout(page), about).toEqual(layouts[index])
    }
  }
})

test('hiding the scores moves nothing else in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 })
  await openFullPanel(page)
  const withoutScores = async () =>
    Promise.all([page.locator('.board'), ...partsOf(page).slice(0, -1)].map(boxOf))
  const before = await withoutScores()
  await page.getByRole('button', { name: 'Scores' }).click()
  await expect(page.getByRole('region', { name: 'Bot scores' })).toBeHidden()
  expect(await withoutScores()).toEqual(before)
})

test('pieces can be moved and promoted in a page that is scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 420 })
  await openPosition(page, '8/8/8/k7/8/8/p7/7K b - - 0 1')
  await page.mouse.move(170, 200)
  await page.mouse.wheel(0, 60)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(60)

  await drag(page, 'a5', 'b5')
  await click(page, 'h1')
  await click(page, 'h2')
  await drag(page, 'a2', 'a1')
  const queen = page.getByRole('button', { name: 'Queen' })
  const distance = async () => {
    const [choice, square] = [await boxOf(queen), await boxOf(squareOf(page, 'a1'))]
    return Math.hypot(choice.x - square.x, choice.y - square.y)
  }
  expect(await distance()).toBeLessThan(1)
  await page.mouse.wheel(0, -30)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(30)
  await expect.poll(distance).toBeLessThan(1) // the choice stays at its square
  await queen.click()
  await expectPieces(page, {
    pieces: { a1: 'black-queen', b5: 'black-king', h2: 'white-king' },
    lastMove: 'a2 a1',
  })
})
