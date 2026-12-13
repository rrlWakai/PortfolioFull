import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { useReducedMotion } from '../../lib/motion'

type CustomStyle = CSSProperties & Record<string, string | number>

interface Inclusion {
  title: string
  desc: string
}

const inclusions: Inclusion[] = [
  { title: 'Responsive layouts', desc: 'Right on every phone and desktop.' },
  { title: 'Deployed and live', desc: 'Hosted and connected to your domain.' },
  { title: 'Staff handover', desc: 'A written guide for the people who run the site.' },
  { title: 'Support after launch', desc: 'Fixes and updates as your seasons change.' }
]

export const ServicesSection = () => {
  const reduce = useReducedMotion()
  const plateRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const botRef = useRef<HTMLDivElement>(null)
  const timersRef = useRef<number[]>([])

  const [go, setGo] = useState(reduce)
  const [go2, setGo2] = useState(reduce)
  const [on, setOn] = useState<boolean[]>([reduce, reduce, reduce])

  useEffect(() => {
    if (reduce) {
      setGo(true)
      setGo2(true)
      setOn([true, true, true])
      return
    }
    const plate = plateRef.current
    const top = topRef.current
    const bot = botRef.current
    if (!plate || !top || !bot || !('IntersectionObserver' in window)) {
      setGo(true)
      setGo2(true)
      setOn([true, true, true])
      return
    }

    let t0 = 0
    const io1 = new IntersectionObserver((entries, obs) => {
      if (!entries[0].isIntersecting) return
      obs.disconnect()
      t0 = performance.now()
      setGo(true)
      ;[0, 280, 550].forEach((d, i) => {
        const id = window.setTimeout(() => {
          setOn((prev) => {
            const next = [...prev]
            next[i] = true
            return next
          })
        }, d + 900)
        timersRef.current.push(id)
      })
    }, { threshold: 0.3 })
    io1.observe(top)

    const io2 = new IntersectionObserver((entries, obs) => {
      if (!entries[0].isIntersecting) return
      obs.disconnect()
      const d = t0 ? Math.max(0, 1200 - (performance.now() - t0)) : 1200
      const id = window.setTimeout(() => setGo2(true), d)
      timersRef.current.push(id)
    }, { threshold: 0.35 })
    io2.observe(bot)

    return () => {
      io1.disconnect()
      io2.disconnect()
      timersRef.current.forEach((t) => window.clearTimeout(t))
      timersRef.current = []
    }
  }, [reduce])

  const aim = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty('--x', `${e.clientX - r.left}px`)
    el.style.setProperty('--y', `${e.clientY - r.top}px`)
  }

  const rest = (e: ReactPointerEvent<HTMLElement>) => {
    const el = e.currentTarget
    el.style.setProperty('--x', '-400px')
    el.style.setProperty('--y', '-400px')
  }

  const replay = (i: number) => {
    if (reduce) return
    setOn((prev) => {
      if (!prev[i]) return prev
      const next = [...prev]
      next[i] = false
      const id = window.requestAnimationFrame(() => {
        setOn((p2) => {
          const n2 = [...p2]
          n2[i] = true
          return n2
        })
      })
      timersRef.current.push(id as unknown as number)
      return next
    })
  }

  const calCells = Array.from({ length: 28 }, (_, i) => {
    const k = i - 10
    let cls = ''
    let style: CustomStyle = {}
    if (k >= 0 && k < 6) {
      cls = 'r'
      style = { '--k': k }
    } else if (i === 2 || i === 3 || i === 4 || i === 19 || i === 20) {
      cls = 'b'
    }
    return { i, cls, style }
  })

  return (
    <section className="wrap sv" id="services" aria-labelledby="sv-title">
      <header>
        <h2 id="sv-title">Services</h2>
        <p>Booking-first web work for small, independent resorts, villas, and hotels.</p>
      </header>
      <div
        className={`sv-plate${go ? ' sv-go' : ''}${go2 ? ' sv-go2' : ''}`}
        ref={plateRef}
      >
        <div className="sv-top" ref={topRef}>
          <article
            className={`sv-card${on[0] ? ' on' : ''}`}
            style={{ '--dy': '56px', '--dur': '1.1s', '--dl': '0s' } as CustomStyle}
            onPointerMove={aim}
            onPointerLeave={rest}
            onPointerEnter={() => replay(0)}
          >
            <div className="sv-vis">
              <div className="cal">
                {calCells.map((c) => (
                  <span key={c.i} className={c.cls} style={c.style} />
                ))}
              </div>
            </div>
            <h3>Booking systems</h3>
            <p>Reservations that run themselves, so your team isn’t juggling calendars.</p>
            <ul>
              <li>Live availability and held dates</li>
              <li>Online payments and SMS updates</li>
              <li>Two-way Airbnb calendar sync</li>
            </ul>
          </article>

          <article
            className={`sv-card${on[1] ? ' on' : ''}`}
            style={{ '--dy': '74px', '--dur': '1.3s', '--dl': '.28s' } as CustomStyle}
            onPointerMove={aim}
            onPointerLeave={rest}
            onPointerEnter={() => replay(1)}
          >
            <div className="sv-vis">
              <div className="wins" aria-hidden="true">
                <div className="win" style={{ '--o': 1 } as CustomStyle}>
                  <i></i><b></b><s></s><s></s>
                </div>
                <div className="win" style={{ '--o': 0 } as CustomStyle}>
                  <i></i><b></b><s></s><s></s>
                </div>
                <div className="win f" style={{ '--o': -1 } as CustomStyle}>
                  <i></i><b></b><s></s><s></s>
                </div>
              </div>
            </div>
            <h3>Resort and villa websites</h3>
            <p>Cinematic, fast sites that make guests want to stay.</p>
            <ul>
              <li>Custom design, never a template</li>
              <li>Rooms, rates, and galleries</li>
              <li>Clear enquiry and booking buttons</li>
            </ul>
          </article>

          <article
            className={`sv-card${on[2] ? ' on' : ''}`}
            style={{ '--dy': '92px', '--dur': '1.5s', '--dl': '.55s' } as CustomStyle}
            onPointerMove={aim}
            onPointerLeave={rest}
            onPointerEnter={() => replay(2)}
          >
            <div className="sv-vis">
              <div className="chat" aria-hidden="true">
                <div className="m g m1">Is the villa free in March?</div>
                <div className="slot">
                  <div className="m t">
                    <em></em><em></em><em></em>
                  </div>
                  <div className="m m3">Yes, 12 to 16 March is open.</div>
                </div>
              </div>
            </div>
            <h3>Guest concierge chat</h3>
            <p>An assistant that answers guest questions at any hour.</p>
            <ul>
              <li>Powered by Gemini</li>
              <li>Answers from your property details</li>
              <li>Sits on your site as a chat widget</li>
            </ul>
          </article>
        </div>
        <div className="sv-bot" ref={botRef}>
          <article className="sv-wide" onPointerMove={aim} onPointerLeave={rest}>
            <div>
              <h3>Included in every project</h3>
              <p>Whatever you hire me for, these come with it.</p>
            </div>
            <div className="sv-incs">
              {inclusions.map((inc, i) => (
                <div className="sv-inc" key={inc.title} style={{ '--k': i } as CustomStyle}>
                  <b>{inc.title}</b>
                  <span>{inc.desc}</span>
                  <i></i>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
      <p className="sv-more">
        <a href="/services/">See all services, including website redesigns</a>
      </p>
    </section>
  )
}
