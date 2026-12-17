import { create } from 'zustand'

interface ScanUiState {
  isAnalyzing: boolean
  setIsAnalyzing: (value: boolean) => void
}

export const useScanUiStore = create<ScanUiState>((set) => ({
  isAnalyzing: false,
  setIsAnalyzing: (value) => set({ isAnalyzing: value }),
}))
