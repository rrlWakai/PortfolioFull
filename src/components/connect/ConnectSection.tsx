import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { socialsData } from '../../data/socials'
import { ContactDialog } from './ContactDialog'
import { CursorArrow } from '../ui/FakeCursor'

let hasWarnedMissingHrefs = false

const HEADLINE = 'Connect'
const visibleSocials = socialsData.filter((s) => Boolean(s.href))

export const ConnectSection = () => {
  const cardRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLButtonElement>(null)
  const guidanceCompletedRef = useRef(false)
  const cardInView = useInView(cardRef, { once: true, amount: 0.25 })
  const prefersReducedMotion = useReducedMotion()
  const [beamPlayed, setBeamPlayed] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [guidanceRequested, setGuidanceRequested] = useState(false)
  const [guidanceVisible, setGuidanceVisible] = useState(false)
  const [guidanceHighlighted, setGuidanceHighlighted] = useState(false)
  const [guidancePressed, setGuidancePressed] = useState(false)
  const [cursorVisible, setCursorVisible] = useState(false)
  const [cursorPhase, setCursorPhase] = useState<'hidden' | 'appear' | 'move' | 'press' | 'fade'>('hidden')
  const [cursorPoint, setCursorPoint] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('connectGuide') !== '1') return
    url.searchParams.delete('connectGuide')
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    )
    setGuidanceRequested(true)
  }, [])

  useEffect(() => {
    if (cardInView && !prefersReducedMotion && !beamPlayed) {
      setBeamPlayed(true)
    }
  }, [cardInView, prefersReducedMotion, beamPlayed])

  useEffect(() => {
    if (!guidanceRequested || !cardInView || guidanceCompletedRef.current) return

    const card = cardRef.current
    const cta = ctaRef.current
    if (!card || !cta) return

    const getTarget = () => {
      const cardRect = card.getBoundingClientRect()
      const ctaRect = cta.getBoundingClientRect()
      return {
        x: ctaRect.left + ctaRect.width / 2 - cardRect.left - 5,
        y: ctaRect.top + ctaRect.height / 2 - cardRect.top - 4,
        width: cardRect.width,
        height: cardRect.height,
      }
    }

    const finePointer = window.matchMedia('(pointer: fine) and (min-width: 700px)').matches
    if (prefersReducedMotion || !finePointer) {
      const timer = window.setTimeout(() => {
        guidanceCompletedRef.current = true
        setGuidanceHighlighted(true)
        setGuidanceVisible(true)
      }, 350)
      return () => window.clearTimeout(timer)
    }

    const target = getTarget()
    setCursorPoint({
      x: Math.max(12, Math.min(target.x - 104, target.width - 42)),
      y: Math.max(12, Math.min(target.y - 78, target.height - 44)),
    })
    setCursorVisible(true)
    setCursorPhase('appear')
    document.body.classList.add('cn-guidance-active')

    let hasMoved = false
    const timers: number[] = []
    const moveToCta = () => {
      const next = getTarget()
      setCursorPoint({ x: next.x, y: next.y })
    }
    const handleResize = () => {
      if (hasMoved) moveToCta()
    }
    window.addEventListener('resize', handleResize)

    timers.push(window.setTimeout(() => {
      hasMoved = true
      moveToCta()
      setCursorPhase('move')
    }, 420))
    timers.push(window.setTimeout(() => {
      setCursorPhase('press')
      setGuidancePressed(true)
      setGuidanceHighlighted(true)
    }, 1500))
    timers.push(window.setTimeout(() => {
      setGuidancePressed(false)
      setGuidanceVisible(true)
      setCursorPhase('fade')
    }, 1740))
    timers.push(window.setTimeout(() => {
      setCursorPhase('hidden')
      setGuidanceHighlighted(false)
      guidanceCompletedRef.current = true
      document.body.classList.remove('cn-guidance-active')
    }, 2260))

    return () => {
      timers.forEach(window.clearTimeout)
      window.removeEventListener('resize', handleResize)
      document.body.classList.remove('cn-guidance-active')
    }
  }, [guidanceRequested, cardInView, prefersReducedMotion])

  useEffect(() => {
    if (import.meta.env.DEV && !hasWarnedMissingHrefs) {
      const missing = socialsData.filter((s) => !s.href).map((s) => s.label)
      if (missing.length > 0) {
        hasWarnedMissingHrefs = true
        console.warn(`[ConnectSection] Social tiles missing href: ${missing.join(', ')}`)
      }
    }
  }, [])

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const card = cardRef.current
    if (!card) return
    const r = card.getBoundingClientRect()
    card.style.setProperty('--x', `${e.clientX - r.left}px`)
    card.style.setProperty('--y', `${e.clientY - r.top}px`)
  }

  const handleCardPointerLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.setProperty('--x', '-400px')
    card.style.setProperty('--y', '-400px')
  }

  const handleMagnetPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--cx', `${e.clientX - r.left}px`)
    el.style.setProperty('--cy', `${e.clientY - r.top}px`)
    const tx = (e.clientX - (r.left + r.width / 2)) * 0.22
    const ty = (e.clientY - (r.top + r.height / 2)) * 0.35
    el.style.translate = `${tx}px ${ty}px`
  }

  const handleMagnetPointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.translate = ''
  }

  return (
    <section className="wrap cn" id="connect">
      <div
        ref={cardRef}
        className={`cn-card${beamPlayed && !prefersReducedMotion ? ' cn-beam-on' : ''}`}
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
      >
        {!prefersReducedMotion && <span className="cn-beam" aria-hidden="true" />}

        <h2 className="cn-h" aria-label={HEADLINE}>
          {HEADLINE.split('').map((char, i) => (
            <span key={i} className="cn-char-mask" aria-hidden="true">
              <motion.span
                className="cn-char"
                initial={prefersReducedMotion ? false : { y: '105%' }}
                animate={cardInView || prefersReducedMotion ? { y: '0%' } : { y: '105%' }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.75,
                        delay: i * 0.045,
                        ease: [0.16, 1, 0.3, 1],
                      }
                }
              >
                {char}
              </motion.span>
            </span>
          ))}
        </h2>

        <motion.p
          className="cn-p"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={cardInView || prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, delay: 0.25, ease: [0.16, 1, 0.3, 1] }
          }
        >
          Got a resort, villa, or hotel that needs a booking site? Send me a message and let’s talk it
          through.
        </motion.p>

        <motion.div
          className="cn-cta-wrap"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={cardInView || prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, delay: 0.36, ease: [0.16, 1, 0.3, 1] }
          }
        >
          <button
            ref={ctaRef}
            type="button"
            className={`cn-cta${guidanceHighlighted ? ' cn-cta-guided' : ''}${guidancePressed ? ' cn-cta-guided-press' : ''}`}
            onClick={() => setDialogOpen(true)}
            onPointerMove={handleMagnetPointerMove}
            onPointerLeave={handleMagnetPointerLeave}
          >
            <span className="cn-cta-label">Hire Me!</span>
            {guidancePressed && <span className="cn-guidance-ripple" aria-hidden="true" />}
          </button>
          {guidanceVisible && (
            <p className="cn-guidance-message" aria-live="polite">
              Ready to start a project? Let&apos;s work together.
            </p>
          )}
        </motion.div>

        <motion.ul
          className="cn-soc"
          aria-label="Social links"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={cardInView || prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.85, delay: 0.46, ease: [0.16, 1, 0.3, 1] }
          }
        >
          {visibleSocials.map((item) => {
            const Icon = item.icon
            const isWebLink = /^https?:\/\//i.test(item.href)
            const accessibleName = item.handle ? `${item.label}: ${item.handle}` : item.label
            return (
              <li key={item.id}>
                <a
                  href={item.href}
                  target={isWebLink ? '_blank' : undefined}
                  rel={isWebLink ? 'noopener noreferrer' : undefined}
                  aria-label={accessibleName}
                  title={accessibleName}
                  onPointerMove={handleMagnetPointerMove}
                  onPointerLeave={handleMagnetPointerLeave}
                >
                  <Icon size={20} className="cn-soc-icon" aria-hidden={true} />
                </a>
              </li>
            )
          })}
        </motion.ul>

        {cursorVisible && (
          <div
            className={`cn-guidance-cursor cn-guidance-cursor-${cursorPhase}`}
            style={{ transform: `translate3d(${cursorPoint.x}px, ${cursorPoint.y}px, 0)` }}
            aria-hidden="true"
          >
            <CursorArrow />
          </div>
        )}
      </div>

      <footer className="cn-foot">© 2026 Rhen-Rhen Lumbo</footer>

      <ContactDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        returnFocusRef={ctaRef}
      />
    </section>
  )
}

