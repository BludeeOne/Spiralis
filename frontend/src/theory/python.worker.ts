/** python.worker.ts — Python takes a moment to start and to think, so it runs beside the page instead of holding it up */
import { loadPyodide } from 'pyodide'
import createPyodideModule from 'pyodide/pyodide.asm.mjs'

import { startPython, type Files } from './python'

const SOURCES = import.meta.glob<string>(['../../../backend/theory/*.py', '../../../backend/app/{__init__,answers,theory_bridge}.py'], { query: '?raw', import: 'default', eager: true })
const files: Files = Object.fromEntries(Object.entries(SOURCES).map(([path, code]) => [path.replace('../../../backend/', ''), code]))

// vite.config.ts puts the rest of Python in this folder
const python = startPython(() => loadPyodide({ indexURL: '/python/', createPyodideModule }), files)

self.onmessage = async ({ data: { id, name, asked } }: MessageEvent<{ id: number; name: string; asked: object }>) => {
  try {
    self.postMessage({ id, ...(await python)(name, asked) })
  } catch (err) {
    self.postMessage({ id, broken: String(err) })
  }
}
