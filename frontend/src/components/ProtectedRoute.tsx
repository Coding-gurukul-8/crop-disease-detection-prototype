import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

/**
 * Layout route guarding every page that needs a logged-in user.
 *
 * DECISION: we preserve the originally requested URL in router state (`from`) so that after
 * logging in the user lands back where they were heading, instead of always on /dashboard.
 * Login/Signup read it with getPostLoginTarget() (utils/navigation.ts).
 */
export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
