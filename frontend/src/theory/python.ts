/** python.ts — starts Python in the browser and lets it answer with the backend's own code, backend/app/answers.py */
import type { loadPyodide } from 'pyodide'

export type Files = Record<string, string> // what's in each one, by its path inside backend/

/** The answer, or a sentence for the user that says why there is none. */
export interface Reply { answer?: unknown; refused?: string }

const ASK = `
import json
from app import answers

def ask(name, asked):
    try:
        return json.dumps({"answer": getattr(answers, name)(**json.loads(asked))})
    except answers.Refused as e:
        return json.dumps({"refused": str(e)})

ask
`

/** The name is a function's in answers.py, and what is asked are its arguments. */
export async function startPython(load: () => ReturnType<typeof loadPyodide>, files: Files) {
  const python = await load()
  for (const folder of ['app', 'theory']) python.FS.mkdirTree(folder)
  for (const [path, code] of Object.entries(files)) python.FS.writeFile(path, code)

  const ask = python.runPython(ASK) as (name: string, asked: string) => string
  return (name: string, asked: object): Reply => JSON.parse(ask(name, JSON.stringify(asked)))
}
