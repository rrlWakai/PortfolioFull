import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ArrowLeft, Award, Globe, Share2 } from 'lucide-react'
import { socialsData } from '../../data/socials'
import { certificates, type Certificate } from '../../data/certificates'
import portrait from '../../assets/images/hero-portrait.png'
import { useReducedMotion } from '../../lib/motion'
import { getCredentialUrl } from '../../lib/certificateLinks'
import { CertificateCard } from './CertificateCard'
import { CertificateViewer } from './CertificateViewer'

type CertificationsPageProps = {
  onNavigateHome: () => void
}

const profileLinks = [
  ...socialsData
    .filter((item) => item.id === 'linkedin' || item.id === 'github')
    .map(({ id, label, href, icon }) => ({ id, label, href, icon })),
  { id: 'portfolio', label: 'Portfolio Website', href: '/', icon: Globe },
].filter((link) => Boolean(link.href))

function handleInternalLink(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.currentTarget.target === '_blank'
  ) {
    return
  }
  event.preventDefault()
  navigate()
}

export const CertificationsPage = ({ onNavigateHome }: CertificationsPageProps) => {
  const reducedMotion = useReducedMotion()
  const [activeCertificate, setActiveCertificate] = useState<Certificate | null>(null)
  const [shareMessage, setShareMessage] = useState('')

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Public Certificates — Rhen-Rhen Lumbo'
    return () => {
      document.title = previousTitle
    }
  }, [])

  useEffect(() => {
    const hash = window.location.hash
    if (!hash.startsWith('#certificate-')) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const closeViewer = useCallback(() => setActiveCertificate(null), [])

  const shareUrl = async (title: string, url: string) => {
    setShareMessage('')
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url })
        setShareMessage('Share options opened.')
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setShareMessage('Unable to share this link right now.')
      }
      return
    }

    if (!navigator.clipboard?.writeText) {
      setShareMessage('Sharing and clipboard access are unavailable in this browser.')
      return
    }

    try {
      await navigator.clipboard.writeText(url)
      setShareMessage('Link copied to clipboard.')
    } catch {
      setShareMessage('Could not copy the link. Check your browser clipboard permissions.')
    }
  }

  const handleProfileShare = () => {
    const url = new URL(window.location.href)
    url.hash = ''
    void shareUrl('Rhen-Rhen A. Lumbo — Public Certificates', url.toString())
  }

  const handleCertificateShare = (certificate: Certificate) => {
    const credentialUrl = getCredentialUrl(certificate.credentialUrl)
    if (certificate.credentialUrl && !credentialUrl) {
      setShareMessage('This credential URL is invalid. Add a valid link before sharing.')
      return
    }
    const url =
      credentialUrl ??
      `${window.location.href.split('#')[0]}#certificate-${encodeURIComponent(certificate.id)}`
    void shareUrl(certificate.title, url)
  }

  return (
    <main className="cert-page">
      <div className="cert-shell">
        <header className="cert-profile">
          <div className="cert-profile-main">
            <img className="cert-avatar" src={portrait} alt="Rhen-Rhen A. Lumbo" />
            <div className="cert-profile-copy">
              <h1>Rhen-Rhen A. Lumbo</h1>
              <p>Web Developer | BSIT Student | Building Digital Experiences</p>
              <nav className="cert-profile-links" aria-label="Professional links">
                {profileLinks.map(({ id, label, href, icon: Icon }) => (
                  <a
                    key={id}
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  >
                    <Icon size={15} aria-hidden={true} />
                    {label}
                  </a>
                ))}
              </nav>
            </div>
          </div>
          <button type="button" className="cert-share-profile" onClick={handleProfileShare}>
            <Share2 size={16} aria-hidden="true" />
            Share Profile
          </button>
        </header>

        <p className="cert-share-status" aria-live="polite">
          {shareMessage}
        </p>

        <section className="cert-intro" aria-labelledby="cert-page-title">
          <p className="cert-eyebrow">CREDENTIAL ARCHIVE</p>
          <h2 id="cert-page-title">Public Certificates</h2>
          <p>
            A collection of professional certifications, technical training, and learning achievements
            that reflect my continuous development in technology.
          </p>
        </section>

        {certificates.length > 0 ? (
          <div className="cert-grid" role="list" aria-label="Certificates">
            {certificates.map((certificate, index) => (
              <CertificateCard
                key={certificate.id}
                certificate={certificate}
                index={index}
                reducedMotion={reducedMotion}
                onView={setActiveCertificate}
                onShare={handleCertificateShare}
              />
            ))}
          </div>
        ) : (
          <section className="cert-empty" aria-label="No certificates added yet">
            <span className="cert-empty-icon" aria-hidden="true">
              <Award size={20} strokeWidth={1.5} />
            </span>
            <h3>Certificates will appear here</h3>
            <p>
              This archive is ready for verified credentials. Certificate details and previews will
              be added when they are available.
            </p>
          </section>
        )}

        <footer className="cert-footer">
          <a
            href="/"
            onClick={(event) => handleInternalLink(event, onNavigateHome)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Return to portfolio
          </a>
        </footer>
      </div>

      <AnimatePresence>
        {activeCertificate && (
          <CertificateViewer
            key={activeCertificate.id}
            certificate={activeCertificate}
            onClose={closeViewer}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
