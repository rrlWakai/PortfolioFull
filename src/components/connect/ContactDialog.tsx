import { useCallback, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { ChatMessageList } from './ChatMessageList'
import { ChatComposer } from './ChatComposer'
import {
  makeAssistantNotice,
  makeAssistantSummary,
  makeAssistantText,
  makeVisitorText,
  type ChatMessage,
  type ChatStage,
  type EditableField,
} from './chatTypes'
import {
  INITIAL_INQUIRY_DATA,
  validateEmail,
  validateName,
  validatePhone,
  type InquiryData,
} from './inquiryTypes'

interface ContactDialogProps {
  open: boolean
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export const ContactDialog = ({ open, onClose, returnFocusRef }: ContactDialogProps) => {
  const prefersReducedMotion = useReducedMotion()
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(false)
  const timersRef = useRef<number[]>([])
  const initializedOpenRef = useRef(false)

  const [data, setData] = useState<InquiryData>(INITIAL_INQUIRY_DATA)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [stage, setStage] = useState<ChatStage>('opening')
  const [isTyping, setIsTyping] = useState(false)
  const [textValue, setTextValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [returnToSummary, setReturnToSummary] = useState(false)

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) {
      window.clearTimeout(t)
    }
    timersRef.current = []
  }, [])

  const scheduleAssistantReply = useCallback(
    (delayMs: number, fn: () => void) => {
      if (prefersReducedMotion) {
        fn()
        return
      }
      setIsTyping(true)
      const id = window.setTimeout(() => {
        setIsTyping(false)
        fn()
      }, delayMs)
      timersRef.current.push(id)
    },
    [prefersReducedMotion]
  )

  const resetConversation = useCallback(() => {
    clearTimers()
    initializedOpenRef.current = false
    setData(INITIAL_INQUIRY_DATA)
    setMessages([])
    setStage('opening')
    setIsTyping(false)
    setTextValue('')
    setError(null)
    setReturnToSummary(false)
  }, [clearTimers])

  // Start opening sequence when modal opens
  useEffect(() => {
    if (!open) {
      clearTimers()
      return
    }
    if (initializedOpenRef.current) return
    initializedOpenRef.current = true

    scheduleAssistantReply(320, () => {
      setMessages([
        makeAssistantText(
          "Hey! Thanks for stopping by. I'd love to hear about what you're planning to build."
        ),
        makeAssistantText(
          "Let's start with a few details so I can better understand your project."
        ),
        makeAssistantText('First, what should I call you?'),
      ])
      setStage('name')
    })

    return clearTimers
  }, [open, clearTimers, scheduleAssistantReply])

  // Body scroll lock & focus restoration
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prevOverflow
      }
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false
      returnFocusRef.current?.focus()
    }
  }, [open, returnFocusRef])

  const handleClose = useCallback(() => {
    if (stage === 'complete') {
      resetConversation()
    }
    onClose()
  }, [stage, resetConversation, onClose])

  // Escape key & Tab focus trap
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose()
        return
      }
      if (e.key !== 'Tab' || !dialogRef.current) return

      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusables.length === 0) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (e.shiftKey) {
        if (active === first || active === dialogRef.current) {
          e.preventDefault()
          last.focus()
        }
      } else if (active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, handleClose])

  const pushSummaryAfterUpdate = (updatedData: InquiryData, ackText?: string) => {
    setReturnToSummary(false)
    scheduleAssistantReply(320, () => {
      const nextMsgs: ChatMessage[] = []
      if (ackText) nextMsgs.push(makeAssistantText(ackText))
      nextMsgs.push(
        makeAssistantText("Here's your updated summary."),
        makeAssistantSummary(updatedData),
        makeAssistantText('Would you like to complete this inquiry?')
      )
      setMessages((prev) => [...prev, ...nextMsgs])
      setStage('confirm')
    })
  }

  const handleTextChange = (val: string) => {
    setTextValue(val)
    if (error) {
      if (stage === 'name' && !validateName(val)) setError(null)
      if (stage === 'phone' && !validatePhone(val)) setError(null)
      if (stage === 'email' && !validateEmail(val)) setError(null)
    }
  }

  const handleSubmitText = () => {
    if (isTyping) return
    const trimmed = textValue.trim()

    if (stage === 'name') {
      const err = validateName(trimmed)
      if (err) {
        setError(err)
        return
      }
      const nextData = { ...data, name: trimmed }
      setData(nextData)
      setTextValue('')
      setError(null)
      setMessages((prev) => [...prev, makeVisitorText(trimmed)])

      if (returnToSummary) {
        pushSummaryAfterUpdate(nextData, `Got it, ${trimmed}.`)
      } else {
        scheduleAssistantReply(360, () => {
          setMessages((prev) => [
            ...prev,
            makeAssistantText(`Nice to meet you, ${trimmed}!`),
            makeAssistantText("What's the best number to reach you?"),
          ])
          setStage('phone')
        })
      }
      return
    }

    if (stage === 'phone') {
      const err = validatePhone(trimmed)
      if (err) {
        setError(err)
        return
      }
      const nextData = { ...data, phone: trimmed }
      setData(nextData)
      setTextValue('')
      setError(null)
      setMessages((prev) => [...prev, makeVisitorText(trimmed)])

      if (returnToSummary) {
        pushSummaryAfterUpdate(nextData)
      } else {
        scheduleAssistantReply(360, () => {
          setMessages((prev) => [
            ...prev,
            makeAssistantText("And what's your email address?"),
          ])
          setStage('email')
        })
      }
      return
    }

    if (stage === 'email') {
      const err = validateEmail(trimmed)
      if (err) {
        setError(err)
        return
      }
      const nextData = { ...data, email: trimmed }
      setData(nextData)
      setTextValue('')
      setError(null)
      setMessages((prev) => [...prev, makeVisitorText(trimmed)])

      if (returnToSummary) {
        pushSummaryAfterUpdate(nextData)
      } else {
        scheduleAssistantReply(380, () => {
          setMessages((prev) => [
            ...prev,
            makeAssistantText("Great! Now let's talk about the project itself."),
            makeAssistantText('What kind of website or application are you looking to build?'),
            makeAssistantText('You can select more than one if needed.'),
          ])
          setStage('services')
        })
      }
      return
    }

    if (stage === 'details') {
      if (!trimmed) return
      const nextData = { ...data, message: trimmed }
      setData(nextData)
      setTextValue('')
      setError(null)
      setMessages((prev) => [...prev, makeVisitorText(trimmed)])

      if (returnToSummary) {
        pushSummaryAfterUpdate(nextData)
      } else {
        scheduleAssistantReply(380, () => {
          setMessages((prev) => [
            ...prev,
            makeAssistantText("Before we wrap up, let's make sure everything is correct."),
            makeAssistantText("Here's a quick summary of what you've shared."),
            makeAssistantSummary(nextData),
            makeAssistantText('Would you like to complete this inquiry?'),
          ])
          setStage('confirm')
        })
      }
    }
  }

  const handleToggleService = (service: string) => {
    setData((prev) => {
      const exists = prev.services.includes(service)
      return {
        ...prev,
        services: exists
          ? prev.services.filter((s) => s !== service)
          : [...prev.services, service],
      }
    })
  }

  const handleConfirmServices = () => {
    if (isTyping || data.services.length === 0) return
    const summaryText = data.services.join(', ')
    setMessages((prev) => [...prev, makeVisitorText(summaryText)])

    if (returnToSummary) {
      pushSummaryAfterUpdate(data)
    } else {
      scheduleAssistantReply(380, () => {
        setMessages((prev) => [
          ...prev,
          makeAssistantText('Got it! That gives me a better idea of what you’re looking for.'),
          makeAssistantText('How would you like to start?'),
        ])
        setStage('package')
      })
    }
  }

  const handleSelectPackage = (pkg: string) => {
    if (isTyping) return
    const nextData = { ...data, package: pkg }
    setData(nextData)
    setMessages((prev) => [...prev, makeVisitorText(pkg)])

    if (returnToSummary) {
      pushSummaryAfterUpdate(nextData)
    } else {
      scheduleAssistantReply(380, () => {
        setMessages((prev) => [
          ...prev,
          makeAssistantText(
            'Thanks! That helps me understand the possible scope of your project.'
          ),
          makeAssistantText("Is there anything else you'd like me to know?"),
          makeAssistantText(
            'You can share your ideas, goals, preferred features, or any specific requirements.'
          ),
        ])
        setStage('details')
      })
    }
  }

  const handleSkipDetails = () => {
    if (isTyping) return
    const nextData = { ...data, message: '' }
    setData(nextData)
    setTextValue('')
    setMessages((prev) => [...prev, makeVisitorText('Nothing to add for now.')])

    if (returnToSummary) {
      pushSummaryAfterUpdate(nextData)
    } else {
      scheduleAssistantReply(360, () => {
        setMessages((prev) => [
          ...prev,
          makeAssistantText("Before we wrap up, let's make sure everything is correct."),
          makeAssistantText("Here's a quick summary of what you've shared."),
          makeAssistantSummary(nextData),
          makeAssistantText('Would you like to complete this inquiry?'),
        ])
        setStage('confirm')
      })
    }
  }

  const handleConfirmInquiry = () => {
    if (isTyping) return
    setMessages((prev) => [...prev, makeVisitorText('Yes, complete inquiry.')])
    scheduleAssistantReply(340, () => {
      setMessages((prev) => [
        ...prev,
        makeAssistantText(`Thanks for reaching out, ${data.name}!`),
        makeAssistantText(
          'Your project inquiry is complete in this frontend preview. I appreciate you taking the time to share your ideas.'
        ),
        makeAssistantNotice(
          'This is currently a frontend-only experience. Your information has not been sent, emailed, or stored.'
        ),
      ])
      setStage('complete')
    })
  }

  const handleRequestReviewEdit = () => {
    if (isTyping) return
    setMessages((prev) => [...prev, makeVisitorText('I want to review my details.')])
    scheduleAssistantReply(280, () => {
      setMessages((prev) => [
        ...prev,
        makeAssistantText('Sure thing — which detail would you like to update?'),
      ])
      setStage('editing_pick')
    })
  }

  const handleEditField = (field: EditableField) => {
    if (isTyping) return
    setReturnToSummary(true)
    setError(null)

    const labelMap: Record<EditableField, string> = {
      name: 'Update my name',
      phone: 'Update my phone number',
      email: 'Update my email address',
      services: 'Update selected services',
      package: 'Update starting option',
      details: 'Update additional details',
    }
    const promptMap: Record<EditableField, string> = {
      name: 'Of course. What should I call you instead?',
      phone: "No problem. What's the updated phone number?",
      email: "Sure — what's the updated email address?",
      services: 'Which services should I note for your project?',
      package: 'How would you like to start?',
      details: 'Go ahead and share your updated project details.',
    }

    if (field === 'name') setTextValue(data.name)
    else if (field === 'phone') setTextValue(data.phone)
    else if (field === 'email') setTextValue(data.email)
    else if (field === 'details') setTextValue(data.message)
    else setTextValue('')

    setMessages((prev) => [...prev, makeVisitorText(labelMap[field])])
    scheduleAssistantReply(260, () => {
      setMessages((prev) => [...prev, makeAssistantText(promptMap[field])])
      setStage(field)
    })
  }

  const handleCancelEditPick = () => {
    if (isTyping) return
    setMessages((prev) => [...prev, makeVisitorText('Looks good, back to summary.')])
    scheduleAssistantReply(240, () => {
      setMessages((prev) => [
        ...prev,
        makeAssistantText('Would you like to complete this inquiry?'),
      ])
      setStage('confirm')
    })
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="ch-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose()
          }}
        >
          <motion.div
            ref={dialogRef}
            className="ch-window"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.99 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
            }
          >
            {/* Header */}
            <header className="ch-head">
              <div className="ch-head-left">
                <span className="ch-monogram" aria-hidden="true">
                  RL
                </span>
                <div className="ch-head-meta">
                  <div className="ch-head-top">
                    <h2 id={titleId} className="ch-title">
                      PROJECT INQUIRY
                    </h2>
                    <span className="ch-status">
                      <i aria-hidden="true" />
                      Preview
                    </span>
                  </div>
                  <p className="ch-sub">Let&apos;s talk about your project</p>
                </div>
              </div>
              <button
                type="button"
                className="ch-close"
                aria-label="Close project inquiry chat"
                onClick={handleClose}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            {/* Conversation Stream */}
            <ChatMessageList
              messages={messages}
              isTyping={isTyping}
              canEdit={!isTyping && stage !== 'complete' && stage !== 'opening'}
              onEditField={handleEditField}
            />

            {/* Contextual Composer */}
            <ChatComposer
              stage={stage}
              isTyping={isTyping}
              textValue={textValue}
              error={error}
              selectedServices={data.services}
              onTextChange={handleTextChange}
              onSubmitText={handleSubmitText}
              onToggleService={handleToggleService}
              onConfirmServices={handleConfirmServices}
              onSelectPackage={handleSelectPackage}
              onSkipDetails={handleSkipDetails}
              onConfirmInquiry={handleConfirmInquiry}
              onRequestReviewEdit={handleRequestReviewEdit}
              onPickEditField={handleEditField}
              onCancelEditPick={handleCancelEditPick}
              onClose={handleClose}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
