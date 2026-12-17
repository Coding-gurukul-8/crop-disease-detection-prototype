/// <reference types="vite-plugin-pwa/client" />
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCK: string
  readonly VITE_API_BASE_URL: string
  readonly VITE_MAX_UPLOAD_SIZE_MB: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

