export type Difficulty = 'easy' | 'medium' | 'hard'

export interface PokemonData {
  id: number
  name: string
  types: string[]
  height: number
  weight: number
  generation: number
  habitat: string | null
  color: string
  isLegendary: boolean
  sprite: string
  artwork: string
  isForm?: boolean
}

const GEN_RANGES: [number, number, number][] = [
  [1, 151, 1],
  [152, 251, 2],
  [252, 386, 3],
  [387, 493, 4],
  [494, 649, 5],
  [650, 721, 6],
  [722, 809, 7],
  [810, 905, 8],
  [906, 1025, 9],
]

export function getGenerationFromId(id: number): number {
  for (const [min, max, gen] of GEN_RANGES) {
    if (id >= min && id <= max) return gen
  }
  return 9
}

export const GEN_NAMES: Record<number, string> = {
  1: 'Gen I',
  2: 'Gen II',
  3: 'Gen III',
  4: 'Gen IV',
  5: 'Gen V',
  6: 'Gen VI',
  7: 'Gen VII',
  8: 'Gen VIII',
  9: 'Gen IX',
}

// Legendary / mythical IDs to exclude in easy/medium
const LEGENDARY_IDS = new Set([
  // Gen 1
  144,145,146,150,151,
  // Gen 2
  243,244,245,249,250,251,
  // Gen 3
  377,378,379,380,381,382,383,384,385,386,
  // Gen 4
  480,481,482,483,484,485,486,487,488,489,490,491,492,493,
  // Gen 5
  494,638,639,640,641,642,643,644,645,646,647,648,649,
  // Gen 6
  716,717,718,719,720,721,
  // Gen 7
  785,786,787,788,789,790,791,792,793,794,795,796,797,798,799,800,801,802,
  // Gen 8
  888,889,890,891,892,893,894,895,896,897,898,
  // Gen 9
  905,1001,1002,1003,1004,1005,1006,1007,1008,1009,1010,1011,1012,1013,1014,1015,1016,1017,1018,1019,1020,1021,1022,1023,1024,1025,
])

function buildPool(maxId: number, excludeLegendary: boolean): number[] {
  return Array.from({ length: maxId }, (_, i) => i + 1)
    .filter(id => !excludeLegendary || !LEGENDARY_IDS.has(id))
}

const EASY_POOL = buildPool(151, true)
const MEDIUM_POOL = buildPool(386, true)
const HARD_POOL = buildPool(1025, false)

export function getDifficultyPool(difficulty: Difficulty): number[] {
  if (difficulty === 'easy') return EASY_POOL
  if (difficulty === 'medium') return MEDIUM_POOL
  return HARD_POOL
}

export async function fetchPokemon(idOrName: string | number): Promise<PokemonData> {
  const pokeRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${idOrName}`)
  if (!pokeRes.ok) throw new Error(`Pokemon not found: ${idOrName}`)
  const poke = await pokeRes.json()

  const speciesUrl: string | undefined = poke.species?.url
  let species: Record<string, unknown> | null = null
  if (speciesUrl) {
    try {
      const speciesRes = await fetch(speciesUrl)
      if (speciesRes.ok) species = await speciesRes.json()
    } catch { /* species unavailable for some forms */ }
  }

  const types = poke.types.map((t: { type: { name: string } }) => t.type.name)
  const genNum = species
    ? parseInt((species.generation as { url: string }).url.split('/').filter(Boolean).pop() || '1')
    : getGenerationFromId(poke.id)

  const speciesAny = species as Record<string, unknown> | null

  return {
    id: poke.id,
    name: poke.name,
    types,
    height: poke.height,
    weight: poke.weight,
    generation: genNum,
    habitat: (speciesAny?.habitat as { name: string } | null)?.name ?? null,
    color: (speciesAny?.color as { name: string } | null)?.name ?? 'unknown',
    isLegendary: Boolean(speciesAny?.is_legendary) || Boolean(speciesAny?.is_mythical),
    sprite: poke.sprites.front_default,
    artwork:
      poke.sprites.other?.['official-artwork']?.front_default ||
      poke.sprites.other?.dream_world?.front_default ||
      poke.sprites.front_default,
    isForm: poke.id > 10000,
  }
}

export async function fetchPokemonList(difficulty: Difficulty = 'medium'): Promise<string[]> {
  if (difficulty === 'hard') {
    const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=2000')
    const data = await res.json()
    return data.results.map((p: { name: string }) => p.name)
  }
  const limit = difficulty === 'easy' ? 151 : 386
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}`)
  const data = await res.json()
  return data.results.map((p: { name: string }) => p.name)
}

export function getDailyPokemonId(dateStr?: string, difficulty: Difficulty = 'medium'): number {
  const d = dateStr || new Date().toISOString().split('T')[0]
  const num = d.replace(/-/g, '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const pool = getDifficultyPool(difficulty)
  return pool[num % pool.length]
}

export function getRandomPokemonId(difficulty: Difficulty = 'medium'): number {
  const pool = getDifficultyPool(difficulty)
  return pool[Math.floor(Math.random() * pool.length)]
}

export type CompareResult = 'exact' | 'close' | 'wrong'

export interface GuessComparison {
  generation: CompareResult
  type1: CompareResult
  type2: CompareResult
  height: CompareResult
  heightDir: 'up' | 'down' | null
  weight: CompareResult
  weightDir: 'up' | 'down' | null
}

export function comparePokemon(guess: PokemonData, answer: PokemonData): GuessComparison {
  const genClose = Math.abs(guess.generation - answer.generation) <= 1

  const type1Match = guess.types[0] === answer.types[0]
  const type1Close = !type1Match && answer.types.includes(guess.types[0])

  const guessType2 = guess.types[1] ?? null
  const answerType2 = answer.types[1] ?? null
  const type2Match = guessType2 === answerType2
  const type2Close = !type2Match && guessType2 !== null && answerType2 !== null &&
    answer.types.includes(guessType2)

  const heightRatio = guess.height / answer.height
  const weightRatio = guess.weight / answer.weight
  const heightClose = heightRatio >= 0.8 && heightRatio <= 1.2
  const weightClose = weightRatio >= 0.8 && weightRatio <= 1.2

  return {
    generation: guess.generation === answer.generation ? 'exact' : genClose ? 'close' : 'wrong',
    type1: type1Match ? 'exact' : type1Close ? 'close' : 'wrong',
    type2: type2Match ? 'exact' : type2Close ? 'close' : 'wrong',
    height: guess.height === answer.height ? 'exact' : heightClose ? 'close' : 'wrong',
    heightDir: guess.height === answer.height ? null : guess.height < answer.height ? 'up' : 'down',
    weight: guess.weight === answer.weight ? 'exact' : weightClose ? 'close' : 'wrong',
    weightDir: guess.weight === answer.weight ? null : guess.weight < answer.weight ? 'up' : 'down',
  }
}
