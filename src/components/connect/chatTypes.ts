import type { InquiryData } from './inquiryTypes'

export type ChatStage =
  | 'opening'
  | 'name'
  | 'phone'
  | 'email'
  | 'services'
  | 'package'
  | 'details'
  | 'confirm'
  | 'editing_pick'
  | 'complete'

export type EditableField = 'name' | 'phone' | 'email' | 'services' | 'package' | 'details'

export type ChatMessage =
  | {
      id: string
      sender: 'assistant'
      kind: 'text'
      text: string
      timestamp: string
    }
  | {
      id: string
      sender: 'assistant'
      kind: 'summary'
      data: InquiryData
      timestamp: string
    }
  | {
      id: string
      sender: 'assistant'
      kind: 'notice'
      text: string
      timestamp: string
    }
  | {
      id: string
      sender: 'visitor'
      kind: 'text'
      text: string
      timestamp: string
    }

let msgSeq = 0

export function createMessageId(prefix: string): string {
  msgSeq += 1
  return `${prefix}-${msgSeq}`
}

export function formatTime(date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function makeAssistantText(text: string): ChatMessage {
  return {
    id: createMessageId('a'),
    sender: 'assistant',
    kind: 'text',
    text,
    timestamp: formatTime(),
  }
}

export function makeAssistantSummary(data: InquiryData): ChatMessage {
  return {
    id: createMessageId('sum'),
    sender: 'assistant',
    kind: 'summary',
    data: { ...data, services: [...data.services] },
    timestamp: formatTime(),
  }
}

export function makeAssistantNotice(text: string): ChatMessage {
  return {
    id: createMessageId('not'),
    sender: 'assistant',
    kind: 'notice',
    text,
    timestamp: formatTime(),
  }
}

export function makeVisitorText(text: string): ChatMessage {
  return {
    id: createMessageId('v'),
    sender: 'visitor',
    kind: 'text',
    text,
    timestamp: formatTime(),
  }
}

