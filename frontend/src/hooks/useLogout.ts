import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { safeLocalStorage } from '@/utils/safeStorage'

/** Returns `handleLogout`: clears auth state + persisted storage, then goes to /login. */
export function useLogout(): () => void {
  const navigate = useNavigate()
  const logout = useAuthStore((state) => state.logout)

  return useCallback(() => {
    logout()
    // Prototype: never leave the login screen stuck in simulated-offline mode.
    safeLocalStorage.removeItem('cropcare-mock-offline')
    navigate('/login', { replace: true })
  }, [logout, navigate])
}
