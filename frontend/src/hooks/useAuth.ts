import { useAuthStore } from '@/store/authStore'

/** Individual selectors so components only re-render when these two values change. */
export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  return { user, isAuthenticated }
}
