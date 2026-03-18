'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import Image from 'next/image'
import {
  fetchPokemon,
  fetchPokemonList,
  getDailyPokemonId,
  getRandomPokemonId,
  PokemonData,
  comparePokemon,
  GuessComparison,
  GEN_NAMES,
  Difficulty,
} from '@/lib/pokemon'
import {
  getDailyState,
  saveDailyState,
  recordResult,
  addHallOfFameEntry,
  getStats,
} from '@/lib/storage'
import { GuessInput } from './GuessInput'
import { GuessRow } from './GuessRow'
import { StatsModal } from './StatsModal'
import { Confetti } from './Confetti'
import styles from './Game.module.css'

interface Props {
  mode: 'daily' | 'classic'
  difficulty: Difficulty
  muted: boolean
}

const HINTS = [
  (p: PokemonData) => `🌍 Generation: ${GEN_NAMES[p.generation]}`,
  (p: PokemonData) => `⚡ Primary Type: ${p.types[0]}`,
  (p: PokemonData) => p.types[1] ? `⚡ Secondary Type: ${p.types[1]}` : '⚡ No secondary type',
  (p: PokemonData) => `🏠 Habitat: ${p.habitat ?? 'Unknown'}`,
  (p: PokemonData) => `🔤 First letter: ${p.name[0].toUpperCase()}`,
]

const RESULT_EMOJI: Record<string, string> = {
  exact: '🟩',
  close: '🟨',
  wrong: '🟥',
}

function formatName(name: string) {
  return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-')
}

function getTimeUntilMidnight(): string {
  const now = new Date()
  const midnight = new Date()
  midnight.setUTCHours(24, 0, 0, 0)
  const diff = midnight.getTime() - now.getTime()
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
}

export function Game({ mode, difficulty, muted }: Props) {
  const [pokemonList, setPokemonList] = useState<string[]>([])
  const [answer, setAnswer] = useState<PokemonData | null>(null)
  const [guesses, setGuesses] = useState<PokemonData[]>([])
  const [comparisons, setComparisons] = useState<GuessComparison[]>([])
  const [hints, setHints] = useState<string[]>([])
  const [gameOver, setGameOver] = useState(false)
  const [won, setWon] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const [showStats, setShowStats] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dateStr, setDateStr] = useState('')
  const [copied, setCopied] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [shakeIndex, setShakeIndex] = useState<number | null>(null)
  const [showBlurHint, setShowBlurHint] = useState(false)
  const [countdown, setCountdown] = useState('')
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const playCry = useCallback((id: number) => {
    if (muted) return
    try {
      if (audioRef.current) {
        audioRef.current.pause()
      }
      const audio = new Audio(`https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`)
      audioRef.current = audio
      audio.volume = 0.6
      audio.play().catch(() => {/* browser may block autoplay */})
    } catch { /* ignore */ }
  }, [muted])

  const loadAnswer = useCallback(async (id: number) => {
    try {
      const poke = await fetchPokemon(id)
      setAnswer(poke)
    } catch {
      setError('Failed to load Pokémon. Please refresh.')
    }
  }, [])

  useEffect(() => {
    const d = new Date().toISOString().split('T')[0]
    setDateStr(d)

    fetchPokemonList(difficulty).then(setPokemonList).catch(() => {})

    if (mode === 'daily') {
      const id = getDailyPokemonId(d, difficulty)
      loadAnswer(id)

      const saved = getDailyState(d)
      if (saved) {
        if (saved.won || saved.lost) {
          Promise.all(saved.guesses.map(name => fetchPokemon(name))).then(async pokes => {
            const ans = await fetchPokemon(id)
            const comps = pokes.map(g => comparePokemon(g, ans))
            setGuesses(pokes)
            setComparisons(comps)
            const revealedHints: string[] = []
            for (let i = 0; i < pokes.length; i++) {
              const isWin = pokes[i].name === ans.name
              if (!isWin && i < 5) revealedHints.push(HINTS[i](ans))
            }
            setHints(revealedHints)
            setWon(saved.won)
            setGameOver(true)
            if (saved.won) setRevealed(true)
            setLoading(false)
          })
          return
        }
        Promise.all(saved.guesses.map(name => fetchPokemon(name))).then(async pokes => {
          const ans = await fetchPokemon(id)
          const comps = pokes.map(g => comparePokemon(g, ans))
          setGuesses(pokes)
          setComparisons(comps)
          const revealedHints: string[] = []
          for (let i = 0; i < pokes.length; i++) {
            const isWin = pokes[i].name === ans.name
            if (!isWin && i < 5) revealedHints.push(HINTS[i](ans))
          }
          setHints(revealedHints)
          setLoading(false)
        })
        return
      }
    } else {
      loadAnswer(getRandomPokemonId(difficulty))
    }
    setLoading(false)
  }, [mode, difficulty, loadAnswer])

  useEffect(() => {
    if (answer) setLoading(false)
  }, [answer])

  // Start countdown when game over
  useEffect(() => {
    if (gameOver && mode === 'daily') {
      setCountdown(getTimeUntilMidnight())
      countdownRef.current = setInterval(() => {
        setCountdown(getTimeUntilMidnight())
      }, 1000)
      return () => {
        if (countdownRef.current) clearInterval(countdownRef.current)
      }
    }
  }, [gameOver, mode])

  // Show blur hint after 4 wrong guesses
  useEffect(() => {
    if (guesses.length >= 4 && !won) {
      setShowBlurHint(true)
    }
  }, [guesses.length, won])

  async function handleGuess(name: string) {
    if (!answer || gameOver) return
    if (guesses.some(g => g.name === name)) return

    const guess = await fetchPokemon(name)
    const comp = comparePokemon(guess, answer)

    const newGuesses = [...guesses, guess]
    const newComps = [...comparisons, comp]

    setGuesses(newGuesses)
    setComparisons(newComps)

    const isWin = guess.name === answer.name
    const isLoss = !isWin && newGuesses.length >= 6

    if (!isWin) {
      // Shake the latest row
      setShakeIndex(newGuesses.length - 1)
      setTimeout(() => setShakeIndex(null), 600)
    }

    if (isWin) {
      setWon(true)
      setGameOver(true)
      setRevealed(true)
      playCry(answer.id)
      if (mode === 'daily') {
        recordResult(true, newGuesses.length, dateStr)
        saveDailyState({ date: dateStr, guesses: newGuesses.map(g => g.name), won: true, lost: false })
      }
      addHallOfFameEntry({
        date: new Date().toISOString().split('T')[0],
        pokemonName: answer.name,
        guessesUsed: newGuesses.length,
        difficulty,
        won: true,
      })
    } else if (isLoss) {
      setGameOver(true)
      setRevealed(true)
      playCry(answer.id)
      if (mode === 'daily') {
        recordResult(false, newGuesses.length, dateStr)
        saveDailyState({ date: dateStr, guesses: newGuesses.map(g => g.name), won: false, lost: true })
      }
    } else {
      const hintIndex = newGuesses.length - 1
      if (hintIndex < 5) {
        setHints(prev => [...prev, HINTS[hintIndex](answer)])
      }
      if (mode === 'daily') {
        saveDailyState({ date: dateStr, guesses: newGuesses.map(g => g.name), won: false, lost: false })
      }
    }
  }

  function handleGiveUp() {
    if (!answer || gameOver) return
    setGameOver(true)
    setRevealed(true)
    setGaveUp(true)
    playCry(answer.id)
    // Loss - doesn't break streak but counts as loss
    if (mode === 'daily') {
      recordResult(false, guesses.length, dateStr)
      saveDailyState({ date: dateStr, guesses: guesses.map(g => g.name), won: false, lost: true })
    }
  }

  function buildShareText() {
    if (!answer) return ''
    const today = new Date().toISOString().split('T')[0]
    const header = mode === 'daily'
      ? `Who's That Pokémon? ${today} (${guesses.length}/6) [${difficulty}]`
      : `Who's That Pokémon? Classic Mode (${guesses.length}/6) [${difficulty}]`

    const rows = comparisons.map(c => {
      return [
        RESULT_EMOJI[c.generation],
        RESULT_EMOJI[c.type1],
        RESULT_EMOJI[c.type2],
        RESULT_EMOJI[c.height],
        RESULT_EMOJI[c.weight],
      ].join('')
    }).join('\n')

    return `${header}\n${rows}\npokemon-guess-nupeeks.vercel.app`
  }

  function handleShare() {
    const text = buildShareText()
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleNewClassic() {
    setGuesses([])
    setComparisons([])
    setHints([])
    setGameOver(false)
    setWon(false)
    setGaveUp(false)
    setRevealed(false)
    setShowBlurHint(false)
    setAnswer(null)
    setLoading(true)
    loadAnswer(getRandomPokemonId(difficulty))
  }

  return (
    <div className={styles.game}>
      {won && <Confetti />}
      {showStats && <StatsModal onClose={() => setShowStats(false)} />}

      {/* Silhouette / reveal */}
      <div className={styles.silhouetteWrap}>
        {loading || !answer ? (
          <div className={styles.placeholder} />
        ) : showBlurHint && !revealed ? (
          // Blurred hint image after 4 wrong guesses
          <div className={styles.blurHintWrap}>
            <Image
              src={answer.artwork || answer.sprite}
              alt="Hint"
              width={200}
              height={200}
              className={styles.blurHint}
              priority
            />
            <p className={styles.blurHintLabel}>Hint unlocked...</p>
          </div>
        ) : (
          <Image
            src={answer.artwork || answer.sprite}
            alt={revealed ? answer.name : 'Mystery Pokémon'}
            width={200}
            height={200}
            className={`${styles.silhouette} ${revealed ? styles.revealed : ''}`}
            priority
          />
        )}
        {!loading && answer && !revealed && !showBlurHint && (
          <p className={styles.question}>Who&apos;s that Pokémon?</p>
        )}
        {revealed && answer && (
          <div style={{ textAlign: "center", animation: "fadeIn 0.5s ease" }}>
            <p className={styles.revealName}>{formatName(answer.name)}!</p>
            <p style={{ fontSize: "0.75rem", color: "var(--text2)", marginTop: 4 }}>
              #{String(answer.id).padStart(4, "0")} · Gen {answer.generation} · {answer.types.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(" / ")}
              {answer.isLegendary ? " ⭐" : ""}
            </p>
          </div>
        )}
      </div>

      {/* Hints */}
      {hints.length > 0 && (
        <div className={styles.hints}>
          {hints.map((h, i) => (
            <div key={i} className={styles.hint}>{h}</div>
          ))}
        </div>
      )}

      {/* Guess table */}
      {guesses.length > 0 && (
        <div className={styles.tableWrap}>
          <div className={styles.tableHeader}>
            <div className={styles.thPokemon}>Pokémon</div>
            <div className={styles.thCells}>
              <span>Gen</span>
              <span>Type 1</span>
              <span>Type 2</span>
              <span>Height</span>
              <span>Weight</span>
            </div>
          </div>
          <div className={styles.guessHistory}>
            {guesses.map((g, i) => (
              <div key={i} className={i === shakeIndex ? styles.shakeRow : ''}>
                <GuessRow guess={g} comparison={comparisons[i]} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input + give up */}
      {!gameOver && (
        <div className={styles.inputWrap}>
          <GuessInput pokemonList={pokemonList} onGuess={handleGuess} disabled={gameOver || loading || !answer} />
          <p className={styles.guessCount}>{6 - guesses.length} guess{6 - guesses.length !== 1 ? 'es' : ''} remaining</p>
          {guesses.length >= 3 && (
            <button className={styles.giveUpBtn} onClick={handleGiveUp}>
              🏳️ I Give Up
            </button>
          )}
        </div>
      )}

      {/* Game over */}
      {gameOver && answer && (
        <div className={styles.gameOver}>
          {won ? (
            <>
              <p className={styles.winMsg}>🎉 You got it in {guesses.length}!</p>
              {(() => { const s = getStats(); return s.currentStreak > 1 ? <p style={{ fontSize: "0.85rem", color: "var(--accent)", fontWeight: 700 }}>🔥 {s.currentStreak} day streak!</p> : null; })()}
            </>
          ) : gaveUp ? (
            <p className={styles.loseMsg}>🏳️ You gave up — it was {formatName(answer.name)}!</p>
          ) : (
            <p className={styles.loseMsg}>😔 It was {formatName(answer.name)}!</p>
          )}

          {(!won) && (
            <div className={styles.infoCard}>
              <Image src={answer.artwork || answer.sprite} alt={answer.name} width={80} height={80} />
              <div>
                <p className={styles.infoName}>{formatName(answer.name)}</p>
                <p className={styles.infoDetail}>Gen {answer.generation} · {answer.types.join(' / ')}</p>
                <p className={styles.infoDetail}>{(answer.height / 10).toFixed(1)}m · {(answer.weight / 10).toFixed(1)}kg</p>
                {answer.isLegendary && <p className={styles.legendary}>⭐ Legendary</p>}
              </div>
            </div>
          )}

          {/* Countdown timer for daily */}
          {mode === 'daily' && countdown && (
            <div className={styles.countdown}>
              <span className={styles.countdownLabel}>⏰ Next Pokémon in:</span>
              <span className={styles.countdownTime}>{countdown}</span>
            </div>
          )}

          <div className={styles.btnRow}>
            <button className={styles.shareBtn} onClick={handleShare}>
              {copied ? '✓ Copied!' : '📋 Share Result'}
            </button>
            <button className={styles.statsBtn} onClick={() => setShowStats(true)}>
              📊 Stats
            </button>
            {mode === 'classic' && (
              <button className={styles.newGameBtn} onClick={handleNewClassic}>
                🎲 New Pokémon
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
    </div>
  )
}
