import { useCallback, useState } from 'react'
import { START_RATING, updateRating } from './rating'
import type { Outcome } from './score'

/** Your progress against the bot, saved in this browser. */
export interface Profile {
  rating: number
  games: number
  wins: number
  draws: number
  losses: number
  totalPoints: number
  bestGamePoints: number
  /** The latest rated game, so the result card can show what changed (and nothing counts twice). */
  lastGame: {
    id: string
    endedAt?: number
    ratingBefore: number
    ratingAfter: number
    /** Set once the analysis has scored the game. */
    points?: number
  } | null
}

const STORAGE_KEY = 'ajedrez-trainer:profile'

const NEW_PROFILE: Profile = {
  rating: START_RATING,
  games: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  totalPoints: 0,
  bestGamePoints: 0,
  lastGame: null,
}

function load(): Profile {
  try {
    return { ...NEW_PROFILE, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') }
  } catch {
    return NEW_PROFILE
  }
}

/** Counts a finished game: result and rating. Does nothing if this game was already counted. */
export function recordResult(p: Profile, gameId: string, opponentElo: number, outcome: Outcome): Profile {
  if (p.lastGame?.id === gameId) return p
  const ratingAfter = updateRating(p.rating, opponentElo, outcome, p.games)
  return {
    ...p,
    rating: ratingAfter,
    games: p.games + 1,
    wins: p.wins + (outcome === 'win' ? 1 : 0),
    draws: p.draws + (outcome === 'draw' ? 1 : 0),
    losses: p.losses + (outcome === 'loss' ? 1 : 0),
    lastGame: { id: gameId, endedAt: Date.now(), ratingBefore: p.rating, ratingAfter },
  }
}

/** Adds the game's points once its analysis is done. Only for the latest rated game, once. */
export function recordPoints(p: Profile, gameId: string, points: number): Profile {
  if (p.lastGame?.id !== gameId || p.lastGame.points !== undefined) return p
  return {
    ...p,
    totalPoints: p.totalPoints + points,
    bestGamePoints: Math.max(p.bestGamePoints, points),
    lastGame: { ...p.lastGame, points },
  }
}

/** Starts over: rating back to the start, no games. */
export function resetProfile(): Profile {
  localStorage.removeItem(STORAGE_KEY)
  return NEW_PROFILE
}

/** Profile state that saves itself on every change. */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>(load)
  const update = useCallback((change: (p: Profile) => Profile) => {
    setProfile((prev) => {
      const next = change(prev)
      if (next !== prev) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])
  return [profile, update] as const
}
