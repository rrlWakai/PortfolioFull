import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { ExternalLink, FileText, X } from 'lucide-react'
import type { Certificate } from '../../data/certificates'
import { useReducedMotion } from '../../lib/motion'
import { getCredentialUrl } from '../../lib/certificateLinks'

type CertificateViewerProps = {
  certificate: Certificate
  onClose: () => void
}

export const CertificateViewer = ({ certificate, onClose }: CertificateViewerProps) => {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const reducedMotion = useReducedMotion()
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable?.length) {
        event.preventDefault()
        dialogRef.current?.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [onClose])

  const parsedDate = certificate.issueDate ? new Date(certificate.issueDate) : null
  const issueDate = certificate.issueDate
    ? parsedDate && !Number.isNaN(parsedDate.getTime())
      ? new Intl.DateTimeFormat(undefined, {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(parsedDate)
      : certificate.issueDate
    : null
  const credentialUrl = getCredentialUrl(certificate.credentialUrl)

  return createPortal(
    <motion.div
        className="cert-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.18 }}
        onMouseDown={(event) => {
          if (event.currentTarget === event.target) onClose()
        }}
      >
        <motion.div
          ref={dialogRef}
          className="cert-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-modal-title"
          tabIndex={-1}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }}
          transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <header className="cert-modal-header">
            <div>
              <h2 id="cert-modal-title">{certificate.title}</h2>
              <p>
                {certificate.issuer}
                {issueDate && <span> · Issued {issueDate}</span>}
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              className="cert-modal-close"
              aria-label="Close certificate viewer"
              onClick={onClose}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="cert-modal-document">
            {certificate.image && !imageFailed ? (
              <img
                src={certificate.image}
                alt={`${certificate.title} certificate`}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="cert-placeholder cert-modal-placeholder">
                <span className="cert-placeholder-icon" aria-hidden="true">
                  <FileText size={36} strokeWidth={1.4} />
                </span>
                <span>Certificate preview will be added</span>
              </div>
            )}
          </div>

          {credentialUrl && (
            <a
              className="cert-verify cert-modal-verify"
              href={credentialUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Verify Credential
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </motion.div>
      </motion.div>,
    document.body
  )
}
