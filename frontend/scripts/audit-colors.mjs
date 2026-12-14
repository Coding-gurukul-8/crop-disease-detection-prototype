// bg-white/NN overlays are allowed: they only appear on the always-dark hero gradient.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ALLOW = ['UiShowcase.tsx']
const RAW = /\bbg-white\b(?!\/)|\btext-black\b|\bbg-neutral-|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/
const hits = []
for (const root of ['src/components', 'src/pages']) {
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(file) || ALLOW.some((a) => file.endsWith(a))) continue
    readFileSync(join(root, file), 'utf8').split('\n').forEach((line, i) => {
      if (RAW.test(line)) hits.push(`${join(root, file)}:${i + 1}: ${line.trim()}`)
    })
  }
}
console.log(hits.length ? hits.join('\n') : 'Color audit passed.')
process.exit(hits.length ? 1 : 0)
