import { useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import heroPortrait from '../../assets/images/hero-portrait.png'
import { galleryItems, type GalleryItem } from '../../data/gallery'

const NUMERALS: Record<GalleryItem['id'], string> = {
  A: '01',
  B: '02',
  C: '03',
  D: '04',
  E: '05',
  F: '06',
  G: '07',
}

const STAGGER: Record<GalleryItem['id'], number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
  G: 6,
}

function deliveryUrl(base: string, width: number): string {
  return `${base}?auto=format&fit=crop&q=75&w=${width}`
}

function srcSet(base: string): string {
  return [480, 800, 1200, 1600].map((w) => `${deliveryUrl(base, w)} ${w}w`).join(', ')
}

const TILE_SIZES: Record<GalleryItem['id'], string> = {
  A: '(min-width: 761px) 25vw, 46vw',
  B: '(min-width: 761px) 50vw, 92vw',
  C: '(min-width: 761px) 25vw, 46vw',
  D: '(min-width: 761px) 33vw, 46vw',
  E: '(min-width: 761px) 42vw, 92vw',
  F: '(min-width: 761px) 42vw, 46vw',
  G: '(min-width: 761px) 25vw, 46vw',
}

export const GallerySection = () => {
  const headerRef = useRef<HTMLElement>(null)
  const headerInView = useInView(headerRef, { once: true, amount: 0.2 })
  const prefersReducedMotion = useReducedMotion()

  const [openId, setOpenId] = useState<GalleryItem['id'] | null>(null)
  const [erroredIds, setErroredIds] = useState<Partial<Record<GalleryItem['id'], boolean>>>({})
  const lastPointerTouchRef = useRef(false)

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    lastPointerTouchRef.current = e.pointerType === 'touch'
  }

  const handleClick = (id: GalleryItem['id']) => {
    const isTouch =
      lastPointerTouchRef.current ||
      (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches)
    if (!isTouch) return
    setOpenId((prev) => (prev === id ? null : id))
  }

  const handleError = (id: GalleryItem['id']) => {
    setErroredIds((prev) => ({ ...prev, [id]: true }))
  }

  return (
    <section className="wrap gl" id="gallery">
      <header ref={headerRef}>
        <h2>
          <span className={`gl-title${headerInView || prefersReducedMotion ? ' in' : ''}`}>
            Gallery
          </span>
        </h2>
        <p>Frames from projects and places. Hover a frame to reveal it.</p>
      </header>

      <div className="gl-grid">
        {galleryItems.map((g) => {
          const id = g.id
          const isOpen = openId === id
          const hasError = Boolean(erroredIds[id])
          const numeral = NUMERALS[id]
          const orderIndex = STAGGER[id]
          const imgSrc =
            id === 'D'
              ? heroPortrait
              : g.src
                ? deliveryUrl(g.src, 1200)
                : undefined
          const imgSrcSet = id !== 'D' && g.src ? srcSet(g.src) : undefined

          return (
            <motion.figure
              key={id}
              tabIndex={0}
              data-tile={id}
              className={`gl-tile gl-${id.toLowerCase()} ${g.fallbackClass}${isOpen ? ' open' : ''}`}
              aria-label={g.label}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 26 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 1.1, delay: orderIndex * 0.09, ease: [0.16, 1, 0.3, 1] }
              }
              onPointerDown={handlePointerDown}
              onClick={() => handleClick(id)}
            >
              {imgSrc && !hasError && (
                <img
                  className="gl-img"
                  src={imgSrc}
                  srcSet={imgSrcSet}
                  sizes={TILE_SIZES[id]}
                  alt={g.alt}
                  width={g.width}
                  height={g.height}
                  loading="lazy"
                  decoding="async"
                  style={g.objectPosition ? { objectPosition: g.objectPosition } : undefined}
                  onError={() => handleError(id)}
                />
              )}
              <span className="gl-grad" aria-hidden="true" />
              <span className="gl-cover a" aria-hidden="true" />
              <span className="gl-cover b" aria-hidden="true" />
              <span className="gl-num" aria-hidden="true">
                {numeral}
              </span>
              <figcaption className="gl-cap">{g.label}</figcaption>
            </motion.figure>
          )
        })}
      </div>
    </section>
  )
}