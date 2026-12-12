import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { fetchCurrentUser } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { getPostLoginTarget } from '@/utils/navigation'

/**
 * Shared tail of login and signup. Given a freshly issued token it loads the profile with that
 * token, and only then commits both to the store and redirects (to the originally requested
 * page, else /dashboard). If the profile call throws, nothing is stored: no partial auth state.
 */
export function useCompleteAuth(): (token: string, welcomeMessage: string) => Promise<void> {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useAuthStore((state) => state.login)
  const showToast = useToastStore((state) => state.showToast)

  return useCallback(
    async (token, welcomeMessage) => {
      const user = await fetchCurrentUser(token)
      login(user, token)
      showToast({ type: 'success', message: welcomeMessage })
      navigate(getPostLoginTarget(location.state), { replace: true })
    },
    [login, showToast, navigate, location.state],
  )
}
