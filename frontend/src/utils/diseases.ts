import type { Disease } from '@/types'

/** Diseases grouped by crop, in the order the API returns them. */
export function groupByCrop(diseases: Disease[]): [string, Disease[]][] {
  const groups = new Map<string, Disease[]>()
  for (const disease of diseases) groups.set(disease.crop, [...(groups.get(disease.crop) ?? []), disease])
  return [...groups.entries()]
}
