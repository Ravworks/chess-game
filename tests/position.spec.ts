// Not from ./test, because these pages should log an error.
import { expect, test } from '@playwright/test'
import { openPage, openPosition } from './helpers'

for (const fen of ['nonsense', '', '4k3/8/8/8/8/8/8/4K3 w KQ - 0 1']) {
  test(`a position that is not valid is an error: "${fen}"`, async ({ page }) => {
    const error = page.waitForEvent('pageerror')
    await openPosition(page, fen)
    expect((await error).message).toContain('Invalid FEN')
  })
}

for (const [name, value] of [
  ['opponent', 'stockfish'],
  ['opponent', ''],
  ['seed', '-1'],
  ['seed', '1.5'],
  ['seed', '4294967296'],
] as const) {
  test(`this ${name} is not valid and is an error: "${value}"`, async ({ page }) => {
    const error = page.waitForEvent('pageerror')
    await openPage(page, { [name]: value })
    expect((await error).message).toContain(`Invalid ${name}`)
  })
}
