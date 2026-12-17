import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_SAMPLES } from '@/components/demo/samples'
import { MOCK_FORCE_UNCERTAIN_KEY, MOCK_LATENCY_KEY } from '@/services/mock/demoKeys'
import { fakeInference, mockRequest } from '@/services/mock/mockApi'
import { getMockScenario, loadFields, loadPredictions, loadUsers, resetMockDb } from '@/services/mock/mockDb'
import { createRng } from '@/services/mock/prng'
import { buildPowerPredictions, buildScenarioPredictions, POWER_FIELDS, POWER_SCAN_COUNT } from '@/services/mock/seed'
import { makeImage, stubImagePipeline } from '@/test/helpers'
import { safeLocalStorage } from '@/utils/safeStorage'

const NOW = Date.UTC(2026, 5, 1, 9, 0, 0)
const DAY = 86_400_000

describe('seeded PRNG', () => {
  it('repeats the same sequence for the same seed and differs for another', () => {
    const a = createRng(42)
    const b = createRng(42)
    const seqA = Array.from({ length: 5 }, a)
    expect(Array.from({ length: 5 }, b)).toEqual(seqA)
    expect(Array.from({ length: 5 }, createRng(43))).not.toEqual(seqA)
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true)
  })
})

describe('demo scenarios', () => {
  it('Power user is deterministic for a given clock', () => {
    expect(buildPowerPredictions(NOW)).toEqual(buildPowerPredictions(NOW))
  })

  it('Power user has 60+ scans over ~90 days with ids ascending in time', () => {
    const scans = buildPowerPredictions(NOW)
    expect(scans).toHaveLength(POWER_SCAN_COUNT)
    expect(POWER_SCAN_COUNT).toBeGreaterThanOrEqual(60)
    const times = scans.map((s) => Date.parse(s.created_at))
    expect(times).toEqual([...times].sort((a, b) => a - b))
    expect(scans.map((s) => s.id)).toEqual(scans.map((_, i) => i + 1))
    expect((NOW - times[0]!) / DAY).toBeGreaterThan(87)
    expect((NOW - times[0]!) / DAY).toBeLessThanOrEqual(90)
    expect(NOW - times[times.length - 1]!).toBeLessThan(DAY)
  })

  it('Power user has many tags and notes, valid field links and some uncertain scans', () => {
    const scans = buildPowerPredictions(NOW)
    expect(scans.filter((s) => (s.tags?.length ?? 0) > 0).length).toBeGreaterThanOrEqual(15)
    expect(scans.filter((s) => s.note).length).toBeGreaterThanOrEqual(10)
    expect(scans.filter((s) => !s.is_confident).length).toBeGreaterThanOrEqual(3)
    const fieldIds = new Set(POWER_FIELDS.map((f) => f.id))
    for (const s of scans) {
      if (s.field_id != null) {
        expect(fieldIds.has(s.field_id)).toBe(true)
        // A scan never lands in a field of a different crop.
        expect(POWER_FIELDS.find((f) => f.id === s.field_id)?.crop).toBe(s.crop)
      }
    }
    expect(POWER_FIELDS).toHaveLength(5)
  })

  it('Fresh user has no scans; Active farmer keeps the original 14', () => {
    expect(buildScenarioPredictions('fresh', NOW)).toEqual([])
    expect(buildScenarioPredictions('active', NOW)).toHaveLength(14)
  })

  it.each([
    ['fresh', 0, 0, false],
    ['active', 14, 3, true],
    ['power', POWER_SCAN_COUNT, 5, true],
  ] as const)('resetMockDb(%s) re-seeds users, scans and fields', (scenario, scans, fields, onboarded) => {
    resetMockDb(scenario)
    expect(getMockScenario()).toBe(scenario)
    expect(loadPredictions()).toHaveLength(scans)
    expect(loadFields()).toHaveLength(fields)
    expect(loadUsers()).toHaveLength(1)
    expect(loadUsers()[0]!.onboarded).toBe(onboarded)
    expect(loadUsers()[0]!.email).toBe('demo@cropcare.app')
  })

  it('switching scenario discards the previous scenario data', () => {
    resetMockDb('power')
    resetMockDb('fresh')
    expect(loadPredictions()).toEqual([])
    expect(loadFields()).toEqual([])
  })
})

describe('demo sample file names', () => {
  it('each sample maps to the class it advertises, whatever the image bytes hash to', () => {
    for (const sample of DEMO_SAMPLES.filter((s) => !s.uncertain)) {
      const [crop, disease] = sample.expected.split(': ')
      for (const hash of [0, 1, 7, 123_456, 4_000_000_000]) {
        const result = fakeInference(hash, sample.file)
        expect([result.disease.crop, result.disease.disease], sample.file).toEqual([crop, disease])
        expect(result.confidence).toBeGreaterThanOrEqual(0.78)
      }
    }
  })

  it('uncertain.jpg is low-confidence', () => {
    const result = fakeInference(99, 'uncertain.jpg')
    expect(result.confidence).toBeLessThan(0.7)
  })

  it('forceUncertain makes any file low-confidence', () => {
    expect(fakeInference(5, 'tomato_blight.jpg', undefined, true).confidence).toBeLessThan(0.7)
  })
})

describe('network simulation in the mock API', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stubImagePipeline()
    safeLocalStorage.removeItem(MOCK_LATENCY_KEY)
    safeLocalStorage.removeItem(MOCK_FORCE_UNCERTAIN_KEY)
    resetMockDb('active')
  })

  async function settled(promise: Promise<unknown>, ms: number): Promise<boolean> {
    let done = false
    void promise.then(() => { done = true }, () => { done = true })
    await vi.advanceTimersByTimeAsync(ms)
    return done
  }

  it('Slow 3G multiplies latency by 4', async () => {
    // Normal: every plain request finishes within 800 ms.
    expect(await settled(mockRequest('GET', '/diseases', undefined, null), 801)).toBe(true)
    safeLocalStorage.setItem(MOCK_LATENCY_KEY, '4')
    // Slow: the shortest possible delay is 350 x 4 = 1400 ms, the longest 3200 ms.
    const slow = mockRequest('GET', '/diseases', undefined, null)
    expect(await settled(slow, 1300)).toBe(false)
    expect(await settled(slow, 2000)).toBe(true)
  })

  it('"next scan is uncertain" applies once, then clears itself', async () => {
    const login = mockRequest('POST', '/auth/login', { email: 'demo@cropcare.app', password: 'Demo@1234' }, null)
    await vi.advanceTimersByTimeAsync(2000)
    const { access_token } = (await login) as { access_token: string }

    const scan = async () => {
      const form = new FormData()
      form.append('file', makeImage('tomato_blight.jpg'))
      const pending = mockRequest('POST', '/predict', form, access_token)
      await vi.advanceTimersByTimeAsync(4000)
      return (await pending) as { confidence: number; is_confident: boolean }
    }

    safeLocalStorage.setItem(MOCK_FORCE_UNCERTAIN_KEY, 'true')
    const first = await scan()
    expect(first.is_confident).toBe(false)
    expect(safeLocalStorage.getItem(MOCK_FORCE_UNCERTAIN_KEY)).toBeNull()
    expect((await scan()).is_confident).toBe(true)
  })
})
