import type { Locator } from '@playwright/test'
import { settings } from '../src/settings'
import { expect, test } from './test'

const files = [...'abcdefgh']
const ranks = [...'12345678']

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Chess Game')
})

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error(`Not on the page: ${locator}`)
  return box
}

// How light the background is, from 0 (black) to 765 (white).
function lightness(square: Locator): Promise<number> {
  return square.evaluate((element) => {
    const rgb = getComputedStyle(element).backgroundColor.match(/\d+/g) ?? []
    return rgb.slice(0, 3).reduce((sum, part) => sum + Number(part), 0)
  })
}

// Every colour that fills a part of the picture on this square.
function fillsOf(square: Locator): Promise<string[]> {
  return square
    .locator('svg *')
    .evaluateAll((parts) => parts.map((part) => getComputedStyle(part).fill))
}

// '#ff0000' as the browser reports it: 'rgb(255, 0, 0)'.
function toRgb(hex: string): string {
  const parts = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return `rgb(${parts.join(', ')})`
}

test('the board has 8 by 8 squares, with White at the bottom', async ({ page }) => {
  await expect(page.locator('[data-square]')).toHaveCount(64)

  const a1 = page.locator('[data-square="a1"]')
  const corner = await boxOf(a1)
  expect(corner.width).toBeGreaterThan(0)
  expect(corner.height).toBe(corner.width)
  const dark = await lightness(a1)
  const light = await lightness(page.locator('[data-square="h1"]'))
  expect(light, 'the bottom right corner is light').toBeGreaterThan(dark + 100)

  for (const [column, file] of files.entries()) {
    for (const [row, rank] of ranks.entries()) {
      const square = page.locator(`[data-square="${file}${rank}"]`)
      expect(await boxOf(square), file + rank).toEqual({
        x: corner.x + column * corner.width,
        y: corner.y - row * corner.width,
        width: corner.width,
        height: corner.width,
      })
      expect(await lightness(square), file + rank).toBe(
        (column + row) % 2 === 0 ? dark : light,
      )
    }
  }
})

test('the letters and numbers are beside their own squares', async ({ page }) => {
  const a1 = await boxOf(page.locator('[data-square="a1"]'))

  for (const [column, file] of files.entries()) {
    const label = await boxOf(page.getByText(file, { exact: true }))
    expect(label.x + label.width / 2, file).toBe(a1.x + (column + 0.5) * a1.width)
    expect(label.y, file).toBeGreaterThanOrEqual(a1.y + a1.height)
  }
  for (const [row, rank] of ranks.entries()) {
    const label = await boxOf(page.getByText(rank, { exact: true }))
    expect(label.y + label.height / 2, rank).toBe(a1.y + (0.5 - row) * a1.height)
    expect(label.x + label.width, rank).toBeLessThanOrEqual(a1.x)
  }

  // Large enough to read, and not in the colour of the page.
  for (const text of [...files, ...ranks]) {
    const label = page.getByText(text, { exact: true })
    const fontSize = await label.evaluate((e) => getComputedStyle(e).fontSize)
    expect(parseFloat(fontSize), text).toBeGreaterThanOrEqual(10)
    await expect(label).toHaveCSS('color', toRgb(settings.labelColor))
  }
  expect(settings.labelColor).not.toBe(settings.pageColor)
})

test('all 12 kinds of piece are drawn on the right squares', async ({ page }) => {
  // The test position in src/main.ts.
  const expected = {
    b8: 'black-rook',
    g8: 'black-king',
    d7: 'black-queen',
    g7: 'black-pawn',
    c6: 'black-knight',
    e6: 'black-bishop',
    c4: 'white-bishop',
    e4: 'white-pawn',
    f3: 'white-knight',
    e2: 'white-queen',
    d1: 'white-rook',
    g1: 'white-king',
  }

  // One picture on each of these squares, and none anywhere else.
  await expect(page.locator('[data-piece]')).toHaveCount(12)
  await expect(page.locator('[data-square] svg')).toHaveCount(12)

  const pictures = new Set<string>()
  for (const [name, piece] of Object.entries(expected)) {
    const square = page.locator(`[data-square="${name}"]`)
    await expect(square).toHaveAttribute('data-piece', piece)

    const squareBox = await boxOf(square)
    const pictureBox = await boxOf(square.locator('svg'))
    expect(pictureBox.width, piece).toBeGreaterThan(squareBox.width / 2)
    expect(pictureBox.width, piece).toBeLessThanOrEqual(squareBox.width)

    // Drawn in the colour of its side.
    const color = piece.startsWith('white')
      ? settings.whitePieceColor
      : settings.blackPieceColor
    expect(await fillsOf(square), piece).toContain(toRgb(color))

    pictures.add(await square.locator('svg').innerHTML())
  }
  expect(pictures.size, 'different pictures').toBe(12)
})

for (const size of [
  { width: 1280, height: 600 },
  { width: 1920, height: 950 },
]) {
  const name = `${size.width}x${size.height}`

  test(`the whole board is visible without scrolling at ${name}`, async ({ page }) => {
    await page.setViewportSize(size)

    const [contentWidth, contentHeight] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ])
    expect(contentWidth).toBeLessThanOrEqual(size.width)
    expect(contentHeight).toBeLessThanOrEqual(size.height)

    // The corners, and the labels furthest from the middle.
    for (const part of [
      page.locator('[data-square="a8"]'),
      page.locator('[data-square="h1"]'),
      page.getByText('8', { exact: true }),
      page.getByText('h', { exact: true }),
    ]) {
      await expect(part).toBeInViewport({ ratio: 1 })
    }

    // Visible, but also large enough to be the main thing on the page.
    const square = await boxOf(page.locator('[data-square="a1"]'))
    expect(square.height * 8).toBeGreaterThan(size.height * 0.8)

    await page.screenshot({ path: `artifacts/board-${name}.png` })
  })
}
