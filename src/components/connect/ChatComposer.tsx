import { useEffect, useRef } from 'react'
import { AlertCircle, ArrowUp, Check } from 'lucide-react'
import { PACKAGE_OPTIONS, SERVICE_OPTIONS } from './inquiryTypes'
import type { ChatStage, EditableField } from './chatTypes'

interface ChatComposerProps {
  stage: ChatStage
  isTyping: boolean
  textValue: string
  error: string | null
  selectedServices: string[]
  onTextChange: (value: string) => void
  onSubmitText: () => void
  onToggleService: (service: string) => void
  onConfirmServices: () => void
  onSelectPackage: (pkg: string) => void
  onSkipDetails: () => void
  onConfirmInquiry: () => void
  onRequestReviewEdit: () => void
  onPickEditField: (field: EditableField) => void
  onCancelEditPick: () => void
  onClose: () => void
}

export const ChatComposer = ({
  stage,
  isTyping,
  textValue,
  error,
  selectedServices,
  onTextChange,
  onSubmitText,
  onToggleService,
  onConfirmServices,
  onSelectPackage,
  onSkipDetails,
  onConfirmInquiry,
  onRequestReviewEdit,
  onPickEditField,
  onCancelEditPick,
  onClose,
}: ChatComposerProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isTyping) return
    const timer = window.setTimeout(() => {
      if (stage === 'name' || stage === 'phone' || stage === 'email') {
        inputRef.current?.focus()
      } else if (stage === 'details') {
        textareaRef.current?.focus()
      }
    }, 50)
    return () => window.clearTimeout(timer)
  }, [stage, isTyping])

  // Auto-grow textarea up to 140px
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [textValue, stage])

  if (stage === 'opening' || isTyping) {
    return (
      <div className="ch-composer ch-composer-quiet" aria-hidden="true">
        <span className="ch-composer-status">Preparing next question...</span>
      </div>
    )
  }

  if (stage === 'name' || stage === 'phone' || stage === 'email') {
    const placeholder =
      stage === 'name'
        ? 'Enter your name...'
        : stage === 'phone'
          ? '+63 9XX XXX XXXX'
          : 'you@example.com'

    const inputType = stage === 'email' ? 'email' : stage === 'phone' ? 'tel' : 'text'
    const autoComplete = stage === 'email' ? 'email' : stage === 'phone' ? 'tel' : 'name'
    const inputMode = stage === 'email' ? 'email' : stage === 'phone' ? 'tel' : 'text'
    const label =
      stage === 'name' ? 'Your name' : stage === 'phone' ? 'Phone number' : 'Email address'

    return (
      <div className="ch-composer">
        {error && (
          <p className="ch-error" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        <form
          className="ch-input-bar"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmitText()
          }}
        >
          <input
            ref={inputRef}
            type={inputType}
            autoComplete={autoComplete}
            inputMode={inputMode}
            aria-label={label}
            aria-invalid={Boolean(error)}
            className={`ch-input${error ? ' is-invalid' : ''}`}
            placeholder={placeholder}
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
          />
          <button
            type="submit"
            className="ch-send"
            aria-label="Send response"
            disabled={!textValue.trim()}
          >
            <ArrowUp size={17} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </form>
        <div className="ch-hint">Press Enter to send</div>
      </div>
    )
  }

  if (stage === 'services') {
    return (
      <div className="ch-composer ch-composer-replies">
        <div className="ch-chips" role="group" aria-label="Select services">
          {SERVICE_OPTIONS.map((service) => {
            const selected = selectedServices.includes(service)
            return (
              <button
                key={service}
                type="button"
                className={`ch-chip${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => onToggleService(service)}
              >
                <span className="ch-chip-check" aria-hidden="true">
                  {selected && <Check size={12} strokeWidth={2.5} />}
                </span>
                <span>{service}</span>
              </button>
            )
          })}
        </div>
        <div className="ch-reply-actions">
          <span className="ch-reply-count">
            {selectedServices.length === 0
              ? 'Select one or more'
              : `${selectedServices.length} selected`}
          </span>
          <button
            type="button"
            className="ch-reply-submit"
            disabled={selectedServices.length === 0}
            onClick={onConfirmServices}
          >
            <span>Send selection</span>
            <ArrowUp size={15} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      </div>
    )
  }

  if (stage === 'package') {
    return (
      <div className="ch-composer ch-composer-replies">
        <div className="ch-chips" role="group" aria-label="Select a starting package">
          {PACKAGE_OPTIONS.map((pkg) => (
            <button
              key={pkg}
              type="button"
              className="ch-chip ch-chip-single"
              onClick={() => onSelectPackage(pkg)}
            >
              <span>{pkg}</span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (stage === 'details') {
    return (
      <div className="ch-composer">
        <form
          className="ch-input-bar ch-input-bar-multi"
          onSubmit={(e) => {
            e.preventDefault()
            if (textValue.trim()) onSubmitText()
          }}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            maxLength={1000}
            aria-label="Additional project details"
            className="ch-textarea"
            placeholder="Tell me about your project..."
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (textValue.trim()) {
                  onSubmitText()
                }
              }
            }}
          />
          <button
            type="submit"
            className="ch-send"
            aria-label="Send project details"
            disabled={!textValue.trim()}
          >
            <ArrowUp size={17} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </form>
        <div className="ch-details-foot">
          <span className="ch-hint">Enter to send · Shift + Enter for new line</span>
          <button type="button" className="ch-skip" onClick={onSkipDetails}>
            Skip
          </button>
        </div>
      </div>
    )
  }

  if (stage === 'confirm') {
    return (
      <div className="ch-composer ch-composer-replies">
        <div className="ch-chips ch-chips-confirm">
          <button
            type="button"
            className="ch-chip ch-chip-primary"
            onClick={onConfirmInquiry}
          >
            Yes, complete inquiry.
          </button>
          <button
            type="button"
            className="ch-chip ch-chip-single"
            onClick={onRequestReviewEdit}
          >
            I want to review my details.
          </button>
        </div>
      </div>
    )
  }

  if (stage === 'editing_pick') {
    const fields: Array<{ id: EditableField; label: string }> = [
      { id: 'name', label: 'Name' },
      { id: 'phone', label: 'Phone' },
      { id: 'email', label: 'Email' },
      { id: 'services', label: 'Services' },
      { id: 'package', label: 'Package' },
      { id: 'details', label: 'Additional details' },
    ]
    return (
      <div className="ch-composer ch-composer-replies">
        <div className="ch-chips" role="group" aria-label="Choose a detail to update">
          {fields.map((f) => (
            <button
              key={f.id}
              type="button"
              className="ch-chip ch-chip-single"
              onClick={() => onPickEditField(f.id)}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            className="ch-chip ch-chip-muted"
            onClick={onCancelEditPick}
          >
            Looks good, back to summary
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ch-composer ch-composer-done">
      <button type="button" className="ch-done-close" onClick={onClose}>
        Close conversation
      </button>
    </div>
  )
}

