import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfidenceBar from '@/components/ConfidenceBar'
import LowConfidenceBadge from '@/components/LowConfidenceBadge'
import ScanThumbnail from '@/components/ScanThumbnail'
import Button from '@/components/ui/Button'
import type { Prediction } from '@/types'

export type AriaSort = 'ascending' | 'descending' | 'none'

export interface ScanColumn {
  header: ReactNode
  sort?: AriaSort
}

interface ScanTableProps {
  scans: Prediction[]
  confidence: ScanColumn
  date: ScanColumn
  formatWhen: (iso: string) => string
}

/** The one scan table (Dashboard and History). It scrolls inside itself; the page never does. */
export default function ScanTable({ scans, confidence, date, formatWhen }: ScanTableProps) {
  const navigate = useNavigate()

  // The link inside a row handles its own click (and calls preventDefault); don't navigate twice.
  const openRow = (id: number) => (event: MouseEvent) => {
    if (!event.defaultPrevented) navigate(`/history/${id}`)
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="border-b border-neutral-200 text-neutral-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              <span className="sr-only">Photo</span>
            </th>
            <th scope="col" className="px-4 py-3 font-medium">Crop</th>
            <th scope="col" className="px-4 py-3 font-medium">Disease</th>
            <th scope="col" aria-sort={confidence.sort} className="px-4 py-3 font-medium">{confidence.header}</th>
            <th scope="col" aria-sort={date.sort} className="px-4 py-3 font-medium">{date.header}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200">
          {scans.map((scan) => (
            <tr key={scan.id} onClick={openRow(scan.id)} className="cursor-pointer hover:bg-neutral-50">
              <td className="px-4 py-3">
                <ScanThumbnail imageUrl={scan.image_url} alt={`${scan.crop} leaf`} />
              </td>
              <td className="px-4 py-3 text-neutral-900">{scan.crop}</td>
              <td className="px-4 py-3">
                <Button to={`/history/${scan.id}`} variant="ghost" size="sm" className="-ml-3 !justify-start font-medium !text-neutral-900">
                  {scan.disease}
                </Button>
                {!scan.is_confident && (
                  <div className="mt-0.5">
                    <LowConfidenceBadge />
                  </div>
                )}
              </td>
              <td className="px-4 py-3">
                <ConfidenceBar confidence={scan.confidence} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{formatWhen(scan.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
