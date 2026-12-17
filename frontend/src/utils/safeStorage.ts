/**
 * Web storage that never throws. When storage is full or disabled, values are kept in memory for
 * the life of the tab instead (they are lost on reload).
 */
function createSafeStorage(get: () => Storage) {
  const memory = new Map<string, string>()
  return {
    getItem(key: string): string | null {
      const held = memory.get(key)
      if (held !== undefined) return held
      try {
        return get().getItem(key)
      } catch {
        return null
      }
    },
    setItem(key: string, value: string): void {
      try {
        get().setItem(key, value)
        memory.delete(key)
      } catch {
        memory.set(key, value)
      }
    },
    removeItem(key: string): void {
      memory.delete(key)
      try {
        get().removeItem(key)
      } catch {
        // Storage is unavailable: there is nothing persisted to remove.
      }
    },
  }
}

export const safeLocalStorage = createSafeStorage(() => window.localStorage)
export const safeSessionStorage = createSafeStorage(() => window.sessionStorage)
