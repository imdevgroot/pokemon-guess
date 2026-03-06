import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: "Who's That Pokémon? — Daily Guessing Game",
  description: 'Guess the mystery Pokémon every day! Like Wordle, but for Pokémon fans.',
  openGraph: {
    title: "Who's That Pokémon?",
    description: 'Daily Pokémon guessing game — 6 chances to guess!',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
