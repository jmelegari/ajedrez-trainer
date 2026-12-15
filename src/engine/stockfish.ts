/**
 * Talks to Stockfish (WASM, running in a Web Worker) over the UCI protocol.
 * One search runs at a time; new searches wait in a queue.
 */

export interface EngineLine {
  /** 1 = best line, 2 = second best, … */
  multipv: number
  depth: number
  /** Evaluation in centipawns from the side to move's point of view. */
  scoreCp?: number
  /** Mate in N moves (negative: the side to move gets mated). */
  mate?: number
  /** Moves in UCI notation (e2e4, e7e8q…). */
  pv: string[]
}

export interface SearchResult {
  /** UCI move, or null when the position has no legal moves. */
  bestMove: string | null
  /** Final line for each multipv index, best first. */
  lines: EngineLine[]
}

export interface SearchParams {
  fen: string
  depth?: number
  movetime?: number
  multiPv?: number
  /** 0–20; 20 is full strength. */
  skillLevel?: number
  /** Limit strength to an Elo rating (1320–3190). */
  elo?: number
}

const ENGINE_URL = `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`

export class StockfishEngine {
  private worker: Worker
  private listeners = new Set<(line: string) => void>()
  private ready: Promise<void>
  private queue: Promise<unknown> = Promise.resolve()

  constructor(url = ENGINE_URL) {
    this.worker = new Worker(url)
    this.worker.onmessage = (e: MessageEvent) => {
      const line = String(e.data)
      for (const listener of this.listeners) listener(line)
    }
    this.ready = this.handshake()
  }

  private send(cmd: string) {
    this.worker.postMessage(cmd)
  }

  /** Resolves with the first line that matches; `onLine` sees every line until then. */
  private waitFor(match: (line: string) => boolean, onLine?: (line: string) => void): Promise<string> {
    return new Promise((resolve) => {
      const listener = (line: string) => {
        onLine?.(line)
        if (match(line)) {
          this.listeners.delete(listener)
          resolve(line)
        }
      }
      this.listeners.add(listener)
    })
  }

  private async handshake() {
    const uciok = this.waitFor((l) => l === 'uciok')
    this.send('uci')
    await uciok
    await this.isReady()
  }

  private isReady() {
    const readyok = this.waitFor((l) => l === 'readyok')
    this.send('isready')
    return readyok
  }

  /** Waits until the engine has loaded. */
  whenReady() {
    return this.ready
  }

  search(params: SearchParams): Promise<SearchResult> {
    const run = this.queue.then(() => this.runSearch(params))
    this.queue = run.catch(() => undefined)
    return run
  }

  /** Ends the current search early; it still resolves with its best move so far. */
  stop() {
    this.send('stop')
  }

  newGame() {
    this.send('ucinewgame')
  }

  terminate() {
    this.worker.terminate()
  }

  private async runSearch(p: SearchParams): Promise<SearchResult> {
    await this.ready

    // Options persist between searches, so set every one each time.
    this.send(`setoption name MultiPV value ${p.multiPv ?? 1}`)
    this.send(`setoption name Skill Level value ${p.skillLevel ?? 20}`)
    this.send(`setoption name UCI_LimitStrength value ${p.elo ? 'true' : 'false'}`)
    if (p.elo) this.send(`setoption name UCI_Elo value ${Math.round(p.elo)}`)
    await this.isReady()

    const lines = new Map<number, EngineLine>()
    const done = this.waitFor(
      (l) => l.startsWith('bestmove'),
      (l) => {
        const info = parseInfo(l)
        if (info) lines.set(info.multipv, info)
      },
    )

    this.send(`position fen ${p.fen}`)
    const limits = [p.depth && `depth ${p.depth}`, p.movetime && `movetime ${p.movetime}`].filter(Boolean)
    this.send(`go ${limits.join(' ') || 'depth 12'}`)

    const best = (await done).split(' ')[1]
    return {
      bestMove: best && best !== '(none)' ? best : null,
      lines: [...lines.values()].sort((a, b) => a.multipv - b.multipv),
    }
  }
}

/** Parses an `info … score … pv …` line; ignores other info lines and bound scores. */
export function parseInfo(line: string): EngineLine | null {
  if (!line.startsWith('info ') || !line.includes(' pv ')) return null
  if (line.includes('lowerbound') || line.includes('upperbound')) return null
  const depth = /\bdepth (\d+)/.exec(line)
  const score = /\bscore (cp|mate) (-?\d+)/.exec(line)
  if (!depth || !score) return null
  const multipv = /\bmultipv (\d+)/.exec(line)
  const value = Number(score[2])
  return {
    multipv: multipv ? Number(multipv[1]) : 1,
    depth: Number(depth[1]),
    ...(score[1] === 'cp' ? { scoreCp: value } : { mate: value }),
    pv: line.slice(line.indexOf(' pv ') + 4).trim().split(' '),
  }
}

/** Single score for comparing lines: mates beat any material edge, faster mates beat slower ones. */
export function lineScore(line: EngineLine): number {
  if (line.mate === undefined) return line.scoreCp ?? 0
  return line.mate > 0 ? 100_000 - line.mate * 100 : -100_000 - line.mate * 100
}

let botEngine: StockfishEngine | null = null
let analysisEngine: StockfishEngine | null = null

/** The engine the bot plays with, created on first use. */
export function getBotEngine(): StockfishEngine {
  botEngine ??= new StockfishEngine()
  return botEngine
}

/** A separate engine for analysis, so it never waits behind the bot. */
export function getAnalysisEngine(): StockfishEngine {
  analysisEngine ??= new StockfishEngine()
  return analysisEngine
}
