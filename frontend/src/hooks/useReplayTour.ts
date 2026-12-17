import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTourStore } from '@/store/tourStore'

/** "Replay tour": the tour targets live on the dashboard, so go there first, then start it. */
export function useReplayTour(): () => void {
  const navigate = useNavigate()
  const start = useTourStore((state) => state.start)
  return useCallback(() => {
    navigate('/dashboard')
    start(true)
  }, [navigate, start])
}
