import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-card border border-neutral-200 bg-white p-5 shadow-card ${className}`}>
      {children}
    </div>
  )
}
