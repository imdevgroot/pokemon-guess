'use client'
import { useEffect, useState } from 'react'
import { getStats, Stats } from '@/lib/storage'
import styles from './StatsModal.module.css'

interface Props {
  onClose: () => void
}

export function StatsModal({ onClose }: Props) {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    setStats(getStats())
  }, [])

  if (!stats) return null

  const winPct = stats.gamesPlayed > 0
    ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
    : 0
  const maxDist = Math.max(...stats.guessDistribution, 1)

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <button className={styles.close} onClick={onClose}>✕</button>
        <h2 className={styles.title}>📊 Statistics</h2>

        <div className={styles.statRow}>
          <div className={styles.stat}>
            <span className={styles.statNum}>{stats.gamesPlayed}</span>
            <span className={styles.statLabel}>Played</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>{winPct}%</span>
            <span className={styles.statLabel}>Win %</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>{stats.currentStreak}</span>
            <span className={styles.statLabel}>🔥 Streak</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>{stats.bestStreak}</span>
            <span className={styles.statLabel}>Best</span>
          </div>
        </div>

        <h3 className={styles.distTitle}>Guess Distribution</h3>
        <div className={styles.distribution}>
          {stats.guessDistribution.map((count, i) => (
            <div key={i} className={styles.distRow}>
              <span className={styles.distLabel}>{i + 1}</span>
              <div className={styles.distBarWrap}>
                <div
                  className={styles.distBar}
                  style={{ width: `${(count / maxDist) * 100}%` }}
                >
                  {count > 0 && <span>{count}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
