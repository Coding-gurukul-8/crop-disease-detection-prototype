import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { AlertIcon, CheckCircleIcon, ScanIcon } from '@/components/icons'
import Reveal from '@/components/motion/Reveal'
import Stagger from '@/components/motion/Stagger'
import RecentScansTable from '@/components/RecentScansTable'
import StatsCard from '@/components/StatsCard'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useFetch } from '@/hooks/useFetch'
import { fetchStats } from '@/services/api'

/**
 * The greeting and avatar come straight from the auth store (the source of truth for the
 * profile), so Dashboard makes no /users/me call. Stats and recent scans load independently.
 */
export default function Dashboard() {
  useDocumentTitle('Dashboard — CropCare')
  const { user } = useAuth()
  const { state: stats, reload: reloadStats } = useFetch(fetchStats)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar photoUrl={user?.profile_photo_url} name={user?.name ?? ''} size="md" />
          <h1 className="min-w-0 break-words text-2xl font-bold">{user ? `Welcome back, ${user.name}!` : 'Welcome back!'}</h1>
        </div>
        <Button to="/scan" size="lg" dataTour="new-scan" className="w-full sm:w-auto">
          + New Scan
        </Button>
      </header>

      <section aria-label="Your stats" data-tour="stats">
        {stats.status === 'loading' && (
          <div role="status" aria-label="Loading stats" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Card key={i} className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                <div className="w-full space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-7 w-12" />
                </div>
              </Card>
            ))}
          </div>
        )}
        {stats.status === 'error' && (
          <Card>
            <ErrorState message={stats.message} onRetry={reloadStats} />
          </Card>
        )}
        {stats.status === 'success' && (
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatsCard label="Total Scans" value={stats.data.total_scans} icon={<ScanIcon />} />
            <StatsCard label="Diseases Detected" value={stats.data.diseases_detected} icon={<AlertIcon />} />
            <StatsCard label="Healthy Confirmed" value={stats.data.healthy_confirmed} icon={<CheckCircleIcon />} />
          </Stagger>
        )}
      </section>

      <section aria-labelledby="recent-scans-heading" data-tour="recent-scans">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-scans-heading" className="text-lg font-semibold">
            Recent scans
          </h2>
          <Button to="/history" variant="ghost" size="sm">
            View all
          </Button>
        </div>
        <Reveal>
          <RecentScansTable />
        </Reveal>
      </section>
    </div>
  )
}
