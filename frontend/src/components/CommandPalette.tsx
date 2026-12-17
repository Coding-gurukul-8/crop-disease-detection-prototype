import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3, BookOpen, Bug, CircleHelp, Clock3, History,
  Languages, LayoutDashboard, Leaf, LogOut, Palette,
  RotateCcw, ScanLine, Search, Settings, Sprout, UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import Kbd from '@/components/ui/Kbd'
import ShortcutsSheet from '@/components/ShortcutsSheet'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useLogout } from '@/hooks/useLogout'
import { useReplayTour } from '@/hooks/useReplayTour'
import { fetchDiseases, fetchHistory } from '@/services/api'
import { useThemeStore } from '@/store/themeStore'
import { LANGUAGES, useLanguageStore } from '@/store/languageStore'
import type { Disease, Prediction } from '@/types'
import Button from '@/components/ui/Button'

type Group = 'Pages' | 'Actions' | 'Diseases' | 'Recent scans' | 'Recent searches'

interface CommandItem {
  id: string
  label: string
  description?: string
  group: Group
  icon: LucideIcon
  keywords?: string
  disabled?: boolean
  run: () => void
}

let cachedDiseases: Disease[] | null = null

function fuzzyScore(query: string, value: string): number {
  const q = query.toLowerCase().trim()
  const text = value.toLowerCase()
  if (!q) return 1
  if (text.includes(q)) return 100 - text.indexOf(q)

  let cursor = 0
  let score = 0
  for (const char of q) {
    const found = text.indexOf(char, cursor)
    if (found === -1) return 0
    score += found === cursor ? 3 : 1
    cursor = found + 1
  }
  return score
}

function highlightMatch(label: string, query: string) {
  const index = label.toLowerCase().indexOf(query.toLowerCase().trim())
  if (!query.trim() || index < 0) return label
  const end = index + query.trim().length
  return (
    <>
      {label.slice(0, index)}
      <mark className="rounded bg-primary-100 text-primary-900 dark:bg-primary-500/30 dark:text-primary-100">
        {label.slice(index, end)}
      </mark>
      {label.slice(end)}
    </>
  )
}

function readRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('cropcare-command-searches') || '[]')
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5)
      : []
  } catch {
    return []
  }
}

function rememberSearch(value: string) {
  const query = value.trim()
  if (!query) return
  try {
    const next = [
      query,
      ...readRecentSearches().filter((item) => item.toLowerCase() !== query.toLowerCase()),
    ].slice(0, 5)
    localStorage.setItem('cropcare-command-searches', JSON.stringify(next))
  } catch {
    // Search remains usable without storage.
  }
}

export default function CommandPalette() {
  const navigate = useNavigate()
  const logout = useLogout()
  const replayTour = useReplayTour()
  const mode = useThemeStore((state) => state.mode)
  const setMode = useThemeStore((state) => state.setMode)
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)

  const [open, setOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [diseases, setDiseases] = useState<Disease[]>(cachedDiseases ?? [])
  const [scans, setScans] = useState<Prediction[]>([])
  const [recentSearches, setRecentSearches] = useState(readRecentSearches())

  const closePalette = useCallback(() => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }, [])

  const openPalette = useCallback(() => {
    setShortcutsOpen(false)
    setOpen(true)
  }, [])

  const openShortcuts = useCallback(() => {
    setOpen(false)
    setShortcutsOpen(true)
  }, [])

  const navigateTo = useCallback((path: string) => {
    closePalette()
    navigate(path)
  }, [closePalette, navigate])

  const newScan = useCallback(() => navigateTo('/scan'), [navigateTo])

  const toggleTheme = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light')
  }, [mode, setMode])

  useHotkeys({
    onOpenPalette: openPalette,
    onOpenShortcuts: openShortcuts,
    onNavigate: navigateTo,
    onNewScan: newScan,
    onToggleTheme: toggleTheme,
    modalOpen: open || shortcutsOpen,
  })

  useEffect(() => {
    const handler = () => openPalette()
    window.addEventListener('cropcare:open-command-palette', handler)
    return () => window.removeEventListener('cropcare:open-command-palette', handler)
  }, [openPalette])

  useEffect(() => {
    if (!open) return
    let active = true

    if (!cachedDiseases) {
      void fetchDiseases()
        .then((items) => {
          cachedDiseases = items
          if (active) setDiseases(items)
        })
        .catch(() => {
          if (active) setDiseases([])
        })
    } else {
      setDiseases(cachedDiseases)
    }

    void fetchHistory({
      page: 1,
      page_size: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    })
      .then((result) => {
        if (active) setScans(result.items)
      })
      .catch(() => {
        if (active) setScans([])
      })

    setRecentSearches(readRecentSearches())
    return () => { active = false }
  }, [open])

  const commands = useMemo<CommandItem[]>(() => {
    const pages: CommandItem[] = [
      { id: 'dashboard', label: 'Dashboard', group: 'Pages', icon: LayoutDashboard, run: () => navigateTo('/dashboard') },
      { id: 'scan', label: 'Scan', group: 'Pages', icon: ScanLine, run: () => navigateTo('/scan') },
      { id: 'history', label: 'History', group: 'Pages', icon: History, run: () => navigateTo('/history') },
      { id: 'insights', label: 'Insights', group: 'Pages', icon: BarChart3, run: () => navigateTo('/insights') },
      { id: 'fields', label: 'My Fields', description: 'Manage plots and linked scans', group: 'Pages', icon: Sprout, run: () => navigateTo('/fields') },
      { id: 'library', label: 'Disease Library', description: 'Browse crops and diseases', group: 'Pages', icon: BookOpen, run: () => navigateTo('/library') },
      { id: 'settings', label: 'Settings', description: 'Manage your preferences and account', group: 'Pages', icon: Settings, run: () => navigate('/settings') },
      { id: 'help', label: 'Help', group: 'Pages', icon: CircleHelp, run: () => navigateTo('/help') },
      { id: 'profile', label: 'Profile', group: 'Pages', icon: UserRound, run: () => navigateTo('/profile') },
    ]

    const languageIndex = LANGUAGES.findIndex((item) => item.value === language)
    const nextLanguage = LANGUAGES[(languageIndex + 1) % LANGUAGES.length]

    const actions: CommandItem[] = [
      { id: 'new-scan', label: 'New scan', group: 'Actions', icon: ScanLine, keywords: 'create upload photo', run: newScan },
      { id: 'toggle-theme', label: 'Toggle theme', description: `Current: ${mode}`, group: 'Actions', icon: Palette, run: toggleTheme },
      {
        id: 'change-language',
        label: 'Change language',
        description: `Switch to ${nextLanguage.label}`,
        group: 'Actions',
        icon: Languages,
        run: () => {
          setLanguage(nextLanguage.value)
          closePalette()
        },
      },
      { id: 'logout', label: 'Log out', group: 'Actions', icon: LogOut, run: () => { closePalette(); logout() } },
      { id: 'replay-tour', label: 'Replay tour', group: 'Actions', icon: RotateCcw, run: () => { closePalette(); replayTour() } },
    ]

    const diseaseItems: CommandItem[] = diseases.map((disease) => ({
      id: `disease-${disease.id}`,
      label: disease.disease,
      description: disease.crop,
      group: 'Diseases',
      icon: Bug,
      keywords: `${disease.crop} ${disease.disease}`,
      run: () => navigateTo(`/library/${disease.id}`),
    }))

    const scanItems: CommandItem[] = scans.map((scan) => ({
      id: `scan-${scan.id}`,
      label: scan.disease,
      description: `${scan.crop} · ${new Date(scan.created_at).toLocaleDateString()}`,
      group: 'Recent scans',
      icon: Clock3,
      keywords: scan.crop,
      run: () => navigateTo(`/history/${scan.id}`),
    }))

    const searchItems: CommandItem[] = recentSearches.map((term, index) => ({
      id: `recent-search-${index}`,
      label: term,
      description: 'Recent search',
      group: 'Recent searches',
      icon: Search,
      run: () => setQuery(term),
    }))

    return [...pages, ...actions, ...diseaseItems, ...scanItems, ...searchItems]
  }, [
    diseases, scans, recentSearches, language, mode, navigateTo,
    newScan, toggleTheme, setLanguage, closePalette, logout, replayTour,
  ])

  const results = useMemo(() => commands
    .map((item) => ({
      item,
      score: Math.max(
        fuzzyScore(query, item.label),
        fuzzyScore(query, `${item.label} ${item.description ?? ''} ${item.keywords ?? ''}`),
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item), [commands, query])

  useEffect(() => setActiveIndex(0), [query])

  const groups = useMemo(() => {
    const order: Group[] = ['Pages', 'Actions', 'Diseases', 'Recent scans', 'Recent searches']
    return order
      .map((group) => ({ group, items: results.filter((item) => item.group === group) }))
      .filter((entry) => entry.items.length > 0)
  }, [results])

  const flatResults = groups.flatMap((group) => group.items)

  const runCommand = (item: CommandItem) => {
    if (item.disabled) return
    if (query.trim()) rememberSearch(query)
    item.run()
  }

  return (
    <>
      <Modal open={open} onClose={closePalette} title="Search CropCare" size="lg">
        <div className="flex items-center gap-3 rounded-xl border border-line-strong bg-surface px-3">
          <Search size={19} className="shrink-0 text-ink-muted" />
          <input
            autoFocus
            role="combobox"
            aria-label="Search pages, actions, diseases and scans"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls="command-results"
            aria-activedescendant={flatResults[activeIndex] ? `command-${flatResults[activeIndex].id}` : undefined}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((index) => Math.min(index + 1, flatResults.length - 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((index) => Math.max(index - 1, 0))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                const selected = flatResults[activeIndex]
                if (selected) runCommand(selected)
              }
            }}
            placeholder="Search pages, actions, diseases or scans..."
            className="h-12 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
          <span>Use arrows to navigate and Enter to select</span>
          <span>{results.length} results</span>
        </div>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {results.length} search results
        </p>

        <div id="command-results" role="listbox" aria-label="Command results" className="mt-3 max-h-menu space-y-4 overflow-y-auto">
          {groups.map(({ group, items }) => (
            <section key={group} aria-label={group}>
              <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{group}</h3>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon
                  const index = flatResults.findIndex((result) => result.id === item.id)
                  const selected = index === activeIndex
                  return (
                    <Button variant="bare"
                      key={item.id}
                      id={`command-${item.id}`}
                      type="button"
                      role="option"
                      ariaSelected={selected}
                      disabled={item.disabled}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => runCommand(item)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? 'bg-primary-50 text-primary-900 dark:bg-primary-500/15 dark:text-primary-100'
                          : 'text-ink hover:bg-surface-muted'
                      } ${item.disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                    >
                      <Icon size={18} className="shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{highlightMatch(item.label, query)}</span>
                        {item.description && <span className="block truncate text-xs text-ink-muted">{item.description}</span>}
                      </span>
                      {item.disabled && <span className="text-xs text-ink-muted">Soon</span>}
                      {selected && !item.disabled && <Kbd>Enter</Kbd>}
                    </Button>
                  )
                })}
              </div>
            </section>
          ))}

          {results.length === 0 && (
            <div className="px-4 py-10 text-center">
              <Leaf size={28} className="mx-auto text-ink-muted" />
              <p className="mt-2 text-sm font-medium text-ink">No results found</p>
              <p className="mt-1 text-xs text-ink-muted">Try another page, disease or action.</p>
            </div>
          )}
        </div>
      </Modal>

      <ShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  )
}
