import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// Python fetches these by name when it starts, see src/theory/python.worker.ts
const python = (): Plugin => ({
  name: 'python',
  apply: 'build',
  generateBundle(_, bundle) {
    // Vite adds a second copy of the big one by itself, which nothing fetches
    for (const name in bundle) if (/pyodide\.asm-.*\.wasm$/.test(name)) delete bundle[name]

    const { resolve } = createRequire(import.meta.url)
    for (const name of ['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
      this.emitFile({ type: 'asset', fileName: `python/${name}`, source: readFileSync(resolve(`pyodide/${name}`)) })
    }
  },
})

// `npm run ios` uses mode "app", which has the theory inside instead of asking the backend.
// `npm run phone` uses mode "phone". Safari only gives a page the microphone
// over https, so that mode serves the app with a self-signed certificate
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'phone' && basicSsl(), mode === 'app' && python()],
  worker: { format: 'es' },
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
}))
