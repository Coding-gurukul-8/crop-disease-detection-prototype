import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

/**
 * Layout route guarding every page that needs a logged-in user.
 *
 * DECISION: we preserve the originally requested URL in router state (`from`) so that after
 * logging in the user lands back where they were heading, instead of always on /dashboard.
 * Login/Signup read it with getPostLoginTarget() (utils/navigation.ts).
 *
 * ONBOARDING: only a profile with onboarded === false is sent to /welcome (and nothing else is
 * intercepted); undefined, as on older stored accounts, counts as already onboarded.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (user?.onboarded === false && location.pathname !== '/welcome') {
    return <Navigate to="/welcome" replace />
  }
  return <Outlet />
}
