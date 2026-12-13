import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { recognitionData, type RecognitionItem } from '../../data/techStack'

type CustomStyle = CSSProperties & Record<string, string | number>
type RecognitionSectionProps = {
  onNavigateToCertifications: () => void
}

function RecognitionLogo({ item }: { item: RecognitionItem }) {
  if (item.simpleIcon) {
    const Icon = item.simpleIcon
    return <Icon size={44} aria-hidden="true" />
  }
  return <>{item.name}</>
}

export const RecognitionSection = ({ onNavigateToCertifications }: RecognitionSectionProps) => {
  const [selected, setSelected] = useState(0)

  // Pointer light and 3D tilt are written as custom properties, so moving the
  // pointer does not rerender React.
  const aim = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--x', `${e.clientX - r.left}px`)
    el.style.setProperty('--y', `${e.clientY - r.top}px`)
    el.style.setProperty('--ry', `${(px - 0.5) * 16}deg`)
    el.style.setProperty('--rx', `${(0.5 - py) * 12}deg`)
  }

  const rest = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget
    el.style.setProperty('--x', '-400px')
    el.style.setProperty('--y', '-400px')
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <section className="wrap rc" id="recognition" aria-labelledby="rc-title">
      <header>
        <h2 id="rc-title">Recognition</h2>
        <p>Certificates earned along the way. Pick one to open it.</p>
      </header>
      <div className="rc-row" role="group" aria-label="Certificates">
        {recognitionData.map((item, i) => (
          <button
            key={item.name}
            type="button"
            className="rc-card"
            style={{ '--b': item.color } as CustomStyle}
            aria-pressed={i === selected}
            aria-label={item.name}
            onClick={() => setSelected(i)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              setSelected(i)
            }}
            onPointerMove={aim}
            onPointerLeave={rest}
          >
            <span className="rc-logo" aria-label={item.name}>
              <RecognitionLogo item={item} />
            </span>
            <span className="rc-sheet" aria-hidden="true">
              <i></i>
              <s></s>
              <s></s>
              <s></s>
              <em></em>
            </span>
            <span className="rc-bot">
              <p>{item.description}</p>
            </span>
          </button>
        ))}
      </div>
      <a
        className="rc-all-link"
        href="/certifications/"
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return
          }
          event.preventDefault()
          onNavigateToCertifications()
        }}
      >
        View All Certifications
        <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </section>
  )
}
