import { useCallback, useState } from 'react'
import { useCompleteAuth } from '@/hooks/useCompleteAuth'
import { loginUser, USE_MOCK } from '@/services/api'
import { useToastStore } from '@/store/toastStore'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/utils/demoAccount'
import { toFormError } from '@/utils/errors'

/** One-click demo login (mock mode only). Lands on the dashboard; the demo user skips onboarding. */
export function useDemoLogin(): { enabled: boolean; loading: boolean; start: () => Promise<void> } {
  const completeAuth = useCompleteAuth()
  const showToast = useToastStore((state) => state.showToast)
  const [loading, setLoading] = useState(false)

  const start = useCallback(async () => {
    if (loading) return
    setLoading(true)
    try {
      const { access_token } = await loginUser({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
      await completeAuth(access_token, 'Welcome to the CropCare demo!')
    } catch (error) {
      showToast({ type: 'error', message: toFormError(error).message })
      setLoading(false)
    }
  }, [completeAuth, loading, showToast])

  return { enabled: USE_MOCK, loading, start }
}
