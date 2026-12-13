import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LanguageCode } from '@/types'

export const LANGUAGES: { value: LanguageCode; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'bn', label: 'বাংলা' },
]

interface LanguageState {
  language: LanguageCode
  setLanguage: (language: LanguageCode) => void
}

/** Stores the chosen language. Translated copy arrives later; until then the UI stays English. */
export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (language) => set({ language }),
    }),
    { name: 'cropcare-language' },
  ),
)
