import Button from '@/components/ui/Button'
import Select from '@/components/ui/Select'

interface PaginationProps {
  page: number
  totalPages: number
  pageSize: number
  summary: string
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

export default function Pagination({ page, totalPages, pageSize, summary, onPage, onPageSize }: PaginationProps) {
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter((p) => p >= 1 && p <= totalPages)
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-end justify-between gap-3">
      <p className="text-sm text-ink-muted">{summary}</p>
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        {pages.map((p, i) => (
          <span key={p} className="flex items-center gap-1">
            {p - (pages[i - 1] ?? 0) > 1 && <span className="text-ink-muted">…</span>}
            <Button variant={p === page ? 'primary' : 'ghost'} size="sm" ariaLabel={`Page ${p}`} ariaPressed={p === page} onClick={() => onPage(p)}>{p}</Button>
          </span>
        ))}
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
      <div className="w-32">
        <Select label="Per page" value={String(pageSize)} options={['10', '20', '50'].map((n) => ({ value: n, label: n }))} onChange={(n) => onPageSize(Number(n))} />
      </div>
    </nav>
  )
}
