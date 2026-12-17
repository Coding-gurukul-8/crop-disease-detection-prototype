import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ScriptLength = '10' | '3'

interface DemoUiState {
  /** Persisted so a refresh in the middle of a presentation does not drop presenter mode. */
  presenter: boolean
  checklistOn: boolean
  checklistLength: ScriptLength
  stepIndex: number
  legendHidden: boolean
  /** Not persisted. */
  panelOpen: boolean
  scriptOpen: boolean
  setPresenter: (on: boolean) => void
  setChecklistOn: (on: boolean) => void
  setChecklistLength: (length: ScriptLength) => void
  setStepIndex: (index: number) => void
  setLegendHidden: (hidden: boolean) => void
  setPanelOpen: (open: boolean) => void
  setScriptOpen: (open: boolean) => void
}

export const useDemoStore = create<DemoUiState>()(
  persist(
    (set) => ({
      presenter: false,
      checklistOn: false, // optional guide: off by default
      checklistLength: '10',
      stepIndex: 0,
      legendHidden: false,
      panelOpen: false,
      scriptOpen: false,
      setPresenter: (presenter) => set({ presenter }),
      setChecklistOn: (checklistOn) => set({ checklistOn }),
      setChecklistLength: (checklistLength) => set({ checklistLength, stepIndex: 0 }),
      setStepIndex: (stepIndex) => set({ stepIndex }),
      setLegendHidden: (legendHidden) => set({ legendHidden }),
      setPanelOpen: (panelOpen) => set({ panelOpen }),
      setScriptOpen: (scriptOpen) => set({ scriptOpen }),
    }),
    {
      name: 'cropcare-demo-ui',
      partialize: ({ presenter, checklistOn, checklistLength, stepIndex, legendHidden }) => ({ presenter, checklistOn, checklistLength, stepIndex, legendHidden }),
    },
  ),
)
