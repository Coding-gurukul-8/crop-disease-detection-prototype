import { vi } from 'vitest'
import { apiPostFormData, fetchCurrentUser, loginUser } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { Prediction } from '@/types'

export const DEMO = { email: 'demo@cropcare.app', password: 'Demo@1234' }

/** Logs the seeded demo user in through the mock API, exactly as the Login page does. */
export async function signInDemo(): Promise<void> {
  const { access_token } = await loginUser(DEMO)
  const user = await fetchCurrentUser(access_token)
  useAuthStore.getState().login(user, access_token)
}

/**
 * jsdom has no createImageBitmap or canvas, which the mock API uses to downscale uploads.
 * These stubs make the downscale step succeed so the rest of the upload path runs for real.
 */
export function stubImagePipeline(): void {
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 800, height: 600, close: () => undefined }))
  HTMLCanvasElement.prototype.getContext = (() => ({ fillStyle: '', fillRect: () => undefined, drawImage: () => undefined })) as unknown as HTMLCanvasElement['getContext']
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,AAAA'
}

export function makeImage(name = 'tomato.jpg', type = 'image/jpeg'): File {
  return new File([new Uint8Array([255, 216, 255, 224])], name, { type })
}

/** Uploads a file through POST /predict (mock) and returns the stored prediction. */
export async function createScan(name = 'tomato.jpg'): Promise<Prediction> {
  const form = new FormData()
  form.append('file', makeImage(name))
  return apiPostFormData<Prediction>('/predict', form)
}
