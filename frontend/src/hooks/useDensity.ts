import { useAuth } from '@/hooks/useAuth'

export type Density = 'comfortable' | 'compact'

export function useDensity(): Density {
  const { user } = useAuth()
  return user?.settings?.density === 'compact' ? 'compact' : 'comfortable'
}