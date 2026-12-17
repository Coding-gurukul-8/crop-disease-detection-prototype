import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/services/api'
import { fakeInference, mockRequest } from '@/services/mock/mockApi'
import { CONFIDENCE_THRESHOLD, DISEASES } from '@/services/mock/seed'
import type { PaginatedPredictions, Token } from '@/types'

// The mock adds 350-800 ms of fake latency; fake timers let the tests skip it.
async function call<T = unknown>(method: string, path: string, body?: unknown, token: string | null = null): Promise<T> {
  const pending = mockRequest(method, path, body, token).then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  )
  await vi.advanceTimersByTimeAsync(5000)
  const result = await pending
  if (!result.ok) throw result.error
  return result.value as T
}

const demo = { email: 'demo@cropcare.app', password: 'Demo@1234' }
const login = async () => (await call<Token>('POST', '/auth/login', demo)).access_token

async function rejection(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('Expected the request to fail')
}

describe('mockApi', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  describe('auth', () => {
    it('logs the demo user in and returns a bearer token', async () => {
      const token = await call<Token>('POST', '/auth/login', demo)
      expect(token.token_type).toBe('bearer')
      expect(token.access_token).toMatch(/^mock\.\d+\.\d+$/)
    })
    it('gives the identical message for a wrong password and an unknown email', async () => {
      const wrongPassword = await rejection(call('POST', '/auth/login', { email: demo.email, password: 'Wrong@9999' }))
      const unknownEmail = await rejection(call('POST', '/auth/login', { email: 'nobody@example.com', password: 'Wrong@9999' }))
      expect(wrongPassword.status).toBe(401)
      expect(wrongPassword.errorCode).toBe('INVALID_CREDENTIALS')
      expect(wrongPassword.detail).toBe('Incorrect email or password')
      expect(unknownEmail.detail).toBe(wrongPassword.detail)
    })
    it('rejects protected routes without a token (401 NOT_AUTHENTICATED)', async () => {
      const error = await rejection(call('GET', '/users/me'))
      expect([error.status, error.errorCode]).toEqual([401, 'NOT_AUTHENTICATED'])
    })
    it('rejects a malformed token', async () => {
      const error = await rejection(call('GET', '/users/me', undefined, 'garbage'))
      expect(error.status).toBe(401)
    })
    it('registers a user, and a duplicate email returns 409', async () => {
      const body = { name: 'Test User', email: 'new.user@example.com', password: 'Passw0rd!' }
      const token = await call<Token>('POST', '/auth/register', body)
      expect(token.access_token).toBeTruthy()
      const duplicate = await rejection(call('POST', '/auth/register', body))
      expect([duplicate.status, duplicate.errorCode, duplicate.detail]).toEqual([409, 'EMAIL_ALREADY_EXISTS', 'Email is already registered'])
    })
    it('rejects a weak password on register (422)', async () => {
      const error = await rejection(call('POST', '/auth/register', { name: 'A', email: 'weak@example.com', password: 'short' }))
      expect(error.status).toBe(422)
    })
    it('never returns the password in /users/me', async () => {
      const me = await call<Record<string, unknown>>('GET', '/users/me', undefined, await login())
      expect(me.email).toBe(demo.email)
      expect(me).not.toHaveProperty('password')
    })
    it('does not let the email change through PUT /users/me', async () => {
      const token = await login()
      const updated = await call<Record<string, unknown>>('PUT', '/users/me', { name: 'Renamed', email: 'hacker@example.com' }, token)
      expect(updated.name).toBe('Renamed')
      expect(updated.email).toBe(demo.email)
    })
  })

  describe('history', () => {
    it('paginates and sorts newest first', async () => {
      const token = await login()
      const page = await call<PaginatedPredictions>('GET', '/predictions/history?page=1&page_size=5&sort_by=created_at&sort_order=desc', undefined, token)
      expect(page.items).toHaveLength(5)
      expect(page.page_size).toBe(5)
      expect(page.total_pages).toBe(Math.ceil(page.total / 5))
      const times = page.items.map((p) => Date.parse(p.created_at))
      expect(times).toEqual([...times].sort((a, b) => b - a))
    })
    it('sorts by confidence ascending', async () => {
      const page = await call<PaginatedPredictions>('GET', '/predictions/history?sort_by=confidence&sort_order=asc&page_size=50', undefined, await login())
      const values = page.items.map((p) => p.confidence)
      expect(values).toEqual([...values].sort((a, b) => a - b))
    })
    it('filters by crop', async () => {
      const page = await call<PaginatedPredictions>('GET', '/predictions/history?crop=Tomato&page_size=50', undefined, await login())
      expect(page.items.length).toBeGreaterThan(0)
      expect(page.items.every((p) => p.crop === 'Tomato')).toBe(true)
    })
    it('returns 422 for an invalid sort field or order', async () => {
      const token = await login()
      expect((await rejection(call('GET', '/predictions/history?sort_by=banana', undefined, token))).status).toBe(422)
      expect((await rejection(call('GET', '/predictions/history?sort_order=sideways', undefined, token))).status).toBe(422)
    })
    it('a brand-new user has an empty history with 0 pages', async () => {
      const { access_token } = await call<Token>('POST', '/auth/register', { name: 'Fresh', email: 'fresh@example.com', password: 'Passw0rd!' })
      const page = await call<PaginatedPredictions>('GET', '/predictions/history', undefined, access_token)
      expect([page.total, page.total_pages, page.items.length]).toEqual([0, 0, 0])
    })
  })

  describe('predictions', () => {
    it('returns 404 for a missing prediction', async () => {
      const error = await rejection(call('GET', '/predictions/999999', undefined, await login()))
      expect([error.status, error.errorCode]).toEqual([404, 'PREDICTION_NOT_FOUND'])
    })
    it("does not expose another user's prediction (404)", async () => {
      const demoToken = await login()
      const first = (await call<PaginatedPredictions>('GET', '/predictions/history?page_size=1', undefined, demoToken)).items[0]
      expect(first).toBeDefined()
      const other = await call<Token>('POST', '/auth/register', { name: 'Other', email: 'other@example.com', password: 'Passw0rd!' })
      const error = await rejection(call('GET', `/predictions/${first?.id}`, undefined, other.access_token))
      expect(error.status).toBe(404)
    })
    it('accepts feedback once, then returns 409', async () => {
      const token = await login()
      const first = (await call<PaginatedPredictions>('GET', '/predictions/history?page_size=1', undefined, token)).items[0]
      const url = `/predictions/${first?.id}/feedback`
      const ok = await call<{ prediction_id: number; is_correct: boolean }>('POST', url, { is_correct: true }, token)
      expect(ok.is_correct).toBe(true)
      expect((await rejection(call('POST', url, { is_correct: true }, token))).status).toBe(409)
    })
    it('validates note length and tag count on PATCH (422)', async () => {
      const token = await login()
      const first = (await call<PaginatedPredictions>('GET', '/predictions/history?page_size=1', undefined, token)).items[0]
      const url = `/predictions/${first?.id}`
      expect((await rejection(call('PATCH', url, { note: 'x'.repeat(501) }, token))).status).toBe(422)
      expect((await rejection(call('PATCH', url, { tags: ['a', 'b', 'c', 'd', 'e', 'f'] }, token))).status).toBe(422)
    })
    it('normalizes tags (trim, lowercase, dedupe) on PATCH', async () => {
      const token = await login()
      const first = (await call<PaginatedPredictions>('GET', '/predictions/history?page_size=1', undefined, token)).items[0]
      const updated = await call<{ tags?: string[] }>('PATCH', `/predictions/${first?.id}`, { tags: [' Blight ', 'blight', 'Urgent'] }, token)
      expect(updated.tags).toEqual(['blight', 'urgent'])
    })
    it('rejects an unsupported upload type with 415', async () => {
      const form = new FormData()
      form.append('file', new File([new Uint8Array(10)], 'leaf.pdf', { type: 'application/pdf' }))
      const error = await rejection(call('POST', '/predict', form, await login()))
      expect([error.status, error.errorCode]).toEqual([415, 'UNSUPPORTED_MEDIA_TYPE'])
    })
    it('rejects an oversized upload with 413', async () => {
      const form = new FormData()
      form.append('file', new File([new Uint8Array(11 * 1024 * 1024)], 'big.jpg', { type: 'image/jpeg' }))
      const error = await rejection(call('POST', '/predict', form, await login()))
      expect(error.status).toBe(413)
      expect(error.detail).toContain('—')
    })
  })

  describe('public and misc', () => {
    it('GET /diseases is public and lists healthy and diseased classes', async () => {
      const diseases = await call<{ crop: string; is_healthy: boolean }[]>('GET', '/diseases')
      expect(diseases.length).toBeGreaterThanOrEqual(8)
      expect(diseases.some((d) => d.is_healthy)).toBe(true)
      expect(new Set(diseases.map((d) => d.crop))).toContain('Tomato')
    })
    it('stats split diseases from healthy scans', async () => {
      const stats = await call<{ total_scans: number; diseases_detected: number; healthy_confirmed: number }>('GET', '/users/me/stats', undefined, await login())
      expect(stats.diseases_detected + stats.healthy_confirmed).toBe(stats.total_scans)
    })
    it('analytics rejects an invalid range with 422', async () => {
      expect((await rejection(call('GET', '/users/me/analytics?range=1y', undefined, await login()))).status).toBe(422)
    })
  })
})

describe('fakeInference (filename demo hooks)', () => {
  it('uncertain.jpg gives a low-confidence result in 0.41-0.62', () => {
    for (const hash of [1, 77, 123456, 987654321]) {
      const { confidence } = fakeInference(hash, 'uncertain.jpg')
      expect(confidence).toBeGreaterThanOrEqual(0.41)
      expect(confidence).toBeLessThanOrEqual(0.62)
      expect(confidence).toBeLessThan(CONFIDENCE_THRESHOLD)
    }
  })
  it('normal files are confident (0.78-0.98)', () => {
    const { confidence } = fakeInference(4242, 'leaf.jpg')
    expect(confidence).toBeGreaterThanOrEqual(0.78)
    expect(confidence).toBeLessThanOrEqual(0.98)
  })
  it('healthy in the name returns the healthy class', () => {
    expect(fakeInference(5, 'soybean_healthy.jpg').disease).toMatchObject({ crop: 'Soybean', is_healthy: true })
    expect(fakeInference(5, 'healthy.png').disease.is_healthy).toBe(true)
  })
  it('crop names in the file name pick that crop', () => {
    for (const crop of ['Orange', 'Tomato', 'Peach', 'Squash', 'Soybean']) {
      expect(fakeInference(9, `${crop.toLowerCase()}.jpg`).disease.crop).toBe(crop)
    }
  })
  it('disease keywords pick that disease', () => {
    expect(fakeInference(3, 'tomato_late_blight.jpg').disease).toMatchObject({ crop: 'Tomato', disease: 'Late Blight' })
    expect(fakeInference(3, 'orange_greening.jpg').disease.disease).toBe('Citrus Greening')
    expect(fakeInference(3, 'squash_powdery.jpg').disease.disease).toBe('Powdery Mildew')
    expect(fakeInference(3, 'peach_bacterial.jpg').disease).toMatchObject({ crop: 'Peach', disease: 'Bacterial Spot' })
    expect(fakeInference(3, 'tomato_curl.jpg').disease.disease).toBe('Yellow Leaf Curl Virus')
    expect(fakeInference(3, 'tomato_septoria.jpg').disease.disease).toBe('Septoria Leaf Spot')
  })
  it('is deterministic for the same input', () => {
    expect(fakeInference(31337, 'tomato.jpg')).toEqual(fakeInference(31337, 'tomato.jpg'))
  })
})

describe('project dataset classes', () => {
  it('seed data has exactly the 8 classes from the project dataset', () => {
    const labels = DISEASES.map((d) => `${d.crop} - ${d.disease}`).sort()
    expect(labels).toEqual([
      'Orange - Citrus Greening',
      'Peach - Bacterial Spot',
      'Soybean - Healthy',
      'Squash - Powdery Mildew',
      'Tomato - Bacterial Spot',
      'Tomato - Late Blight',
      'Tomato - Septoria Leaf Spot',
      'Tomato - Yellow Leaf Curl Virus',
    ])
  })
  it('every class has description, symptoms, prevention and management', () => {
    for (const d of DISEASES) {
      expect(d.description.length).toBeGreaterThan(20)
      for (const list of [d.symptoms, d.prevention, d.management]) expect(list.length).toBeGreaterThanOrEqual(3)
    }
  })
  it('advice text never gives a dose or product name', () => {
    const text = DISEASES.flatMap((d) => [...d.prevention, ...d.management]).join(' ')
    expect(text).not.toMatch(/\b\d+\s?(ml|mg|g|kg|l|litre|liter|ppm|%)\b/i)
  })
})
