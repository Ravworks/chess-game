import type { Page } from '@playwright/test'
import { settings } from '../src/settings'
import {
  boxOf,
  click,
  drag,
  expectBoard,
  expectPieces,
  middleOf,
  moveMouseTo,
  openPage,
  openPosition,
  squareOf,
  WAYS_TO_MOVE,
} from './helpers'
import { expect, test } from './test'

// Each test has its own page, so they can run at the same time.
test.describe.configure({ mode: 'parallel' })

test.beforeEach(async ({ page }) => {
  await openPage(page)
  await expectBoard(page, {})
})

const E4 = { e2: null, e4: 'white-pawn' }
const AFTER_E4 = { lastMove: 'e2 e4' }
const E2_SELECTED = { selected: 'e2', legal: 'e3 e4' }

// A black knight on d5 that can capture two of the white pawns.
const CAPTURES = 'r3k3/2p1p3/1p6/3n4/8/2P1P3/8/4K3 b - - 0 1'

/** What the browser draws as the background of a square. */
function backgroundOf(page: Page, name: string) {
  return squareOf(page, name).evaluate((element) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(element)
    return { color: backgroundColor, picture: backgroundImage }
  })
}

for (const [way, move] of WAYS_TO_MOVE) {
  test.describe(`${way} plays by the rules`, () => {
    test('White starts and the turns alternate', async ({ page }) => {
      await move(page, 'e7', 'e5') // not Black's turn
      await expectBoard(page, {})
      await move(page, 'e2', 'e4')
      await expectBoard(page, E4, AFTER_E4)
      await move(page, 'd2', 'd4') // not White's turn
      await expectBoard(page, E4, AFTER_E4)
      await move(page, 'd7', 'd5')
      const pieces = { ...E4, d7: null, d5: 'black-pawn' }
      await expectBoard(page, pieces, { lastMove: 'd7 d5' })
      await move(page, 'e4', 'd5')
      await expectBoard(
        page,
        { e2: null, d7: null, d5: 'white-pawn' },
        { lastMove: 'e4 d5' },
      )
    })

    test('moves that are not allowed change nothing', async ({ page }) => {
      for (const [from, to] of [
        ['e2', 'e5'], // too far
        ['e2', 'd3'], // nothing to capture
        ['a1', 'a3'], // over its own pawn
        ['d1', 'd7'], // over its own pawn, to the other side
        ['a1', 'e4'], // not how a rook moves
      ] as const) {
        await move(page, from, to)
        await expectBoard(page, {})
      }
      // Not to a square of its own side. A click there selects that piece instead.
      await drag(page, 'a1', 'b1')
      await expectBoard(page, {})

      // The rook protects its king.
      const pieces = {
        a8: 'black-king', e8: 'black-rook', e2: 'white-rook', e1: 'white-king',
      }
      await openPosition(page, 'k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1')
      await move(page, 'e2', 'd2')
      await expectPieces(page, { pieces })
      await move(page, 'e2', 'e8')
      await expectPieces(page, {
        pieces: { e8: 'white-rook', e1: 'white-king', a8: 'black-king' },
        lastMove: 'e2 e8',
      })
    })

    test('castling moves the king and the rook, on both sides', async ({ page }) => {
      await openPosition(page, 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
      const blackPieces = { a8: 'black-rook', e8: 'black-king', h8: 'black-rook' }
      await move(page, 'e1', 'g1')
      const short = { a1: 'white-rook', f1: 'white-rook', g1: 'white-king' }
      await expectPieces(page, {
        pieces: { ...blackPieces, ...short },
        lastMove: 'e1 g1',
      })
      await move(page, 'e8', 'c8')
      await expectPieces(page, {
        pieces: { c8: 'black-king', d8: 'black-rook', h8: 'black-rook', ...short },
        lastMove: 'e8 c8',
      })
    })

    test('en passant takes the pawn that was passed', async ({ page }) => {
      for (const [from, to] of [
        ['e2', 'e4'], ['a7', 'a6'], ['e4', 'e5'], ['d7', 'd5'],
      ] as const) {
        await move(page, from, to)
      }
      await click(page, 'e5')
      const before = { e2: null, a7: null, a6: 'black-pawn', d7: null }
      await expectBoard(
        page,
        { ...before, e5: 'white-pawn', d5: 'black-pawn' },
        { selected: 'e5', legal: 'e6', captures: 'd6', lastMove: 'd7 d5' },
      )
      await click(page, 'e5')
      await move(page, 'e5', 'd6')
      await expectBoard(
        page,
        { ...before, d6: 'white-pawn' },
        { lastMove: 'e5 d6' },
      )
    })
  })
}

test.describe('dragging', () => {
  test('holds the piece at the mouse, above the others', async ({ page }) => {
    await openPosition(page, '4k3/3p4/8/8/8/8/8/3QK3 w - - 0 1')
    await moveMouseTo(page, 'd1')
    await page.mouse.down()
    await moveMouseTo(page, 'd7')

    const mouse = await middleOf(page, 'd7')
    const box = await boxOf(page.locator('[data-square="d1"] svg'))
    expect(box.x + box.width / 2).toBeCloseTo(mouse.x, 0)
    expect(box.y + box.height / 2).toBeCloseTo(mouse.y, 0)
    await page.screenshot({ path: 'artifacts/dragging.png' })

    await page.mouse.up()
    await expectPieces(page, {
      pieces: { e8: 'black-king', d7: 'white-queen', e1: 'white-king' },
      lastMove: 'd1 d7',
    })
  })

  test('a piece of the other side stays where it is', async ({ page }) => {
    await moveMouseTo(page, 'd7')
    await page.mouse.down()
    await moveMouseTo(page, 'd5')
    await expectBoard(page, {})
    await page.mouse.up()
    await expectBoard(page, {})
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
    const e2 = squareOf(page, 'e2')
    await page.screenshot({ path: 'artifacts/starting-position.png' })
    const colorBefore = (await backgroundOf(page, 'e2')).color

    await click(page, 'e2')
    await expectBoard(page, {}, E2_SELECTED)
    await expect(e2).not.toHaveCSS('background-color', colorBefore)
    await page.screenshot({ path: 'artifacts/selected-piece.png' })

    await click(page, 'e4')
    await expectBoard(page, E4, AFTER_E4)
  })

  test('another piece of the same side selects that one', async ({ page }) => {
    await click(page, 'e2')
    await click(page, 'b1')
    await expectBoard(page, {}, { selected: 'b1', legal: 'a3 c3' })
    await click(page, 'a1') // also if it cannot move
    await expectBoard(page, {}, { selected: 'a1' })
  })

  test('the same piece or any other square cancels the selection', async ({ page }) => {
    for (const name of ['g1', 'e4', 'g8']) {
      await click(page, 'g1')
      await expectBoard(page, {}, { selected: 'g1', legal: 'f3 h3' })
      await click(page, name)
      await expectBoard(page, {})
    }
    await click(page, 'f3')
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
    await expectBoard(page, {}, E2_SELECTED)

    // Also when it crosses the line to the next square.
    const e4 = await boxOf(squareOf(page, 'e4'))
    await page.mouse.move(e4.x + e4.width / 2, e4.y + 1)
    await page.mouse.down()
    await page.mouse.move(e4.x + e4.width / 2, e4.y - 1)
    await page.mouse.up()
    await expectBoard(page, E4, AFTER_E4)
  })
})

test.describe('marks', () => {
  const pieces = {
    a8: 'black-rook', e8: 'black-king', c7: 'black-pawn', e7: 'black-pawn',
    b6: 'black-pawn', d5: 'black-knight', c3: 'white-pawn', e3: 'white-pawn',
    e1: 'white-king',
  }
  const knight = { selected: 'd5', legal: 'b4 f4 f6', captures: 'c3 e3' }

  test('show where a selected or dragged piece may go', async ({ page }) => {
    await openPosition(page, CAPTURES)
    await expectPieces(page, { pieces })
    await click(page, 'd5')
    await expectPieces(page, { pieces, ...knight })
    await page.screenshot({ path: 'artifacts/legal-moves.png' })
    await click(page, 'd5')
    await expectPieces(page, { pieces })

    await moveMouseTo(page, 'd5')
    await page.mouse.down()
    const { x, y } = await middleOf(page, 'd5')
    await page.mouse.move(x + settings.dragStartDistance + 1, y)
    await expect(squareOf(page, 'd5')).toHaveAttribute('data-selected', 'true')
    await expect(page.locator('[data-legal="move"]')).toHaveCount(3)
    await expect(page.locator('[data-legal="capture"]')).toHaveCount(2)
    await page.mouse.up()
    await expectPieces(page, { pieces })
  })

  test('look different from each other', async ({ page }) => {
    await openPosition(page, CAPTURES)
    const plain = await backgroundOf(page, 'f4') // dark, like c3
    await click(page, 'd5')
    const legal = await backgroundOf(page, 'f4')
    const capture = await backgroundOf(page, 'c3')
    const selected = await backgroundOf(page, 'd5')
    await click(page, 'c3')
    const from = await backgroundOf(page, 'd5')
    const to = await backgroundOf(page, 'c3')

    expect(legal.picture).not.toBe(plain.picture)
    expect(capture.picture).not.toBe(plain.picture)
    expect(capture.picture).not.toBe(legal.picture)
    // The selected square has a colour of its own, and so have those of a last move.
    expect(new Set([plain, selected, to].map(({ color }) => color)).size).toBe(3)
    expect(from).toEqual(to)
    const light = await backgroundOf(page, 'h1')
    expect(from.color).not.toBe(light.color)
  })

  test('of the last move stay until the next one', async ({ page }) => {
    await openPosition(page, CAPTURES)
    await click(page, 'd5')
    await click(page, 'e3')
    const { d5: knight, ...others } = pieces
    const rest = { ...others, e3: knight }
    await expectPieces(page, { pieces: rest, lastMove: 'd5 e3' })
    await page.screenshot({ path: 'artifacts/last-move.png' })

    // Also while another piece is selected, or a move is refused.
    await click(page, 'c3')
    const c3 = { selected: 'c3', legal: 'c4' }
    await expectPieces(page, { pieces: rest, ...c3, lastMove: 'd5 e3' })
    await click(page, 'h8')
    await expectPieces(page, { pieces: rest, lastMove: 'd5 e3' })

    await click(page, 'e1')
    await click(page, 'e2')
    const { e1: king, ...withoutKing } = rest
    await expectPieces(page, {
      pieces: { ...withoutKing, e2: king },
      lastMove: 'e1 e2',
    })
  })

  test('of a capture and of the last move can share a square', async ({ page }) => {
    await drag(page, 'e2', 'e4')
    await drag(page, 'd7', 'd5')
    const before = await backgroundOf(page, 'd5')
    await click(page, 'e4')
    const after = await backgroundOf(page, 'd5')
    expect(after.color).toBe(before.color)
    expect(after.picture).not.toBe(before.picture)
    await page.screenshot({ path: 'artifacts/legal-moves-after-a-move.png' })
  })
})

test.describe('in an odd order', () => {
  test('dragging another piece forgets the selected one', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'g1', 'f3')
    const pieces = { g1: null, f3: 'white-knight' }
    await expectBoard(page, pieces, { lastMove: 'g1 f3' })
    await click(page, 'e4')
    await expectBoard(page, pieces, { lastMove: 'g1 f3' })
  })

  test('the selected piece can be dragged', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'e2', 'e4')
    await expectBoard(page, E4, AFTER_E4)
  })

  test('sliding off an empty square is not a click', async ({ page }) => {
    await click(page, 'e2')
    await drag(page, 'e4', 'd4')
    await expectBoard(page, {}, E2_SELECTED)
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
    await expectBoard(page, E4, AFTER_E4)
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

  test('a burst of fast clicks plays every move', async ({ page }) => {
    const names = [
      'e2', 'e4', 'e7', 'e5', 'g1', 'g1', 'g1', 'f3', 'b8', 'c6', 'f3', 'e5',
      'c6', 'e5',
    ]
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
    await expectBoard(
      page,
      { ...E4, e7: null, g1: null, b8: null, e5: 'black-knight' },
      { lastMove: 'c6 e5' },
    )
  })
})

test('a game that has ended allows no move', async ({ page }) => {
  await openPosition(page, 'R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1') // checkmate
  const pieces = {
    a8: 'white-rook', g8: 'black-king', f7: 'black-pawn', g7: 'black-pawn',
    h7: 'black-pawn', e1: 'white-king',
  }
  for (const [from, to] of [['h7', 'h6'], ['a8', 'a7']] as const) {
    await click(page, from)
    await expectPieces(page, { pieces })
    await drag(page, from, to)
    await expectPieces(page, { pieces })
  }
})
