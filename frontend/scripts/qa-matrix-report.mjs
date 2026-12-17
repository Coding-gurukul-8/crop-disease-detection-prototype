// Turns e2e/.results/qa-matrix.jsonl into a Markdown matrix (QA_MATRIX.generated.md).
// Copy the result into QA_MATRIX.md and add human notes next to every ✘.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const SRC = 'e2e/.results/qa-matrix.jsonl'
if (!existsSync(SRC)) { console.error(`${SRC} not found. Run "npm run qa:matrix" first.`); process.exit(1) }
const rows = readFileSync(SRC, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const pages = [...new Set(rows.map((r) => r.page))]
const combos = [...new Set(rows.map((r) => `${r.theme}/${r.width}/${r.lang}`))].sort()
const cell = (p, c) => { const r = rows.find((x) => x.page === p && `${x.theme}/${x.width}/${x.lang}` === c); return r ? (r.ok ? '✔' : '✘') : '–' }

let md = `# Generated visual-QA matrix\n\n${rows.length} cells, ${rows.filter((r) => !r.ok).length} failing. ✔ = automated checks passed, ✘ = see the list below, – = not run.\n\n`
md += `| Page | ${combos.join(' | ')} |\n|---|${combos.map(() => ':-:').join('|')}|\n`
for (const p of pages) md += `| ${p} | ${combos.map((c) => cell(p, c)).join(' | ')} |\n`
const bad = rows.filter((r) => !r.ok)
md += `\n## Failures\n\n${bad.length ? bad.map((r) => `- **${r.page}** ${r.theme}/${r.width}/${r.lang}: ${r.failures.join('; ')}`).join('\n') : 'None.'}\n`
writeFileSync('QA_MATRIX.generated.md', md)
console.log(`Wrote QA_MATRIX.generated.md (${rows.length} cells, ${bad.length} failing).`)
