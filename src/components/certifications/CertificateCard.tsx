import { useState } from 'react'
import { motion } from 'framer-motion'
import { Award, ExternalLink, FileText, Share2 } from 'lucide-react'
import type { Certificate } from '../../data/certificates'
import { getCredentialUrl } from '../../lib/certificateLinks'

type CertificateCardProps = {
  certificate: Certificate
  index: number
  reducedMotion: boolean
  onView: (certificate: Certificate) => void
  onShare: (certificate: Certificate) => void
}

function formatIssueDate(value?: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export const CertificateCard = ({
  certificate,
  index,
  reducedMotion,
  onView,
  onShare,
}: CertificateCardProps) => {
  const [imageFailed, setImageFailed] = useState(false)
  const issueDate = formatIssueDate(certificate.issueDate)
  const credentialUrl = getCredentialUrl(certificate.credentialUrl)

  return (
    <motion.article
      id={`certificate-${certificate.id}`}
      role="listitem"
      className="cert-card"
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.4, delay: Math.min(index * 0.055, 0.33), ease: [0.16, 1, 0.3, 1] }
      }
    >
      <div className="cert-preview">
        {certificate.image && !imageFailed ? (
          <img
            src={certificate.image}
            alt={`${certificate.title} certificate`}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="cert-placeholder">
            <span className="cert-placeholder-icon" aria-hidden="true">
              <FileText size={28} strokeWidth={1.4} />
            </span>
            <span>Certificate preview will be added</span>
          </div>
        )}
      </div>

      <div className="cert-card-info">
        {certificate.category && <p className="cert-category">{certificate.category}</p>}
        <h3>{certificate.title}</h3>
        <p className="cert-meta">
          {certificate.issuer}
          {issueDate && (
            <>
              <span aria-hidden="true"> · </span>
              <span>Issued {issueDate}</span>
            </>
          )}
        </p>
        {certificate.credentialId && (
          <p className="cert-id">Credential ID: {certificate.credentialId}</p>
        )}
      </div>

      <div className="cert-actions">
        <button type="button" className="cert-action cert-action-primary" onClick={() => onView(certificate)}>
          <Award size={16} aria-hidden="true" />
          View Certificate
        </button>
        <button type="button" className="cert-action" onClick={() => onShare(certificate)}>
          <Share2 size={16} aria-hidden="true" />
          Share
        </button>
      </div>

      {credentialUrl && (
        <a
          className="cert-verify"
          href={credentialUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Verify Credential
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      )}
    </motion.article>
  )
}
