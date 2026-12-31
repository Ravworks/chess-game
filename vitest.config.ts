import { defineConfig } from 'vitest/config'

// Tests that need no browser. They sit next to the code, as src/**/*.test.ts.
export default defineConfig({
  test: {
    include: ['src/**/*.{test,spec}.ts'],
    allowOnly: false,
    // There is nothing to test here yet. Remove this line with the first test,
    // so that losing all the tests makes the check fail.
    passWithNoTests: true,
  },
})
