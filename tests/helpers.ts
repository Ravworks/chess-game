// What several test files need to play on the page and look at the board.
import type { Locator, Page } from '@playwright/test'
import { START } from './start'
import { expect } from './test'

// The two sizes of AC-7: the page area inside the browser window.
export const SIZES = [
  { width: 1280, height: 600 },
  { width: 1920, height: 950 },
]

/**
 * Opens the page with these values in its address. Without an opponent, the test moves
 * both sides.
 */
export async function openPage(
  page: Page,
  values: { opponent?: string; position?: string; seed?: string } = {},
) {
  await page.goto(`/?${new URLSearchParams({ opponent: 'none', ...values })}`)
}

// Opens the page with a position in FEN instead of the starting position.
export async function openPosition(page: Page, fen: string) {
  await openPage(page, { position: fen })
}

export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error(`Not on the page: ${locator}`)
  return box
}

export function squareOf(page: Page, name: string): Locator {
  return page.locator(`[data-square="${name}"]`)
}

/** The middle of a square, in the window. */
export async function middleOf(page: Page, name: string) {
  const box = await boxOf(squareOf(page, name))
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

export async function moveMouseTo(page: Page, name: string) {
  const { x, y } = await middleOf(page, name)
  await page.mouse.move(x, y, { steps: 4 })
}

export async function click(page: Page, name: string) {
  const { x, y } = await middleOf(page, name)
  await page.mouse.click(x, y)
}

export async function drag(page: Page, from: string, to: string) {
  await moveMouseTo(page, from)
  await page.mouse.down()
  await moveMouseTo(page, to)
  await page.mouse.up()
}

// The two ways to make a move.
export const WAYS_TO_MOVE = [
  ['dragging', drag],
  [
    'clicking',
    async (page: Page, from: string, to: string) => {
      await click(page, from)
      await click(page, to)
    },
  ],
] as const

/**
 * All pieces and marks that should be on the board. Anything left out should not be
 * there. Lists of squares are written as 'e3 e4', in any order.
 */
export type Expected = {
  pieces: Record<string, string>
  selected?: string
  legal?: string // the squares marked as a move
  captures?: string // the squares marked as a capture
  lastMove?: string // from and to, in that order
}

/**
 * Checks the whole board: these pieces and marks and no others, and one picture for
 * each piece, all lying still in the middle of their squares.
 */
export async function expectPieces(page: Page, expected: Expected) {
  const actual = await page.locator('[data-square]').evaluateAll((squares) => {
    const pieces: Record<string, string> = {}
    const marks: string[] = []
    const problems: string[] = []
    for (const square of squares as HTMLElement[]) {
      const { square: name = '', piece, selected, legal, lastMove } = square.dataset
      if (piece) pieces[name] = piece
      if (selected !== undefined) marks.push(`${name} selected ${selected}`)
      if (legal !== undefined) marks.push(`${name} legal ${legal}`)
      if (lastMove !== undefined) marks.push(`${name} last move ${lastMove}`)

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
    return { pieces, marks: marks.sort(), problems }
  })

  const { pieces, selected = '', legal = '', captures = '', lastMove = '' } = expected
  const [from, to] = listOf(lastMove)
  const marks = [
    ...listOf(selected).map((name) => `${name} selected true`),
    ...listOf(legal).map((name) => `${name} legal move`),
    ...listOf(captures).map((name) => `${name} legal capture`),
    ...(from ? [`${from} last move from`, `${to} last move to`] : []),
  ]
  expect(actual).toEqual({ pieces, marks: marks.sort(), problems: [] })
}

/**
 * The same, for a game from the official starting position: the starting pieces with
 * some squares changed. `null` empties a square.
 */
export async function expectBoard(
  page: Page,
  changes: Record<string, string | null>,
  marks: Omit<Expected, 'pieces'> = {},
) {
  const pieces: Record<string, string> = {}
  for (const [name, piece] of Object.entries({ ...START, ...changes })) {
    if (piece) pieces[name] = piece
  }
  await expectPieces(page, { pieces, ...marks })
}

function listOf(squares: string): string[] {
  return squares.split(' ').filter(Boolean)
}
