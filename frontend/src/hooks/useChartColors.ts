
import { useEffect, useState } from 'react'

export interface ChartColors {
  surface: string
  ink: string
  muted: string
  subtle: string
  line: string
  primary: string
  green: string
  amber: string
  red: string
  blue: string
  palette: string[]
}

function readCssVariable(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()

  return value ? `rgb(${value})` : fallback
}

function readChartColors(): ChartColors {
  return {
    surface: readCssVariable('--surface', 'rgb(255 255 255)'),
    ink: readCssVariable('--ink', 'rgb(35 43 39)'),
    muted: readCssVariable('--ink-muted', 'rgb(75 86 80)'),
    subtle: readCssVariable('--ink-subtle', 'rgb(154 165 160)'),
    line: readCssVariable('--line', 'rgb(227 232 229)'),
    primary: readCssVariable('--primary-600', 'rgb(64 145 108)'),
    green: readCssVariable('--primary-500', 'rgb(82 183 136)'),
    amber: 'rgb(245 158 11)',
    red: 'rgb(239 68 68)',
    blue: 'rgb(59 130 246)',
    palette: [
      'rgb(22 163 74)',
      'rgb(59 130 246)',
      'rgb(245 158 11)',
      'rgb(168 85 247)',
      'rgb(239 68 68)',
      'rgb(20 184 166)',
      'rgb(249 115 22)',
      'rgb(99 102 241)',
    ],
  }
}

export function useChartColors(): ChartColors {
  const [colors, setColors] = useState<ChartColors>(readChartColors)

  useEffect(() => {
    const root = document.documentElement

    const observer = new MutationObserver(() => {
      setColors(readChartColors())
    })

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['class'],
    })

    return () => observer.disconnect()
  }, [])

  return colors
}

