'use client'
import { useState, useEffect } from 'react'
import { Game } from '@/components/Game'
import { HallOfFame } from '@/components/HallOfFame'
import { getDifficulty, saveDifficulty } from '@/lib/storage'
import type { Difficulty } from '@/lib/pokemon'
import styles from './page.module.css'

type Tab = 'daily' | 'classic' | 'hof'

// SVG Icons
function CalendarIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
}
function DiceIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="3"/><circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>
}
function TrophyIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="8 13 12 17 16 13"/><path d="M4 4h16v2a8 8 0 0 1-16 0V4z"/><line x1="9" y1="21" x2="15" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
}
function HelpIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
}
function LeafIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22c1.25-1.25 2.5-2.5 3.5-3.5 3.5-3.5 7-5 11-5 0-4-1.5-7.5-5-11C8 6 6 9.5 6 13.5c-1.5 0-3 .5-4 1.5L2 22z"/></svg>
}
function BoltIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
}
function FlameIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c0 0-5 4.5-5 9.5a5 5 0 0010 0C17 6.5 12 2 12 2zm0 15a3 3 0 01-3-3c0-2.5 3-6 3-6s3 3.5 3 6a3 3 0 01-3 3z"/></svg>
}
function VolumeIcon({ muted }: { muted: boolean }) {
  return muted
    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
    : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
}

function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 16, padding: '2rem', maxWidth: 480, width: '100%', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fbbf24' }}>How to Play</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>×</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {[
            { icon: '❓', title: 'Guess the Pokémon', desc: 'A mystery Pokémon is hidden! Type its name into the input box and submit.' },
            { icon: '📊', title: 'Compare attributes', desc: 'Each guess shows how your Pokémon compares to the answer across Gen, Type, HP, Height, Weight, and Habitat.' },
            { icon: '🟩', title: 'Green = Exact match', desc: 'That attribute is exactly correct.' },
            { icon: '🟨', title: 'Yellow = Close', desc: 'You\'re in the right range or generation window.' },
            { icon: '🟥', title: 'Red = Wrong', desc: 'That attribute doesn\'t match at all.' },
            { icon: '💡', title: 'Hints unlock', desc: 'After each wrong guess, a new hint unlocks — type, habitat, and more.' },
          ].map(item => (
            <div key={item.title} style={{ display: 'flex', gap: '0.875rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f9fafb', marginBottom: 3 }}>{item.title}</div>
                <div style={{ fontSize: '0.82rem', color: '#9ca3af', lineHeight: 1.6 }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <button onClick={onClose} style={{ marginTop: '1.75rem', width: '100%', background: '#fbbf24', color: '#111827', border: 'none', borderRadius: 10, padding: '0.75rem', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>
          Got it — Let's Play!
        </button>
      </div>
    </div>
  )
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('daily')
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [muted, setMuted] = useState(false)
  const [difficultyChosen, setDifficultyChosen] = useState(false)
  const [showHTP, setShowHTP] = useState(false)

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
      {showHTP && <HowToPlayModal onClose={() => setShowHTP(false)} />}

      {/* Mute toggle */}
      <button
        className={styles.muteBtn}
        onClick={() => setMuted(m => !m)}
        title={muted ? 'Unmute' : 'Mute'}
        aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <VolumeIcon muted={muted} />
      </button>

      {/* How to Play button */}
      <button
        onClick={() => setShowHTP(true)}
        title="How to Play"
        aria-label="How to Play"
        style={{
          position: 'fixed', top: '1rem', right: '3.5rem',
          background: 'rgba(31,41,55,0.9)', border: '1px solid #374151',
          borderRadius: 8, width: 36, height: 36,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#9ca3af', cursor: 'pointer', zIndex: 10,
          transition: 'color 0.2s, border-color 0.2s',
        }}
        onMouseOver={e => { (e.currentTarget as HTMLElement).style.color = '#fbbf24'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(251,191,36,0.4)'; }}
        onMouseOut={e => { (e.currentTarget as HTMLElement).style.color = '#9ca3af'; (e.currentTarget as HTMLElement).style.borderColor = '#374151'; }}
      >
        <HelpIcon />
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
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            {difficulty === 'easy' ? <><LeafIcon /> Easy</> : difficulty === 'medium' ? <><BoltIcon /> Medium</> : <><FlameIcon /> Hard</>}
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
              <span className={styles.diffIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22c1.25-1.25 2.5-2.5 3.5-3.5 3.5-3.5 7-5 11-5 0-4-1.5-7.5-5-11C8 6 6 9.5 6 13.5c-1.5 0-3 .5-4 1.5L2 22z"/></svg></span>
              <span>
                <strong>Easy</strong>
                <small>Gen I only · No legendaries</small>
              </span>
            </button>
            <button
              className={`${styles.diffOption} ${difficulty === 'medium' ? styles.selectedDiff : ''}`}
              onClick={() => applyDifficulty('medium')}
            >
              <span className={styles.diffIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></span>
              <span>
                <strong>Medium</strong>
                <small>Gen I–III · No legendaries</small>
              </span>
            </button>
            <button
              className={`${styles.diffOption} ${difficulty === 'hard' ? styles.selectedDiff : ''}`}
              onClick={() => applyDifficulty('hard')}
            >
              <span className={styles.diffIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="#ef4444"><path d="M12 2c0 0-5 4.5-5 9.5a5 5 0 0010 0C17 6.5 12 2 12 2zm0 15a3 3 0 01-3-3c0-2.5 3-6 3-6s3 3.5 3 6a3 3 0 01-3 3z"/></svg></span>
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
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <CalendarIcon /> Daily
          </button>
          <button
            className={`${styles.tab} ${tab === 'classic' ? styles.active : ''}`}
            onClick={() => setTab('classic')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <DiceIcon /> Classic
          </button>
          <button
            className={`${styles.tab} ${tab === 'hof' ? styles.active : ''}`}
            onClick={() => setTab('hof')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <TrophyIcon /> Hall of Fame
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
