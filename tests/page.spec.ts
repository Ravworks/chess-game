import { expect, test } from './test'

test('the page opens', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Chess Game')
  await expect(page.getByRole('heading', { name: 'Chess Game' })).toBeVisible()
  await page.screenshot({ path: 'artifacts/page.png' })
})
