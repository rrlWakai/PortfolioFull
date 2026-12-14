import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent
} from 'react'
import { techStackData, type TechItem } from '../../data/techStack'
import { useReducedMotion } from '../../lib/motion'
import { ArrowUpRight } from 'lucide-react'

type CustomStyle = CSSProperties & Record<string, string | number>
type TechStackSectionProps = {
  onNavigateToTechStack: () => void
}

// Flattened once: every tile carries its own group label.
const tiles = techStackData.flatMap((group) =>
  group.items.map((item) => ({ item, category: group.category }))
)

function TechIcon({ item }: { item: TechItem }) {
  if (item.icon === 'lucide' && item.lucideIcon) {
    const Icon = item.lucideIcon
    return <Icon aria-hidden="true" />
  }
  if (item.icon === 'simple' && item.simpleIcon) {
    const Icon = item.simpleIcon
    return <Icon aria-hidden="true" />
  }
  return null
}

export const TechStackSection = ({ onNavigateToTechStack }: TechStackSectionProps) => {
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const [scanning, setScanning] = useState(false)
  const reduce = useReducedMotion()

  const sectionRef = useRef<HTMLElement>(null)

  // Hover previews a tool; the click choice stays selected after the pointer leaves.
  const activeIndex = hovered ?? selected
  const active = tiles[activeIndex]

  useEffect(() => {
    if (reduce) {
      setScanning(false)
      return
    }
    const el = sectionRef.current
    if (!el || !('IntersectionObserver' in window)) return

    let timer = 0
    const observer = new IntersectionObserver(
      (entries, obs) => {
        if (!entries[0].isIntersecting) return
        obs.disconnect()
        setScanning(true)
        timer = window.setTimeout(() => setScanning(false), 900 + tiles.length * 90)
      },
      { threshold: 0.25 }
    )

    observer.observe(el)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [reduce])

  // Pointer light and 3D tilt are written as custom properties, so moving the
  // pointer does not rerender React.
  const aim = (e: ReactPointerEvent<HTMLButtonElement | HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--x', `${e.clientX - r.left}px`)
    el.style.setProperty('--y', `${e.clientY - r.top}px`)
    el.style.setProperty('--ry', `${(px - 0.5) * 36}deg`)
    el.style.setProperty('--rx', `${(0.5 - py) * 36}deg`)
  }

  const rest = (e: ReactPointerEvent<HTMLButtonElement | HTMLDivElement>) => {
    const el = e.currentTarget
    el.style.setProperty('--x', '-300px')
    el.style.setProperty('--y', '-300px')
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  if (!active) return null

  return (
    <section
      className="wrap tk"
      id="stack"
      ref={sectionRef}
      data-scan={scanning ? 'on' : 'off'}
      aria-labelledby="tk-title"
    >
      <header className="tk-head">
        <h2 className="tk-h2" id="tk-title">Tech-Stack</h2>
        <p>What I build with every day. Hover a tool to see what it does in my projects.</p>
      </header>

      <div className="tk-wrap">
        <div
          className="tk-read"
          style={{ '--b': active.item.color } as CustomStyle}
          aria-live="polite"
          onPointerMove={aim}
          onPointerLeave={rest}
        >
          <div className="tk-big" key={`logo-${activeIndex}`}>
            <TechIcon item={active.item} />
          </div>
          <div className="tk-txt" key={`text-${activeIndex}`}>
            <p className="tk-g">{active.category}</p>
            <h3 className="tk-n">{active.item.name}</h3>
            <p className="tk-d">{active.item.description}</p>
          </div>
        </div>

        <div className="tk-rows">
          {techStackData.map((group) => (
            <div className="tk-group" key={group.category}>
              <p className="tk-label">{group.category}</p>
              <div className="tk-row">
                {group.items.map((item) => {
                  const index = tiles.findIndex((t) => t.item === item)
                  return (
                    <button
                      key={item.name}
                      type="button"
                      className="tk-tile"
                      style={{ '--b': item.color, '--i': index } as CustomStyle}
                      aria-label={item.name}
                      aria-pressed={index === selected}
                      onPointerEnter={() => setHovered(index)}
                      onPointerMove={aim}
                      onPointerLeave={(e) => {
                        rest(e)
                        setHovered(null)
                      }}
                      onFocus={() => setHovered(index)}
                      onBlur={() => setHovered(null)}
                      onClick={() => setSelected(index)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return
                        e.preventDefault()
                        setSelected(index)
                      }}
                    >
                      <TechIcon item={item} />
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <a
        className="rc-all-link"
        href="/tech-stack/"
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) return
          event.preventDefault()
          onNavigateToTechStack()
        }}
      >
        View full stack
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </section>
  )
}
