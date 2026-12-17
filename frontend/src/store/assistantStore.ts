import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AssistantMessage } from '@/types/assistant'
import type { Prediction } from '@/types'

interface AssistantState {
  conversations: Record<string, AssistantMessage[]>
  isOpen: boolean
  context: Prediction | null
  activeUserId: string | null
  openAssistant: (userId: string, context?: Prediction | null) => void
  closeAssistant: () => void
  addMessage: (userId: string, message: AssistantMessage) => void
  updateMessage: (userId: string, messageId: string, content: string) => void
  clearMessages: (userId: string) => void
}

export const useAssistantStore = create<AssistantState>()(
  persist(
    (set) => ({
      conversations: {},
      isOpen: false,
      context: null,
      activeUserId: null,

      openAssistant: (userId, context = null) =>
        set({ isOpen: true, activeUserId: userId, context }),

      closeAssistant: () =>
        set({ isOpen: false, context: null }),

      addMessage: (userId, message) =>
        set((state) => {
          const messages = state.conversations[userId] ?? []
          return {
            conversations: {
              ...state.conversations,
              [userId]: [...messages, message].slice(-50),
            },
          }
        }),

      updateMessage: (userId, messageId, content) =>
        set((state) => ({
          conversations: {
            ...state.conversations,
            [userId]: (state.conversations[userId] ?? []).map((message) =>
              message.id === messageId ? { ...message, content } : message,
            ),
          },
        })),

      clearMessages: (userId) =>
        set((state) => ({
          conversations: {
            ...state.conversations,
            [userId]: [],
          },
        })),
    }),
    {
      name: 'crop-disease-assistant-history',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        conversations: state.conversations,
      }),
    },
  ),
)
