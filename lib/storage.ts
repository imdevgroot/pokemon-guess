import type { Difficulty } from './pokemon'

export interface Stats {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  bestStreak: number
  guessDistribution: number[]
  lastPlayedDate: string
  lastWonDate: string
}

export interface HallOfFameEntry {
  id: string
  date: string
  pokemonName: string
  guessesUsed: number
  difficulty: Difficulty
  won: boolean
}

const STATS_KEY = 'wtp_stats'
const DAILY_STATE_KEY = 'wtp_daily_'
const HALL_OF_FAME_KEY = 'wtp_hof'
const DIFFICULTY_KEY = 'wtp_difficulty'

export function getStats(): Stats {
  if (typeof window === 'undefined') return defaultStats()
  try {
    const raw = localStorage.getItem(STATS_KEY)
    return raw ? { ...defaultStats(), ...JSON.parse(raw) } : defaultStats()
  } catch {
    return defaultStats()
  }
}

function defaultStats(): Stats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    bestStreak: 0,
    guessDistribution: [0, 0, 0, 0, 0, 0],
    lastPlayedDate: '',
    lastWonDate: '',
  }
}

export function saveStats(stats: Stats) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STATS_KEY, JSON.stringify(stats))
}

export function recordResult(won: boolean, guessNumber: number, dateStr: string) {
  const stats = getStats()
  stats.gamesPlayed++
  stats.lastPlayedDate = dateStr

  if (won) {
    stats.gamesWon++
    stats.guessDistribution[guessNumber - 1]++
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yStr = yesterday.toISOString().split('T')[0]
    if (stats.lastWonDate === yStr || stats.lastWonDate === dateStr) {
      // continue streak
    } else {
      stats.currentStreak = 0
    }
    stats.currentStreak++
    stats.lastWonDate = dateStr
    if (stats.currentStreak > stats.bestStreak) {
      stats.bestStreak = stats.currentStreak
    }
  } else {
    stats.currentStreak = 0
  }

  saveStats(stats)
}

export interface DailyState {
  date: string
  guesses: string[]
  won: boolean
  lost: boolean
}

export function getDailyState(dateStr: string): DailyState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(DAILY_STATE_KEY + dateStr)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveDailyState(state: DailyState) {
  if (typeof window === 'undefined') return
  localStorage.setItem(DAILY_STATE_KEY + state.date, JSON.stringify(state))
}

// Hall of Fame
export function getHallOfFame(): HallOfFameEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(HALL_OF_FAME_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function addHallOfFameEntry(entry: Omit<HallOfFameEntry, 'id'>) {
  if (typeof window === 'undefined') return
  const hof = getHallOfFame()
  const newEntry: HallOfFameEntry = { ...entry, id: `${Date.now()}-${Math.random()}` }
  hof.push(newEntry)
  // Keep last 100 entries
  const trimmed = hof.slice(-100)
  localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(trimmed))
}

// Difficulty preference
export function getDifficulty(): Difficulty {
  if (typeof window === 'undefined') return 'medium'
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY)
    if (raw === 'easy' || raw === 'medium' || raw === 'hard') return raw
    return 'medium'
  } catch {
    return 'medium'
  }
}

export function saveDifficulty(difficulty: Difficulty) {
  if (typeof window === 'undefined') return
  localStorage.setItem(DIFFICULTY_KEY, difficulty)
}
