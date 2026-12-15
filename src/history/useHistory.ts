import { openDB, type IDBPDatabase } from 'idb'
import { useCallback, useEffect, useState } from 'react'
import type { GameRecord } from './record'

/** Games are kept in this browser's IndexedDB. */
const DB_NAME = 'ajedrez-trainer'
const STORE = 'games'

let dbPromise: Promise<IDBPDatabase> | null = null
function db() {
  dbPromise ??= openDB(DB_NAME, 1, {
    upgrade(database) {
      database.createObjectStore(STORE, { keyPath: 'id' })
    },
  })
  return dbPromise
}

const byDate = (a: GameRecord, b: GameRecord) => a.endedAt - b.endedAt

/** All saved games, oldest first, plus save and clear. */
export function useHistory() {
  const [games, setGames] = useState<GameRecord[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    db()
      .then((d) => d.getAll(STORE))
      .then((all: GameRecord[]) => {
        if (!alive) return
        setGames(all.sort(byDate))
        setLoaded(true)
      })
      .catch((err) => {
        console.error('No se pudo leer el historial', err)
        if (alive) setLoaded(true)
      })
    return () => {
      alive = false
    }
  }, [])

  /** Adds or replaces a game (same id). */
  const save = useCallback(async (record: GameRecord) => {
    setGames((prev) => [...prev.filter((g) => g.id !== record.id), record].sort(byDate))
    await (await db()).put(STORE, record)
  }, [])

  const clear = useCallback(async () => {
    setGames([])
    await (await db()).clear(STORE)
  }, [])

  return { games, loaded, save, clear }
}
