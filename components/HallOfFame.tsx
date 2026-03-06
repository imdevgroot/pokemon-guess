'use client'
import { useEffect, useState } from 'react'
import { getHallOfFame, HallOfFameEntry } from '@/lib/storage'
import styles from './HallOfFame.module.css'

function formatName(name: string) {
  return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-')
}

export function HallOfFame() {
  const [entries, setEntries] = useState<HallOfFameEntry[]>([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const raw = getHallOfFame()
    // Sort by fewest guesses (wins first, then by guesses)
    const sorted = [...raw].sort((a, b) => {
      if (a.won && !b.won) return -1
      if (!a.won && b.won) return 1
      return a.guessesUsed - b.guessesUsed
    })
    setEntries(sorted)
  }, [])

  const best = entries.find(e => e.won)

  function handleShareBest() {
    if (!best) return
    const text = `🏆 My best Who's That Pokémon? game:\n` +
      `Pokémon: ${formatName(best.pokemonName)}\n` +
      `Guesses: ${best.guessesUsed}/6\n` +
      `Difficulty: ${best.difficulty.charAt(0).toUpperCase() + best.difficulty.slice(1)}\n` +
      `Date: ${best.date}\n` +
      `pokemon-guess-nupeeks.vercel.app`
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (entries.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyIcon}>🏆</p>
        <p className={styles.emptyText}>No games recorded yet.</p>
        <p className={styles.emptySubtext}>Complete some games to fill your Hall of Fame!</p>
      </div>
    )
  }

  return (
    <div className={styles.hofWrap}>
      <div className={styles.hofHeader}>
        <h2 className={styles.hofTitle}>🏆 Hall of Fame</h2>
        {best && (
          <button className={styles.shareBtn} onClick={handleShareBest}>
            {copied ? '✓ Copied!' : '📤 Share My Best'}
          </button>
        )}
      </div>

      <div className={styles.table}>
        <div className={styles.headerRow}>
          <span>Date</span>
          <span>Pokémon</span>
          <span>Guesses</span>
          <span>Mode</span>
          <span>Result</span>
        </div>
        {entries.map(entry => (
          <div key={entry.id} className={`${styles.row} ${entry.won ? styles.winRow : styles.loseRow}`}>
            <span className={styles.date}>{entry.date}</span>
            <span className={styles.poke}>{formatName(entry.pokemonName)}</span>
            <span className={styles.guesses}>{entry.guessesUsed}/6</span>
            <span className={`${styles.diff} ${styles[entry.difficulty]}`}>
              {entry.difficulty.charAt(0).toUpperCase() + entry.difficulty.slice(1)}
            </span>
            <span className={styles.result}>{entry.won ? '✅' : '❌'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
