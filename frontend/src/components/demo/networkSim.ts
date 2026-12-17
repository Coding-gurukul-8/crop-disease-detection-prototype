// Network simulation helpers for the demo panel (mock mode only).
// The mock backend reads these localStorage keys on every request. "Offline" also overrides
// navigator.onLine and fires the browser's offline event, so the app's own offline banner,
// offline scan queue and cached-data fallbacks react exactly as they would on a dead connection.
import {
  MOCK_FAIL_NEXT_KEY,
  MOCK_FORCE_UNCERTAIN_KEY,
  MOCK_LATENCY_KEY,
  MOCK_OFFLINE_KEY,
  SLOW_3G_FACTOR,
} from '@/services/mock/demoKeys'
import { safeLocalStorage } from '@/utils/safeStorage'

export type NetworkSpeed = 'normal' | 'slow3g'

export interface NetworkState {
  speed: NetworkSpeed
  offline: boolean
  failNext: boolean
  forceUncertain: boolean
}

export function readNetworkState(): NetworkState {
  return {
    speed: Number(safeLocalStorage.getItem(MOCK_LATENCY_KEY)) > 1 ? 'slow3g' : 'normal',
    offline: safeLocalStorage.getItem(MOCK_OFFLINE_KEY) === 'true',
    failNext: safeLocalStorage.getItem(MOCK_FAIL_NEXT_KEY) === 'true',
    forceUncertain: safeLocalStorage.getItem(MOCK_FORCE_UNCERTAIN_KEY) === 'true',
  }
}

function setFlag(key: string, on: boolean): void {
  if (on) safeLocalStorage.setItem(key, 'true')
  else safeLocalStorage.removeItem(key)
}

export function setSpeed(speed: NetworkSpeed): void {
  if (speed === 'slow3g') safeLocalStorage.setItem(MOCK_LATENCY_KEY, String(SLOW_3G_FACTOR))
  else safeLocalStorage.removeItem(MOCK_LATENCY_KEY)
}

export const setFailNext = (on: boolean): void => setFlag(MOCK_FAIL_NEXT_KEY, on)
export const setForceUncertain = (on: boolean): void => setFlag(MOCK_FORCE_UNCERTAIN_KEY, on)

function overrideOnLine(offline: boolean): void {
  if (offline) {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })
  } else {
    // Drop the own-property override so the real browser value shows through again.
    delete (navigator as unknown as { onLine?: boolean }).onLine
  }
}

export function setOffline(on: boolean): void {
  setFlag(MOCK_OFFLINE_KEY, on)
  overrideOnLine(on)
  window.dispatchEvent(new Event(on ? 'offline' : 'online'))
}

/** Re-applies a persisted offline toggle after a page reload (the navigator override does not survive one). */
export function restoreNetworkSimulation(): void {
  if (safeLocalStorage.getItem(MOCK_OFFLINE_KEY) === 'true') {
    overrideOnLine(true)
    window.dispatchEvent(new Event('offline'))
  }
}

/** Back to a clean connection: normal speed, online, no one-shot failures. */
export function clearNetworkSimulation(): void {
  setSpeed('normal')
  setFailNext(false)
  setForceUncertain(false)
  setOffline(false)
}
