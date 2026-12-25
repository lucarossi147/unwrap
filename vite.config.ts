import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // works under any repository name
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  test: {
    environment: 'jsdom',
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
})
