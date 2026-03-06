'use client'
import { PokemonData, GuessComparison, GEN_NAMES, CompareResult } from '@/lib/pokemon'
import styles from './GuessRow.module.css'
import Image from 'next/image'

interface Props {
  guess: PokemonData
  comparison: GuessComparison
}

function Cell({ result, value, dir }: { result: CompareResult; value: string; dir?: 'up' | 'down' | null }) {
  return (
    <div className={`${styles.cell} ${styles[result]}`}>
      <span className={styles.cellValue}>{value}</span>
      {dir && <span className={styles.arrow}>{dir === 'up' ? '↑' : '↓'}</span>}
    </div>
  )
}

function formatName(name: string) {
  return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-')
}

export function GuessRow({ guess, comparison }: Props) {
  return (
    <div className={styles.row}>
      <div className={styles.pokemon}>
        {guess.sprite && (
          <Image
            src={guess.sprite}
            alt={guess.name}
            width={40}
            height={40}
            className={styles.sprite}
          />
        )}
        <span className={styles.name}>{formatName(guess.name)}</span>
      </div>
      <div className={styles.cells}>
        <Cell result={comparison.generation} value={GEN_NAMES[guess.generation]} />
        <Cell result={comparison.type1} value={guess.types[0] ?? '—'} />
        <Cell result={comparison.type2} value={guess.types[1] ?? '—'} />
        <Cell result={comparison.height} value={`${(guess.height / 10).toFixed(1)}m`} dir={comparison.heightDir} />
        <Cell result={comparison.weight} value={`${(guess.weight / 10).toFixed(1)}kg`} dir={comparison.weightDir} />
      </div>
    </div>
  )
}
