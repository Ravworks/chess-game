import type { Page } from '@playwright/test'
import { settings } from '../src/settings'
import { START } from './start'
import { expect, test } from './test'

// Each test has its own page, so they can run at the same time.
test.describe.configure({ mode: 'parallel' })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expectBoard(page, {})
})

/** The middle of a square, in the window. */
async function middleOf(page: Page, name: string) {
  const box = await page.locator(`[data-square="${name}"]`).boundingBox()
  if (!box) throw new Error(`Not on the page: ${name}`)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function moveMouseTo(page: Page, name: string) {
  const { x, y } = await middleOf(page, name)
  await page.mouse.move(x, y, { steps: 4 })
}

async function click(page: Page, name: string) {
  const { x, y } = await middleOf(page, name)
  await page.mouse.click(x, y)
}

async function drag(page: Page, from: string, to: string) {
  await moveMouseTo(page, from)
  await page.mouse.down()
  await moveMouseTo(page, to)
  await page.mouse.up()
}

/**
 * Checks the whole board: the starting pieces with some squares changed (`null`
 * empties a square), one picture for each piece, all lying still in the middle of
 * their squares, and only `selected` marked.
 */
async function expectBoard(
  page: Page,
  changes: Record<string, string | null>,
  selected: string[] = [],
) {
  const actual = await page.locator('[data-square]').evaluateAll((squares) => {
    const pieces: Record<string, string> = {}
    const selected: string[] = []
    const problems: string[] = []
    for (const square of squares as HTMLElement[]) {
      const name = square.dataset.square ?? ''
      const { piece } = square.dataset
      if (piece) pieces[name] = piece
      if ('selected' in square.dataset) {
        selected.push(name)
        if (square.dataset.selected !== 'true') problems.push(`${name}: not "true"`)
      }

      const pictures = square.querySelectorAll('svg')
      if (pictures.length !== (piece ? 1 : 0)) {
        problems.push(`${name}: ${pictures.length} pictures`)
      }
      const outer = square.getBoundingClientRect()
      for (const picture of pictures) {
        const inner = picture.getBoundingClientRect()
        const right = inner.x + inner.width / 2 - outer.x - outer.width / 2
        const down = inner.y + inner.height / 2 - outer.y - outer.height / 2
        if (Math.hypot(right, down) > 1 || inner.width > outer.width) {
          problems.push(`${name}: the piece is not in its place`)
        }
      }
    }
    return { pieces, selected, problems }
  })
  const pieces = Object.fromEntries(
    Object.entries({ ...START, ...changes }).filter(([, piece]) => piece),
  )
  expect(actual).toEqual({ pieces, selected, problems: [] })
}

test.describe('dragging', () => {
  test('moves every piece to an empty square', async ({ page }) => {
    for (const [from, piece] of Object.entries(START)) {
      await drag(page, from, 'e4')
      await expectBoard(page, { [from]: null, e4: piece })
      await drag(page, 'e4', from)
      await expectBoard(page, {})
    }
  })

  test('moves the same colour twice in a row', async ({ page }) => {
    await drag(page, 'e2', 'e4')
    await drag(page, 'd2', 'd4')
    await drag(page, 'd4', 'd5')
    await expectBoard(page, {
      e2: null, e4: 'white-pawn', d2: null, d5: 'white-pawn',
    })
  })

  test('holds the piece at the mouse, above the others', async ({ page }) => {
    await moveMouseTo(page, 'd1')
    await page.mouse.down()
    await moveMouseTo(page, 'd7')

    const mouse = await middleOf(page, 'd7')
    const box = await page.locator('[data-square="d1"] svg').boundingBox()
    if (!box) throw new Error('The dragged queen is gone')
    expect(box.x + box.width / 2).toBeCloseTo(mouse.x, 0)
    expect(box.y + box.height / 2).toBeCloseTo(mouse.y, 0)
    await page.screenshot({ path: 'artifacts/dragging.png' })

    await page.mouse.up()
    await expectBoard(page, { d1: null, d7: 'white-queen' })
  })

  test('outside the board or to its own square changes no piece', async ({ page }) => {
    const size = page.viewportSize()
    if (!size) throw new Error('The page has no size')
    const a1 = await middleOf(page, 'a1')
    for (const [x, y] of [
      [5, 5],
      [a1.x, size.height - 5], // on a letter
      [size.width - 2, size.height - 2],
      [size.width + 200, size.height + 200], // outside the window
    ] as const) {
      await moveMouseTo(page, 'e2')
      await page.mouse.down()
      await page.mouse.move(x, y, { steps: 4 })
      const hasScrollbar = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return scrollWidth > innerWidth || scrollHeight > innerHeight
      })
      expect(hasScrollbar, `scrolling at ${x}, ${y}`).toBe(false)
      await page.mouse.up()
      await expectBoard(page, {})
    }

    await moveMouseTo(page, 'e2')
    await page.mouse.down()
    await moveMouseTo(page, 'e5')
    await moveMouseTo(page, 'e2')
    await page.mouse.up()
    await expectBoard(page, {})
  })
})

test.describe('clicking', () => {
  test('selects a piece, moves it and then selects nothing', async ({ page }) => {
    const e2 = page.locator('[data-square="e2"]')
    await page.screenshot({ path: 'artifacts/starting-position.png' })
    const colorBefore = await e2.evaluate((e) => getComputedStyle(e).backgroundColor)

    await click(page, 'e2')
    await expectBoard(page, {}, ['e2'])
    await expect(e2).not.toHaveCSS('background-color', colorBefore)
    await page.screenshot({ path: 'artifacts/selected-piece.png' })

    await click(page, 'e4')
    await expectBoard(page, { e2: null, e4: 'white-pawn' })
    await expect(e2).toHaveCSS('background-color', colorBefore)
  })

  test('the same piece again cancels the selection', async ({ page }) => {
    await click(page, 'g8')
    await expectBoard(page, {}, ['g8'])
    await click(page, 'g8')
    await expectBoard(page, {})
    await click(page, 'f6')
    await expectBoard(page, {})
  })

  test('an empty square with nothing selected does nothing', async ({ page }) => {
    await click(page, 'e4')
    await expectBoard(page, {})
    await drag(page, 'e4', 'e2')
    await expectBoard(page, {})
  })

  test('still counts when the hand is a little unsteady', async ({ page }) => {
    const { x, y } = await middleOf(page, 'e2')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + settings.dragStartDistance - 1, y)
    await page.mouse.up()
    await expectBoard(page, {}, ['e2'])
  })
})

for (const [name, move] of [
  ['dragging', drag],
  [
    'clicking',
    async (page: Page, from: string, to: string) => {
      await click(page, from)
      await click(page, to)
    },
  ],
] as const) {
  test(`${name} to an occupied square replaces the piece there`, async ({ page }) => {
    await move(page, 'd1', 'd7') // the other colour
    await expectBoard(page, { d1: null, d7: 'white-queen' })
    await move(page, 'd7', 'e8') // the other king
    await expectBoard(page, { d1: null, d7: null, e8: 'white-queen' })
    await move(page, 'a1', 'b1') // the same colour
    await move(page, 'b1', 'e1') // its own king
    await expectBoard(page, {
      d1: null, d7: null, e8: 'white-queen', a1: null, b1: null, e1: 'white-rook',
    })
  })
}

test.describe('in an odd order', () => {
  test('dragging another piece forgets the selected one', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'g1', 'f3')
    await expectBoard(page, { g1: null, f3: 'white-knight' })
    await click(page, 'e4')
    await expectBoard(page, { g1: null, f3: 'white-knight' })
  })

  test('the selected piece can be dragged', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'e2', 'e4')
    await expectBoard(page, { e2: null, e4: 'white-pawn' })
  })

  test('sliding off an empty square is not a click', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'e4', 'd4')
    await expectBoard(page, {}, ['e2'])
  })

  test('a double click selects and cancels', async ({ page }) => {
    const { x, y } = await middleOf(page, 'e2')
    await page.mouse.dblclick(x, y)
    await expectBoard(page, {})
  })

  test('the other mouse buttons move nothing', async ({ page }) => {
    for (const button of ['right', 'middle'] as const) {
      const { x, y } = await middleOf(page, 'e2')
      await page.mouse.click(x, y, { button })
      await expectBoard(page, {})
    }

    // Also not when pressed halfway through a drag.
    await moveMouseTo(page, 'e2')
    await page.mouse.down()
    await moveMouseTo(page, 'e3')
    await page.mouse.down({ button: 'right' })
    await page.mouse.up({ button: 'right' })
    await moveMouseTo(page, 'e4')
    await page.mouse.up()
    await expectBoard(page, { e2: null, e4: 'white-pawn' })
  })

  test('a piece goes back if the browser misses the release', async ({ page }) => {
    await moveMouseTo(page, 'e2')
    await page.mouse.down()
    await moveMouseTo(page, 'e4')
    // What the page sees when the button came up where it could not notice.
    await page.evaluate(() => {
      window.dispatchEvent(new MouseEvent('mousemove', { buttons: 0 }))
    })
    await expectBoard(page, {})
    await page.mouse.up()
    await expectBoard(page, {})
  })

  test('a burst of fast clicks moves each piece once', async ({ page }) => {
    const names = ['e2', 'e4', 'e7', 'e5', 'g1', 'g1', 'd4', 'b8', 'c6', 'e4', 'e5']
    const points = []
    for (const name of names) points.push(await middleOf(page, name))
    // All sent at once, without waiting for the page in between.
    await Promise.all(
      points.flatMap(({ x, y }) => [
        page.mouse.move(x, y),
        page.mouse.down(),
        page.mouse.up(),
      ]),
    )
    await expectBoard(page, {
      e2: null, e7: null, b8: null, c6: 'black-knight', e5: 'white-pawn',
    })
  })
})
