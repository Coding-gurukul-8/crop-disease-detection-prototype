import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LanguageCode } from '@/types'
import i18n from '@/i18n'

export const LANGUAGES: { value: LanguageCode; label: string }[] = [
  { value: 'en', label: 'English' }, { value: 'hi', label: 'हिन्दी' }, { value: 'bn', label: 'বাংলা' },
]
interface LanguageState { language: LanguageCode; setLanguage: (language: LanguageCode) => void }
export const useLanguageStore = create<LanguageState>()(persist(
  (set) => ({
    language: 'en',
    setLanguage: (language) => {
      set({ language })
      void i18n.changeLanguage(language)
      try { localStorage.setItem('cropcare-language-code', language) } catch { /* storage may be unavailable */ }
    },
  }),
  { name: 'cropcare-language' },
))
