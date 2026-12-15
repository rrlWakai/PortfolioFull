export type InquiryStepNumber = 1 | 2 | 3 | 4 | 5

export type InquiryVisualState = InquiryStepNumber | 'complete'

export interface InquiryData {
  name: string
  phone: string
  email: string
  services: string[]
  package: string
  message: string
}

export interface StepMeta {
  step: InquiryStepNumber
  sectionLabel: string
  question: string
  description: string
}

export const TOTAL_STEPS = 5

export const INQUIRY_STEPS: Record<InquiryStepNumber, StepMeta> = {
  1: {
    step: 1,
    sectionLabel: 'INTRODUCTION',
    question: 'First, what should I call you?',
    description: "Let's start with your name so I know who I'm speaking with.",
  },
  2: {
    step: 2,
    sectionLabel: 'CONTACT DETAILS',
    question: 'How can I reach you?',
    description: 'Share your phone number or email address. Whichever works best for you.',
  },
  3: {
    step: 3,
    sectionLabel: 'PROJECT REQUIREMENTS',
    question: 'What can I help you build?',
    description: 'Choose the services that best describe your project.',
  },
  4: {
    step: 4,
    sectionLabel: 'PROJECT PACKAGE',
    question: 'How would you like to start?',
    description: 'Pick a starting point for your project.',
  },
  5: {
    step: 5,
    sectionLabel: 'PROJECT DETAILS',
    question: 'Tell me a little more about your project.',
    description: 'Share your ideas, requirements, goals, or anything else I should know.',
  },
}

export const SERVICE_OPTIONS = [
  'Booking system',
  'Hospitality website',
  'Guest concierge chat',
  'Not sure yet',
] as const

export const PACKAGE_OPTIONS = [
  'Starter — A custom website for your property.',
  'Booking — Website plus a booking system.',
  'Complete — Booking, website, and a guest concierge chat.',
  "Let's talk first — I'm not sure yet.",
] as const

export const INITIAL_INQUIRY_DATA: InquiryData = {
  name: '',
  phone: '',
  email: '',
  services: [],
  package: '',
  message: '',
}

export function validateName(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Please enter your name.'
  if (trimmed.length < 2) return 'Please enter at least 2 characters.'
  return null
}

export function validatePhone(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Please enter a phone number.'
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) {
    return 'Phone number may only contain digits, spaces, +, parentheses, dots, or hyphens.'
  }
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) {
    return 'Please enter a valid Philippine or international phone number (7–15 digits).'
  }
  return null
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Please enter your email address.'
  const [localPart, domain] = trimmed.split('@')
  const emailPattern =
    /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,}$/i
  if (
    trimmed.length > 254 ||
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !domain ||
    !emailPattern.test(trimmed)
  ) {
    return 'Please enter a valid email address (e.g. you@example.com).'
  }
  return null
}

export function validateContact(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Please enter your phone number or email address.'
  const error = trimmed.includes('@') ? validateEmail(trimmed) : validatePhone(trimmed)
  return error ? 'Please enter a valid email address or phone number.' : null
}

export function validateServices(services: string[]): string | null {
  if (services.length === 0) return 'Please select at least one service.'
  return null
}

export function validatePackage(value: string): string | null {
  if (!value.trim()) return 'Please select a starting option.'
  return null
}

export function validateStep(step: InquiryStepNumber, data: InquiryData): string | null {
  switch (step) {
    case 1:
      return validateName(data.name)
    case 2:
      return validateContact(data.email || data.phone)
    case 3:
      return validateServices(data.services)
    case 4:
      return validatePackage(data.package)
    case 5:
      return null
  }
}