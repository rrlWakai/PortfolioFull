import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import type { ChatMessage, EditableField } from './chatTypes'
import * as sfx from '../../lib/sfx'

interface ChatMessageListProps {
  messages: ChatMessage[]
  isTyping: boolean
  canEdit: boolean
  onEditField: (field: EditableField) => void
}

export const ChatMessageList = ({
  messages,
  isTyping,
  canEdit,
  onEditField,
}: ChatMessageListProps) => {
  const prefersReducedMotion = useReducedMotion()
  const scrollRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)
  const previousMessageCount = useRef(messages.length)

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    stickToBottomRef.current = distanceFromBottom < 96
  }

  useEffect(() => {
    if (!stickToBottomRef.current) return
    endRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'end',
    })
  }, [messages.length, isTyping, prefersReducedMotion])

  useEffect(() => {
    const previousCount = previousMessageCount.current
    previousMessageCount.current = messages.length
    if (messages.length <= previousCount) return
    const sender = messages[messages.length - 1]?.sender
    if (sender === 'assistant') sfx.msgIn()
    else if (sender === 'visitor') sfx.msgOut()
  }, [messages])

  useEffect(() => {
    if (!isTyping || prefersReducedMotion) return
    let index = 0
    sfx.think()
    const interval = window.setInterval(() => {
      sfx.dot(index)
      index = (index + 1) % 3
    }, 260)
    return () => window.clearInterval(interval)
  }, [isTyping, prefersReducedMotion])

  return (
    <div
      ref={scrollRef}
      className="ch-stream"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      onScroll={handleScroll}
    >
      <div className="ch-list">
        {messages.map((msg, idx) => {
          const prev = messages[idx - 1]
          const next = messages[idx + 1]
          const samePrev = prev?.sender === msg.sender
          const sameNext = next?.sender === msg.sender && !isTyping

          return (
            <motion.div
              key={msg.id}
              className={`ch-row ch-row-${msg.sender}${samePrev ? ' is-grouped' : ''}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
              }
            >
              {msg.kind === 'text' && (
                <div className={`ch-bubble ch-bubble-${msg.sender}`}>
                  <p className="ch-text">{msg.text}</p>
                </div>
              )}

              {msg.kind === 'notice' && (
                <div className="ch-bubble ch-bubble-notice" role="status">
                  <p className="ch-text">{msg.text}</p>
                </div>
              )}

              {msg.kind === 'summary' && (
                <div className="ch-bubble ch-bubble-assistant ch-bubble-summary">
                  <dl className="ch-sum-list">
                    <div className="ch-sum-item">
                      <dt>Name</dt>
                      <dd>{msg.data.name}</dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('name')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="ch-sum-item">
                      <dt>Phone</dt>
                      <dd>{msg.data.phone}</dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('phone')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="ch-sum-item">
                      <dt>Email</dt>
                      <dd>{msg.data.email}</dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('email')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="ch-sum-item">
                      <dt>Services</dt>
                      <dd>{msg.data.services.join(', ')}</dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('services')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="ch-sum-item">
                      <dt>Package</dt>
                      <dd>{msg.data.package}</dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('package')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="ch-sum-item">
                      <dt>Details</dt>
                      <dd className={!msg.data.message.trim() ? 'is-empty' : undefined}>
                        {msg.data.message.trim() || 'Nothing to add for now.'}
                      </dd>
                      {canEdit && (
                        <button
                          type="button"
                          className="ch-sum-edit"
                          onClick={() => onEditField('details')}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </dl>
                </div>
              )}

              {!sameNext && (
                <span className="ch-time" aria-hidden="true">
                  {msg.timestamp}
                </span>
              )}
            </motion.div>
          )
        })}

        {isTyping && (
          <motion.div
            className="ch-row ch-row-assistant"
            aria-hidden="true"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
          >
            <div className="ch-bubble ch-bubble-assistant ch-typing">
              <span className="ch-dot" />
              <span className="ch-dot" />
              <span className="ch-dot" />
            </div>
          </motion.div>
        )}

        <div ref={endRef} className="ch-end" />
      </div>
    </div>
  )
}

