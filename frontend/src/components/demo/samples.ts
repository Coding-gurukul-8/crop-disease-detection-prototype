// Catalog of the demo sample images in public/samples/ (mock mode only).
// The mock backend decides the result from the FILE NAME (see fakeInference in services/mock/mockApi.ts),
// so each name below is chosen to hit one of the 8 classes the model actually knows.
// The pictures are synthetic illustrations made by scripts/generate-samples.mjs; see public/samples/README.md.

export interface DemoSample {
  file: string
  label: string
  /** What the mock returns for this file name, shown to the presenter. */
  expected: string
  /** True when the result is low-confidence (the uncertain-scan demo). */
  uncertain?: boolean
}

export const DEMO_SAMPLES: readonly DemoSample[] = [
  { file: 'tomato_blight.jpg', label: 'Tomato leaf', expected: 'Tomato: Late Blight' },
  { file: 'soybean_healthy.jpg', label: 'Soybean leaf', expected: 'Soybean: Healthy' },
  { file: 'orange_greening.jpg', label: 'Orange leaf', expected: 'Orange: Citrus Greening' },
  { file: 'squash_powdery.jpg', label: 'Squash leaf', expected: 'Squash: Powdery Mildew' },
  { file: 'peach_bacterial.jpg', label: 'Peach leaf', expected: 'Peach: Bacterial Spot' },
  { file: 'uncertain.jpg', label: 'Blurry, dim photo', expected: 'Low confidence (41-69%)', uncertain: true },
]

export const sampleUrl = (file: string): string => `${import.meta.env.BASE_URL}samples/${file}`

/** Fetches a sample and wraps it as a File, exactly as if the user had picked it from disk. */
export async function loadSampleFile(file: string): Promise<File> {
  const response = await fetch(sampleUrl(file))
  if (!response.ok) throw new Error(`Sample ${file} could not be loaded (${response.status})`)
  const blob = await response.blob()
  return new File([blob], file, { type: 'image/jpeg' })
}
