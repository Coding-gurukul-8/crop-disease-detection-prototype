const PREFIX = 'cropcare:api-cache:v1:'

interface CacheEntry<T> {
  data: T
  updatedAt: number
}

function makeKey(userId: string, path: string) {
  return `${PREFIX}${encodeURIComponent(userId)}:${encodeURIComponent(path)}`
}

export function isOfflineCacheablePath(path: string): boolean {
  const pathname = path.split('?')[0]

  return (
    /^\/users\/me\/(stats|analytics)$/.test(pathname) ||
    pathname === '/predictions/history' ||
    pathname === '/notifications' ||
    /^\/diseases(?:\/\d+)?$/.test(pathname) ||
    /^\/fields(?:\/\d+)?$/.test(pathname)
  )
}

export function writeOfflineApiCache<T>(
  userId: string,
  path: string,
  data: T,
): void {
  try {
    const serialized = JSON.stringify({
      data,
      updatedAt: Date.now(),
    } satisfies CacheEntry<T>)

    if (serialized.length <= 1500000) {
      localStorage.setItem(makeKey(userId, path), serialized)
    }
  } catch {
    // Storage failures must not break successful API requests.
  }
}

export function readOfflineApiCache<T>(
  userId: string,
  path: string,
): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(makeKey(userId, path))
    if (!raw) return null

    const entry = JSON.parse(raw) as CacheEntry<T>

    if (
      typeof entry.updatedAt !== 'number' ||
      !Object.prototype.hasOwnProperty.call(entry, 'data')
    ) return null

    return entry
  } catch {
    return null
  }
}

export function getLatestOfflineCacheTime(userId: string): number | null {
  try {
    const prefix = `${PREFIX}${encodeURIComponent(userId)}:`
    let latest: number | null = null

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key?.startsWith(prefix)) continue

      try {
        const entry = JSON.parse(localStorage.getItem(key) || 'null')
        if (
          entry &&
          typeof entry.updatedAt === 'number' &&
          (latest === null || entry.updatedAt > latest)
        ) {
          latest = entry.updatedAt
        }
      } catch {
        // Ignore malformed cache entries.
      }
    }

    return latest
  } catch {
    return null
  }
}

export function clearUserOfflineApiCache(userId: string): void {
  try {
    const prefix = `${PREFIX}${encodeURIComponent(userId)}:`
    const keys: string[] = []

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) keys.push(key)
    }

    keys.forEach((key) => localStorage.removeItem(key))
  } catch {
    // Logout must continue even if storage is unavailable.
  }
}
