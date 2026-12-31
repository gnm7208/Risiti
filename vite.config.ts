/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Write dist/sw.js with every built file in it, so one visit is enough to work offline. */
function serviceWorker(): Plugin {
  return {
    name: 'risiti-service-worker',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((file) => file.isFile() && file.name !== 'sw.js')
        .map((file) => join(file.parentPath, file.name))
        .sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(file))
      const urls = files.map((file) => file.replace(/^dist/, '')).map((url) => (url === '/index.html' ? '/' : url))
      const source = readFileSync('src/sw.template.js', 'utf8')
        .replace('__VERSION__', `risiti-${hash.digest('hex').slice(0, 12)}`)
        .replace('__FILES__', JSON.stringify(urls))
      writeFileSync('dist/sw.js', source)
    },
  }
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '') },
  plugins: [react(), tailwindcss(), serviceWorker()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
})
