import type { Disease } from '@/types'

/** Diseases grouped by crop, in the order the API returns them. */
export function groupByCrop(diseases: Disease[]): [string, Disease[]][] {
  const groups = new Map<string, Disease[]>()
  for (const disease of diseases) groups.set(disease.crop, [...(groups.get(disease.crop) ?? []), disease])
  return [...groups.entries()]
}

// Decorative only (always aria-hidden where used). Unknown crops fall back to a leaf.
const CROP_EMOJI: Record<string, string> = { Tomato: '🍅', Orange: '🍊', Soybean: '🫘', Peach: '🍑', Squash: '🥒', Potato: '🥔', Pepper: '🫑', Corn: '🌽', Grape: '🍇', Apple: '🍎' }
export const cropEmoji = (crop: string): string => CROP_EMOJI[crop] ?? '🌿'
