/** onPhone.ts — asks the music theory that runs on the phone itself. Only the iPhone app has it, and it starts along with the app */
import type { Reply } from './python'

type Waiting = { resolve: (answer: unknown) => void; reject: (err: Error) => void }

const worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' })
const waiting = new Map<number, Waiting>()
let asks = 0
let stuck = false // it couldn't even start

const STUCK = 'The music theory isn’t working. Close Spiralis and open it again.'

worker.onmessage = ({ data: { id, answer, refused, broken } }: MessageEvent<Reply & { id: number; broken?: string }>) => {
  const { resolve, reject } = waiting.get(id)!
  waiting.delete(id)
  if (broken) console.error(broken)
  if (broken || refused) reject(new Error(refused ?? STUCK))
  else resolve(answer)
}

worker.onerror = () => {
  stuck = true
  for (const { reject } of waiting.values()) reject(new Error(STUCK))
  waiting.clear()
}

export const ask = (name: string, asked: object) => new Promise<unknown>((resolve, reject) => {
  if (stuck) return reject(new Error(STUCK))
  waiting.set(asks, { resolve, reject })
  worker.postMessage({ id: asks++, name, asked })
})
