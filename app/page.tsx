'use client'
import { useState, useEffect } from 'react'
import { Game } from '@/components/Game'
import { HallOfFame } from '@/components/HallOfFame'
import { getDifficulty, saveDifficulty } from '@/lib/storage'
import type { Difficulty } from '@/lib/pokemon'
import styles from './page.module.css'

type Tab = 'daily' | 'classic' | 'hof'

export default function Home() {
  const [tab, setTab] = useState<Tab>('daily')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [muted, setMuted] = useState(false)
  const [difficultyChosen, setDifficultyChosen] = useState(false)

  useEffect(() => {
    const saved = getDifficulty()
    setDifficulty(saved)
    setDifficultyChosen(true)
  }, [])

  function chooseDifficulty(d: Difficulty) {
    setDifficulty(d)
    saveDifficulty(d)
    setDifficultyChosen(true)
  }

  // Show difficulty picker on first load only if not yet stored
  // Actually always show it since it affects daily
  const [showDiffPicker, setShowDiffPicker] = useState(false)

  useEffect(() => {
    // Show diff picker if no difficulty was ever stored
    const stored = typeof window !== 'undefined' ? localStorage.getItem('wtp_difficulty') : null
    if (!stored) setShowDiffPicker(true)
  }, [])

  function applyDifficulty(d: Difficulty) {
    chooseDifficulty(d)
    setShowDiffPicker(false)
  }

  return (
    <main className={`${styles.main} animate-fade-in`}>
      {/* Mute toggle */}
      <button
        className={styles.muteBtn}
        onClick={() => setMuted(m => !m)}
        title={muted ? 'Unmute' : 'Mute'}
        aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
      >
        {muted ? '🔇' : '🔊'}
      </button>

      <header className={styles.header}>
        <h1 className={styles.title}>
          <span className={styles.titleIcon}>❓</span>
          Who&apos;s That Pokémon?
        </h1>
        <p className={styles.subtitle}>Guess the mystery Pokémon — 6 tries!</p>

        {/* Difficulty badge */}
        <div className={styles.diffRow}>
          <button
            className={`${styles.diffBadge} ${styles[difficulty]}`}
            onClick={() => setShowDiffPicker(p => !p)}
            title="Change difficulty"
          >
            {difficulty === 'easy' ? '🌱 Easy' : difficulty === 'medium' ? '⚡ Medium' : '🔥 Hard'}
            <span className={styles.diffCaret}>▾</span>
          </button>
        </div>

        {/* Difficulty picker dropdown */}
        {showDiffPicker && (
          <div className={styles.diffPicker}>
            <p className={styles.diffPickerTitle}>Choose Difficulty</p>
            <button
              className={`${styles.diffOption} ${difficulty === 'easy' ? styles.selectedDiff : ''}`}
              onClick={() => applyDifficulty('easy')}
            >
              <span className={styles.diffIcon}>🌱</span>
              <span>
                <strong>Easy</strong>
                <small>Gen I only · No legendaries</small>
              </span>
            </button>
            <button
              className={`${styles.diffOption} ${difficulty === 'medium' ? styles.selectedDiff : ''}`}
              onClick={() => applyDifficulty('medium')}
            >
              <span className={styles.diffIcon}>⚡</span>
              <span>
                <strong>Medium</strong>
                <small>Gen I–III · No legendaries</small>
              </span>
            </button>
            <button
              className={`${styles.diffOption} ${difficulty === 'hard' ? styles.selectedDiff : ''}`}
              onClick={() => applyDifficulty('hard')}
            >
              <span className={styles.diffIcon}>🔥</span>
              <span>
                <strong>Hard</strong>
                <small>All 1025 Pokémon · Legendaries included</small>
              </span>
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'daily' ? styles.active : ''}`}
            onClick={() => setTab('daily')}
          >
            📅 Daily
          </button>
          <button
            className={`${styles.tab} ${tab === 'classic' ? styles.active : ''}`}
            onClick={() => setTab('classic')}
          >
            🎲 Classic
          </button>
          <button
            className={`${styles.tab} ${tab === 'hof' ? styles.active : ''}`}
            onClick={() => setTab('hof')}
          >
            🏆 Hall of Fame
          </button>
        </div>
      </header>

      {tab !== 'hof' && (
        <div className={styles.legend}>
          <span className={styles.legendItem + ' ' + styles.green}>🟩 Exact</span>
          <span className={styles.legendItem + ' ' + styles.yellow}>🟨 Close</span>
          <span className={styles.legendItem + ' ' + styles.red}>🟥 Wrong</span>
        </div>
      )}

      {tab === 'hof' ? (
        <HallOfFame />
      ) : (
        <Game key={`${tab}-${difficulty}`} mode={tab} difficulty={difficulty} muted={muted} />
      )}

      <footer className={styles.footer}>
        <p>Data from <a href="https://pokeapi.co" target="_blank" rel="noopener noreferrer">PokéAPI</a> · New Pokémon daily at midnight UTC</p>
      </footer>
    </main>
  )
}
