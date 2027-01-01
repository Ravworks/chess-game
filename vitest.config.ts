import { defineConfig } from 'vitest/config'

// Tests that need no browser. They sit next to the code, as src/**/*.test.ts.
export default defineConfig({
  test: {
    include: ['src/**/*.{test,spec}.ts'],
    allowOnly: false,
  },
})
