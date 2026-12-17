import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getPostLoginTarget } from '@/utils/navigation'

/**
 * Layout route for /login and /signup: already-authenticated visitors are redirected away.
 * It honours `from` (set by ProtectedRoute) so that a successful login — which flips
 * isAuthenticated and re-renders this guard — sends the user back to the page they originally
 * requested rather than overriding it with /dashboard.
 */
export default function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (isAuthenticated) {
    return <Navigate to={getPostLoginTarget(location.state)} replace />
  }
  return <Outlet />
}
