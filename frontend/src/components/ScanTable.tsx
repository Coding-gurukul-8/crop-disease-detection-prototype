import { useNavigate } from 'react-router-dom'
import { Bookmark, StickyNote } from 'lucide-react'
import ConfidenceBar from '@/components/ConfidenceBar'
import LowConfidenceBadge from '@/components/LowConfidenceBadge'
import ScanThumbnail from '@/components/ScanThumbnail'
import Button from '@/components/ui/Button'
import DataTable, { type Column, type Sort } from '@/components/ui/DataTable'
import type { Prediction } from '@/types'

interface ScanTableProps {
  scans: Prediction[]
  formatWhen: (iso: string) => string
  dateHeader?: string
  sort?: Sort
  onSort?: (key: string) => void
  selectable?: boolean
  onSelectionChange?: (ids: number[]) => void
}

/** The one scan table (Dashboard and History). */
export default function ScanTable({ scans, formatWhen, dateHeader = 'Date', ...table }: ScanTableProps) {
  const navigate = useNavigate()

  const columns: Column<Prediction>[] = [
    {
      key: 'photo',
      header: 'Photo',
      cell: (s) => <ScanThumbnail imageUrl={s.image_url} alt={`${s.crop} leaf`} />,
    },
    { key: 'crop', header: 'Crop', cell: (s) => s.crop },
    {
      key: 'disease',
      header: 'Disease',
      cell: (s) => (
        <>
          <Button to={`/history/${s.id}`} variant="ghost" size="sm" className="-ml-3 !justify-start font-medium text-ink">
            {s.disease}
          </Button>
          {!s.is_confident && <div><LowConfidenceBadge /></div>}
        </>
      ),
    },
    {
      key: 'confidence',
      header: 'Confidence',
      sortable: true,
      cell: (s) => <ConfidenceBar confidence={s.confidence} />,
    },
    {
      key: 'created_at',
      header: dateHeader,
      sortable: true,
      cell: (s) => <span className="whitespace-nowrap">{formatWhen(s.created_at)}</span>,
    },
    {
      key: 'bookmark',
      header: 'Saved',
      cell: (s) =>
        s.is_bookmarked ? (
          <Bookmark size={17} className="fill-primary-500 text-primary-600" aria-label="Bookmarked" />
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
    {
      key: 'note',
      header: 'Note',
      cell: (s) =>
        s.note?.trim() ? (
          <span title={s.note} aria-label={`Note: ${s.note}`}>
            <StickyNote size={17} className="text-primary-600" />
          </span>
        ) : (
          <span className="text-ink-muted">—</span>
        ),
    },
  ]

  return (
    <DataTable
      rows={scans}
      columns={columns}
      rowKey={(s) => s.id}
      onRowClick={(s) => navigate(`/history/${s.id}`)}
      {...table}
    />
  )
}