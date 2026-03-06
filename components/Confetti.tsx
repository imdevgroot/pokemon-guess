'use client'
import { useEffect, useState } from 'react'

const COLORS = ['#FBBF24', '#22c55e', '#3b82f6', '#ef4444', '#a855f7', '#ec4899']

export function Confetti() {
  const [pieces, setPieces] = useState<{ id: number; x: number; color: string; delay: number; duration: number; size: number }[]>([])

  useEffect(() => {
    const newPieces = Array.from({ length: 80 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 3,
      size: 6 + Math.random() * 10,
    }))
    setPieces(newPieces)

    const timer = setTimeout(() => setPieces([]), 6000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <>
      {pieces.map(p => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.x}%`,
            backgroundColor: p.color,
            width: p.size,
            height: p.size,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </>
  )
}
