import { boxOf, click, drag, SIZES, squareOf } from './helpers'
import { expect, test } from './test'

test('the panel says whose turn it is', async ({ page }) => {
  await page.goto('/')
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
    await page.goto('/')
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
