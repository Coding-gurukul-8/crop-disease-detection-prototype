// Storage keys shared by the mock backend and the demo control panel (mock mode only).
// Plain constants on purpose: no imports, so anything may use them without pulling in mock code.

/** "true" -> every request fails with a network error (existing toggle). */
export const MOCK_OFFLINE_KEY = 'cropcare-mock-offline'
/** "true" -> the next scan fails once with a 500, then the flag clears (existing toggle). */
export const MOCK_FAIL_NEXT_KEY = 'cropcare-mock-fail-next'
/** "true" -> the next scan comes back low-confidence once, then the flag clears. */
export const MOCK_FORCE_UNCERTAIN_KEY = 'cropcare-mock-force-uncertain'
/** A number like "4": every mock latency is multiplied by it. Missing = normal speed. */
export const MOCK_LATENCY_KEY = 'cropcare-mock-latency'
/** Which seed scenario is loaded: 'fresh' | 'active' | 'power'. Missing = 'active'. */
export const MOCK_SCENARIO_KEY = 'cropcare-mock-scenario'

export const SLOW_3G_FACTOR = 4

export type DemoScenario = 'fresh' | 'active' | 'power'
export const DEMO_SCENARIOS: readonly DemoScenario[] = ['fresh', 'active', 'power']

export function isDemoScenario(value: unknown): value is DemoScenario {
  return value === 'fresh' || value === 'active' || value === 'power'
}
