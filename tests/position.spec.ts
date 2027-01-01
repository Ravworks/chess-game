// Not from ./test, because these pages should log an error.
import { expect, test } from '@playwright/test'
import { openPosition } from './helpers'

for (const fen of ['nonsense', '', '4k3/8/8/8/8/8/8/4K3 w KQ - 0 1']) {
  test(`a position that is not valid is an error: "${fen}"`, async ({ page }) => {
    const error = page.waitForEvent('pageerror')
    await openPosition(page, fen)
    expect((await error).message).toContain('Invalid FEN')
  })
}
