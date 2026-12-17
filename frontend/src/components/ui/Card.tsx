import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-card border border-line bg-surface p-5 shadow-card transition duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5 ${className}`}>
      {children}
    </div>
  )
}
