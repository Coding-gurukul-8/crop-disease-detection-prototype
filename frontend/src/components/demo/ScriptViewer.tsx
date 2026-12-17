// Shows DEMO_SCRIPT.md in a dialog. The file is bundled as raw text into this lazy demo chunk only,
// so it never ships in a build with mock mode off. A tiny renderer handles the Markdown the script uses.
import { Fragment, type ReactNode } from 'react'
import Modal from '@/components/ui/Modal'
import script from '../../../DEMO_SCRIPT.md?raw'

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`
    if (part.startsWith('`')) return <code key={key} className="rounded bg-surface-muted px-1 py-0.5 text-code">{part.slice(1, -1)}</code>
    if (part.startsWith('**')) return <strong key={key}>{part.slice(2, -2)}</strong>
    return <Fragment key={key}>{part}</Fragment>
  })
}

const splitRow = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function renderMarkdown(source: string): ReactNode[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const out: ReactNode[] = []
  let i = 0
  let k = 0
  while (i < lines.length) {
    const line = lines[i]!
    const key = `b${k++}`
    if (line.trim() === '') { i++; continue }

    if (line.startsWith('```')) {
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i]!.startsWith('```')) body.push(lines[i++]!)
      i++
      out.push(<pre key={key} className="overflow-x-auto rounded bg-surface-muted p-3 text-xs">{body.join('\n')}</pre>)
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1]!.length
      const cls = level === 1 ? 'mt-2 text-xl font-bold' : level === 2 ? 'mt-5 text-lg font-semibold' : 'mt-4 font-semibold'
      out.push(<p key={key} role="heading" aria-level={level} className={`${cls} text-ink`}>{inline(heading[2]!, key)}</p>)
      i++
      continue
    }
    if (line.trim() === '---') { out.push(<hr key={key} className="my-4 border-line" />); i++; continue }

    if (line.trim().startsWith('|')) {
      const rows: string[][] = []
      while (i < lines.length && lines[i]!.trim().startsWith('|')) rows.push(splitRow(lines[i++]!))
      const [head, , ...body] = rows
      out.push(
        <div key={key} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead><tr>{head?.map((c, j) => <th key={j} scope="col" className="border-b border-line px-2 py-1.5 font-semibold">{inline(c, `${key}h${j}`)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className="border-b border-line/60 px-2 py-1.5 align-top">{inline(c, `${key}r${ri}c${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      )
      continue
    }
    const listMatch = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(line)
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2]!)
      const items: string[] = []
      while (i < lines.length) {
        const m = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lines[i]!)
        if (!m) break
        items.push(m[3]!.replace(/^\[ \]\s*/, '☐ ').replace(/^\[x\]\s*/i, '☑ '))
        i++
      }
      const Tag = ordered ? 'ol' : 'ul'
      out.push(<Tag key={key} className={`ml-5 space-y-1 text-sm ${ordered ? 'list-decimal' : 'list-disc'}`}>{items.map((t, j) => <li key={j}>{inline(t, `${key}l${j}`)}</li>)}</Tag>)
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i]!.trim() !== '' && !/^(#{1,4}\s|\||```|---$|\s*([-*]|\d+\.)\s)/.test(lines[i]!)) para.push(lines[i++]!)
    out.push(<p key={key} className="text-sm text-ink-muted">{inline(para.join(' '), key)}</p>)
  }
  return out
}

export default function ScriptViewer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="DEMO_SCRIPT.md" size="lg">
      <div className="space-y-3 text-ink">{renderMarkdown(script)}</div>
    </Modal>
  )
}
