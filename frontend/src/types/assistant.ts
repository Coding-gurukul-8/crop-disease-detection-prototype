import type { Prediction } from '@/types'

export interface AssistantChatRequest {
  message: string
  prediction_id?: number
}

export interface AssistantChatResponse {
  reply: string
  suggested_prompts: string[]
}

export interface AssistantMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
}

export interface AssistantConversation {
  messages: AssistantMessage[]
}

export type AssistantPredictionContext = Prediction | null
