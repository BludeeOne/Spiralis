import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'

// A Mac ignores capitals in file names, so Dial.tsx and dial.ts in one folder are the same import there
test('no two files share an import path on a Mac', () => {
  const files = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' }).filter((file) => /\.[jt]sx?$/.test(file))
  const importPath = (file: string) => file.replace(/\.[jt]sx?$/, '').toLowerCase()
  const clashes = files.filter((file) => files.some((other) => other !== file && importPath(other) === importPath(file)))
  assert.deepEqual(clashes, [])
})
