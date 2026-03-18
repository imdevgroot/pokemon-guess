'use client'
import { useState, useRef, useEffect } from 'react'
import styles from './GuessInput.module.css'

interface Props {
  pokemonList: string[]
  onGuess: (name: string) => void
  disabled: boolean
}

export function GuessInput({ pokemonList, onGuess, disabled }: Props) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [highlighted, setHighlighted] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([])
      return
    }
    const q = query.toLowerCase()
    const filtered = pokemonList.filter(n => n.startsWith(q)).slice(0, 8)
    setSuggestions(filtered)
    setHighlighted(-1)
  }, [query, pokemonList])

  function formatName(name: string) {
    return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-')
  }

  function submit(name: string) {
    const clean = name.toLowerCase().trim()
    if (!pokemonList.includes(clean)) return
    onGuess(clean)
    setQuery('')
    setSuggestions([])
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted(h => Math.min(h + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted(h => Math.max(h - 1, -1))
    } else if (e.key === 'Enter') {
      if (highlighted >= 0 && suggestions[highlighted]) {
        submit(suggestions[highlighted])
      } else if (query.trim()) {
        submit(query.trim())
      }
    } else if (e.key === 'Escape') {
      setSuggestions([])
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          className={styles.input}
          type="text"
          placeholder="Type a Pokémon name... (↑↓ to navigate, Enter to guess)"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
        />
        <button
          className={styles.btn}
          onClick={() => submit(highlighted >= 0 ? suggestions[highlighted] : query.trim())}
          disabled={disabled || !query.trim()}
        >
          Guess!
        </button>
      </div>
      {suggestions.length > 0 && (
        <ul className={styles.dropdown}>
          {suggestions.map((s, i) => (
            <li
              key={s}
              className={`${styles.item} ${i === highlighted ? styles.active : ''}`}
              onMouseDown={() => submit(s)}
              onMouseEnter={() => setHighlighted(i)}
            >
              {formatName(s)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
