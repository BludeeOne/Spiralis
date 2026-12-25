// hear.ts — runs the browser's note detection for chord_report.py
// usage: node hear.ts <sample rate> <length of each piece>...
// raw float32 samples come in on stdin one piece after another, and the notes go out as JSON
import { readFileSync } from 'node:fs'

import { hearNotes } from '../../frontend/src/audio/chroma.ts'

const [rate, ...lengths] = process.argv.slice(2).map(Number)
const bytes = readFileSync(0)
const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))

let at = 0
const heard = lengths.map((length) => hearNotes(samples.subarray(at, (at += length)), rate))
console.log(JSON.stringify(heard))
