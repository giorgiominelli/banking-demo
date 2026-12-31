/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    // The design-token tests read src/styles.css as text (?raw); by default Vitest replaces CSS files with an empty string.
    css: { include: [/styles\.css/] },
  },
})
