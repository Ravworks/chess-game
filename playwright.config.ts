import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Tests of the real page in Chromium. They are in tests/, as *.spec.ts.

// Claude's cloud machines cannot download a browser but have this one.
// Everywhere else, scripts/setup downloads the browser Playwright expects.
const installedChromium = '/opt/pw-browsers/chromium'

// Not Vite's usual port, so a game that is already running is not in the way.
const url = 'http://127.0.0.1:5199'

export default defineConfig({
  testDir: 'tests',
  outputDir: 'artifacts/test-results',
  forbidOnly: true,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: url,
    screenshot: 'only-on-failure',
    launchOptions: existsSync(installedChromium)
      ? { executablePath: installedChromium }
      : {},
  },
  webServer: {
    // --bypass-lock lets it run beside a game that was started with npm start.
    command: 'npx vite --host 127.0.0.1 --port 5199 --strictPort --bypass-lock',
    url,
    reuseExistingServer: false,
  },
})
