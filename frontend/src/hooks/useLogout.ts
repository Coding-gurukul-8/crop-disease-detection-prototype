import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

/** Returns `handleLogout`: clears auth state + persisted storage, then goes to /login. */
export function useLogout(): () => void {
  const navigate = useNavigate()
  const logout = useAuthStore((state) => state.logout)

  return useCallback(() => {
    logout()
    navigate('/login', { replace: true })
  }, [logout, navigate])
}
