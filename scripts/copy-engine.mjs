// Copies the Stockfish engine (lite, single-threaded WASM build) into public/ so the
// browser can load it as a Web Worker. Runs automatically after `npm install`.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'node_modules', 'stockfish', 'bin')
const dest = join(root, 'public', 'stockfish')
mkdirSync(dest, { recursive: true })
for (const file of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  copyFileSync(join(src, file), join(dest, file))
}
// Stockfish is GPL-3.0: its license text ships next to the engine.
copyFileSync(join(root, 'node_modules', 'stockfish', 'Copying.txt'), join(dest, 'COPYING.txt'))
console.log('Stockfish copiado a public/stockfish')
