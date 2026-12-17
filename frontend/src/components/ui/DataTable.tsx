import { motion } from 'framer-motion'
import { useState, type MouseEvent, type ReactNode } from 'react'
import Button from '@/components/ui/Button'
import { cn } from '@/utils/cn'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  sortable?: boolean
  hideBelow?: 'md' | 'lg'
}

export interface Sort {
  key: string
  order: 'asc' | 'desc'
}

interface DataTableProps<T> {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => number
  sort?: Sort
  onSort?: (key: string) => void
  onRowClick?: (row: T) => void
  selectable?: boolean
  onSelectionChange?: (ids: number[]) => void
}

const hidden = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' }

export default function DataTable<T>({ rows, columns, rowKey, sort, onSort, onRowClick, selectable = false, onSelectionChange }: DataTableProps<T>) {
  const [selected, setSelected] = useState<number[]>([])
  const select = (ids: number[]) => {
    setSelected(ids)
    onSelectionChange?.(ids)
  }
  const toggle = (id: number) => select(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id])
  const open = (row: T) => (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest('a,button,input,label')) onRowClick?.(row)
  }
  const checkbox = (label: string, checked: boolean, onChange: () => void) => (
    <label className="flex min-h-11 min-w-11 items-center justify-center">
      <input type="checkbox" aria-label={label} checked={checked} onChange={onChange} className="h-4 w-4 accent-primary-700" />
    </label>
  )
  const sortButton = (column: Column<T>) => (
    <Button variant="ghost" size="sm" onClick={() => onSort?.(column.key)}>
      {column.header} <span aria-hidden="true" className="ml-1">{sort?.key === column.key ? (sort.order === 'asc' ? '↑' : '↓') : '↕'}</span>
    </Button>
  )
  const all = rows.length > 0 && selected.length === rows.length
  const toggleAll = () => select(all ? [] : rows.map(rowKey))

  return (
    <>
      <div className="hidden max-h-panel overflow-auto sm:block">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-raised bg-surface text-ink-muted shadow-inner-line">
            <tr>
              {selectable && <th scope="col" className="pl-2">{checkbox('Select all rows', all, toggleAll)}</th>}
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={c.sortable && onSort ? (sort?.key === c.key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none') : undefined} className={cn('px-4 py-3 font-medium', c.hideBelow && hidden[c.hideBelow])}>
                  {c.sortable && onSort ? sortButton(c) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, i) => (
              <motion.tr key={rowKey(row)} initial={i < 8 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.2, delay: i < 8 ? i * 0.04 : 0 }} onClick={open(row)} className={cn('hover:bg-surface-muted', onRowClick && 'cursor-pointer')}>
                {selectable && <td className="pl-2">{checkbox(`Select row ${i + 1}`, selected.includes(rowKey(row)), () => toggle(rowKey(row)))}</td>}
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-3 text-ink', c.hideBelow && hidden[c.hideBelow])}>{c.cell(row)}</td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sm:hidden">
        {(onSort || selectable) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
            {selectable && checkbox('Select all rows', all, toggleAll)}
            {onSort && columns.filter((c) => c.sortable).map((c) => <span key={c.key}>{sortButton(c)}</span>)}
          </div>
        )}
        <ul className="divide-y divide-line">
          {rows.map((row, i) => (
            <li key={rowKey(row)} onClick={open(row)} className="flex gap-2 p-3">
              {selectable && checkbox(`Select row ${i + 1}`, selected.includes(rowKey(row)), () => toggle(rowKey(row)))}
              <dl className="min-w-0 flex-1 space-y-1 text-sm">
                {columns.map((c) => (
                  <div key={c.key} className="flex items-center justify-between gap-3">
                    <dt className="text-ink-muted">{c.header}</dt>
                    <dd className="text-right text-ink">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
