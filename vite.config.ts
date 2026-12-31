import { defineConfig } from 'vite'

export default defineConfig({
  // Answer "not found" for a missing file, instead of sending the start page.
  // Otherwise a missing image goes unnoticed in the tests.
  appType: 'mpa',
})
