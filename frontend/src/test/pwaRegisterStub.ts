/** Test stand-in for the virtual module vite-plugin-pwa provides at build time. */
export function useRegisterSW() {
  return {
    needRefresh: [false, () => undefined] as [boolean, (value: boolean) => void],
    offlineReady: [false, () => undefined] as [boolean, (value: boolean) => void],
    updateServiceWorker: () => Promise.resolve(),
  }
}
