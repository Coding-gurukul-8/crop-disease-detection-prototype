import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import type { LanguageCode } from '@/types'

const localeModules = import.meta.glob('./locales/*/*.json')

const supportedLanguages = ['en', 'hi', 'bn'] as const
const supportedNamespaces = [
  'common',
  'auth',
  'dashboard',
  'scan',
  'result',
  'history',
  'profile',
  'landing',
  'help',
] as const

const localeBackend = {
  type: 'backend' as const,

  init() {},

  read(
    language: string,
    namespace: string,
    callback: (error: Error | null, data?: object) => void,
  ) {
    const code = language.split('-')[0]
    const key = `./locales/${code}/${namespace}.json`
    const loader = localeModules[key]

    if (!loader) {
      callback(new Error(`Translation file not found: ${key}`))
      return
    }

    loader()
      .then((module) => {
        callback(null, (module as { default: object }).default)
      })
      .catch((error: unknown) => {
        callback(
          error instanceof Error ? error : new Error(String(error)),
        )
      })
  },
}

const stored = (() => {
  try {
    return localStorage.getItem('cropcare-language')
  } catch {
    return null
  }
})()

let savedLanguage: string | undefined

try {
  savedLanguage = stored
    ? JSON.parse(stored)?.state?.language
    : undefined
} catch {
  // Ignore an invalid saved preference.
}

const initialLanguage = (
  savedLanguage === 'hi' ||
  savedLanguage === 'bn' ||
  savedLanguage === 'en'
    ? savedLanguage
    : undefined
) as LanguageCode | undefined

void i18n
  .use(LanguageDetector)
  .use(localeBackend)
  .use(initReactI18next)
  .init({
    lng: initialLanguage,
    fallbackLng: 'en',
    supportedLngs: [...supportedLanguages],
    load: 'languageOnly',
    ns: [...supportedNamespaces],
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'cropcare-language-code',
      caches: [],
    },
    backend: {},
    react: {
      useSuspense: false,
    },
  })
  .then(() => {
    document.documentElement.lang = i18n.language.split('-')[0]
  })

i18n.on('languageChanged', (language) => {
  const code = language.split('-')[0]
  document.documentElement.lang =
    code === 'hi' || code === 'bn' ? code : 'en'
})

export default i18n

