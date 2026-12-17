// Verifies hi/bn contain exactly the same keys as en, and that {{placeholders}} match.
// Exit 1 on any mismatch. Run: npm run check:i18n
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'src/locales'
const BASE = 'en'
const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, String(v)]])
const placeholders = (s) => [...s.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]).sort().join(',')

const problems = []
const namespaces = readdirSync(join(ROOT, BASE)).filter((f) => f.endsWith('.json'))
let total = 0
for (const lang of readdirSync(ROOT).filter((d) => d !== BASE)) {
  for (const ns of namespaces) {
    let base, other
    try {
      base = new Map(flatten(JSON.parse(readFileSync(join(ROOT, BASE, ns), 'utf8'))))
      other = new Map(flatten(JSON.parse(readFileSync(join(ROOT, lang, ns), 'utf8'))))
    } catch (e) {
      problems.push(`${lang}/${ns}: ${e.message}`)
      continue
    }
    total += base.size
    for (const [key, value] of base) {
      if (!other.has(key)) problems.push(`${lang}/${ns}: missing "${key}"`)
      else if (placeholders(value) !== placeholders(other.get(key))) problems.push(`${lang}/${ns}: placeholder mismatch in "${key}"`)
      else if (other.get(key).trim() === '') problems.push(`${lang}/${ns}: empty "${key}"`)
    }
    for (const key of other.keys()) if (!base.has(key)) problems.push(`${lang}/${ns}: extra key "${key}"`)
  }
}
console.log(problems.length ? problems.join('\n') + `\n\n${problems.length} problem(s).` : `i18n parity OK (${total} keys per language, ${namespaces.length} namespaces).`)
process.exit(problems.length ? 1 : 0)
