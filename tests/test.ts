import { expect, test as base } from '@playwright/test'

// Import `test` and `expect` from this file instead of from Playwright. Every
// test then also fails if the page logs an error or cannot load a file.
export const test = base.extend<{ noPageErrors: void }>({
  noPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('requestfailed', (request) =>
        errors.push(`Could not load ${request.url()}`),
      )
      await use()
      expect(errors, 'errors on the page').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
