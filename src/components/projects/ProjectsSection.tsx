import { useState, useEffect, useRef, useCallback, CSSProperties } from 'react'
import { CursorArrow } from '../ui/FakeCursor'
import { projects, CAL_HIGHLIGHTS, type Project } from '../../data/projects'
import * as sfx from '../../lib/sfx'

const CAL_COUNT = 35

function ProjectVisual({ project }: { project: Project }) {
  const visualClass =
    project.visual === 'arch'
      ? 'v-arch'
      : project.visual === 'cal'
        ? 'v-cal'
        : project.visual === 'enso'
          ? 'v-enso'
          : 'v-grid'

  if (project.visual === 'cal') {
    return (
      <div className={`vis ${visualClass}`}>
        {Array.from({ length: CAL_COUNT }, (_, i) => (
          <span key={i} className={CAL_HIGHLIGHTS.includes(i) ? 'x' : undefined} />
        ))}
      </div>
    )
  }
  if (project.visual === 'enso') {
    return (
      <div className={`vis ${visualClass}`}>
        <em>Ask the concierge</em>
      </div>
    )
  }
  if (project.visual === 'grid') {
    return (
      <div className={`vis ${visualClass}`}>
        <span />
        <span />
        <span />
        <span />
      </div>
    )
  }
  return <div className={`vis ${visualClass}`} />
}

function ProjectPreview({ project }: { project: Project }) {
  const style = {
    '--bg': project.theme.bg,
    '--fg': project.theme.fg,
    '--ac': project.theme.ac,
    fontFamily: project.theme.font,
  } as CSSProperties
  return (
    <div className="pg" style={style}>
      <nav>
        <b>{project.brand}</b>
        {project.nav.map((n) => (
          <span key={n}>{n}</span>
        ))}
        <u>{project.cta}</u>
      </nav>
      <div className="hero">
        <div>
          <h4>{project.heading}</h4>
          <p>{project.sub}</p>
          <u className="btn">{project.cta}</u>
        </div>
        <ProjectVisual project={project} />
      </div>
      <div className="cards">
        {project.cards.map(([title, desc]) => (
          <div key={title}>
            <b>{title}</b>
            <p>{desc}</p>
          </div>
        ))}
      </div>
      <footer>{project.brand}</footer>
    </div>
  )
}

export const ProjectsSection = () => {
  const [current, setCurrent] = useState(0)
  const [opened, setOpened] = useState(false)
  const [screenOn, setScreenOn] = useState(false)
  const [booted, setBooted] = useState(false)
  const [autoDemo, setAutoDemo] = useState(true)
  const [typedUrl, setTypedUrl] = useState('')
  const [progressWidth, setProgressWidth] = useState(0)
  const [progressOpacity, setProgressOpacity] = useState(0)
  const [viewOpacity, setViewOpacity] = useState(0)
  const [viewIn, setViewIn] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)
  const laptopRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const urlRef = useRef<HTMLDivElement>(null)
  const progRef = useRef<HTMLDivElement>(null)
  const curRef = useRef<HTMLDivElement>(null)
  const screenRef = useRef<HTMLDivElement>(null)
  const btnsRef = useRef<HTMLButtonElement[]>([])

  const typerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const demoTRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const swapRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const startedRef = useRef(false)

  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const stopAutoDemo = useCallback(() => {
    setAutoDemo(false)
    if (demoTRef.current) clearTimeout(demoTRef.current)
    if (curRef.current) curRef.current.style.opacity = '0'
  }, [])

  const setTab = useCallback(
    (index: number) => {
      if (index === current && booted) {
        // allow forced? We'll handle force separately; here just guard equal
      }
      // Stop auto demo on any interaction path; setTab may be called from demo itself,
      // but demo controls autoDemo separately. To avoid stopping during demo, check.
      // We'll stop only when not in auto flow; simpler: always stop is wrong for demo.
      // Instead, demo calls setTab after marking; we handle by not stopping here.
      // Manual calls stop before. So setTab itself does not stop autoDemo.
      const p = projects[index]
      setCurrent(index)
      sfx.swap()

      if (typerRef.current) clearInterval(typerRef.current)

      const txt = p.address
      if (reduceMotion) {
        setTypedUrl(txt)
      } else {
        setTypedUrl('')
        let k = 0
        typerRef.current = setInterval(() => {
          setTypedUrl(txt.slice(0, ++k))
          sfx.tick()
          if (k >= txt.length && typerRef.current) {
            clearInterval(typerRef.current)
          }
        }, 24)
      }

      setProgressWidth(0)
      setProgressOpacity(1)
      progRef.current?.style.setProperty('transition', 'none')
      progRef.current?.style.setProperty('width', '0')

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          progRef.current?.style.setProperty('transition', 'width .75s cubic-bezier(.3,.7,.2,1)')
          setProgressWidth(100)
          setTimeout(() => setProgressOpacity(0), 850)
        })
      })

      setViewIn(false)
      setViewOpacity(reduceMotion ? 1 : 0)
      if (swapRef.current) clearTimeout(swapRef.current)
      swapRef.current = setTimeout(() => {
        viewRef.current?.scrollTo(0, 0)
        setViewIn(true)
        setViewOpacity(1)
      }, reduceMotion ? 0 : 350)
    },
    [current, booted, reduceMotion]
  )

  // Manual tab selection wrapper that stops auto demo
  const selectTab = useCallback(
    (index: number) => {
      stopAutoDemo()
      setTab(index)
    },
    [stopAutoDemo, setTab]
  )

  const moveCursor = useCallback((el: HTMLElement) => {
    if (!curRef.current || !screenRef.current) return
    const s = screenRef.current.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    curRef.current.style.transform = `translate(${r.left - s.left + r.width * 0.55}px,${r.top - s.top + r.height * 0.55}px)`
    sfx.whoosh(700, 0.6)
  }, [])

  const demo = useCallback(() => {
    if (!autoDemo) return
    const order = [1, 2, 3, 0]
    let k = 0

    if (curRef.current && screenRef.current) {
      const s = screenRef.current.getBoundingClientRect()
      curRef.current.style.transition = 'none'
      curRef.current.style.transform = `translate(${s.width * 0.6}px,${s.height * 0.7}px)`
      void curRef.current.offsetWidth
      curRef.current.style.transition = ''
      curRef.current.style.opacity = '1'
    }

    const step = () => {
      if (!autoDemo) return
      const btn = btnsRef.current[order[k]]
      if (btn) moveCursor(btn)

      demoTRef.current = setTimeout(() => {
        if (!autoDemo) return
        if (curRef.current) {
          curRef.current.classList.add('k')
          sfx.click()
          setTimeout(() => curRef.current?.classList.remove('k'), 160)
        }
        setTab(order[k])
        k++
        if (k < order.length) {
          demoTRef.current = setTimeout(step, 3600)
        } else {
          demoTRef.current = setTimeout(() => {
            if (curRef.current) curRef.current.style.opacity = '0'
          }, 1800)
        }
      }, 1100)
    }

    step()
  }, [autoDemo, moveCursor, setTab])

  const start = useCallback(() => {
    if (startedRef.current) return
    startedRef.current = true
    if (laptopRef.current) laptopRef.current.classList.add('pj-open')
    setOpened(true)

    const lag = reduceMotion ? 0 : 1700
    setTimeout(() => {
      if (laptopRef.current) laptopRef.current.classList.add('pj-on')
      setScreenOn(true)
      setBooted(true)
      setTab(0)
      if (!reduceMotion) {
        demoTRef.current = setTimeout(demo, 2600)
      } else {
        setAutoDemo(false)
      }
    }, lag)
  }, [reduceMotion, demo, setTab])

  // Intersection observer for starting laptop
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      start()
      return
    }
    const io = new IntersectionObserver(
      (entries, obs) => {
        if (entries[0].isIntersecting) {
          start()
          obs.disconnect()
        }
      },
      { threshold: 0.35 }
    )
    io.observe(stage)
    return () => io.disconnect()
  }, [start])

  // Stop auto demo on laptop interactions
  useEffect(() => {
    const lap = laptopRef.current
    if (!lap) return
    const events = ['pointerenter', 'pointerdown', 'focusin', 'touchstart', 'wheel']
    const handler = () => stopAutoDemo()
    events.forEach((ev) => lap.addEventListener(ev, handler, { passive: true }))
    return () => {
      events.forEach((ev) => lap.removeEventListener(ev, handler))
      if (typerRef.current) clearInterval(typerRef.current)
      if (demoTRef.current) clearTimeout(demoTRef.current)
      if (swapRef.current) clearTimeout(swapRef.current)
    }
  }, [stopAutoDemo])

  // Keyboard handling for tabs is inline.

  const project = projects[current]

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    const n = (current + d + projects.length) % projects.length
    stopAutoDemo()
    selectTab(n)
    btnsRef.current[n]?.focus()
    e.preventDefault()
  }

  const laptopClass = `pj-laptop${opened ? ' pj-open' : ''}${screenOn ? ' pj-on' : ''}`

  return (
    <section className="wrap pj" id="projects">
      <header>
        <h2>Projects</h2>
        <p>Four booking and commerce builds. Click through the tabs and scroll the screen like you would on a real machine.</p>
      </header>
      <div className="pj-stage" id="pjStage" ref={stageRef}>
        <div className={laptopClass} id="pjLaptop" ref={laptopRef}>
          <div className="pj-lid">
            <div className="pj-notch">
              <i />
            </div>
            <div className="pj-screen" id="pjScreen" ref={screenRef}>
              <div className="pj-mb" />
              <div className="pj-tabs" id="pjTabs" role="tablist" aria-label="Projects">
                {projects.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    ref={(el) => {
                      if (el) btnsRef.current[i] = el
                    }}
                    onClick={() => selectTab(i)}
                    onKeyDown={onKeyDown}
                    aria-selected={i === current}
                    tabIndex={i === current ? 0 : -1}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              <div className="pj-bar">
                <div className="pj-url" id="pjUrl" ref={urlRef}>
                  {typedUrl}
                </div>
                <div
                  className="pj-prog"
                  id="pjProg"
                  ref={progRef}
                  style={{ width: `${progressWidth}%`, opacity: progressOpacity }}
                />
              </div>
              <div
                className={`pj-view${viewIn ? ' in' : ''}`}
                id="pjView"
                ref={viewRef}
                role="tabpanel"
                tabIndex={0}
                aria-label="Project preview"
                style={{ opacity: viewOpacity }}
              >
                <ProjectPreview project={project} />
              </div>
              <div className="pj-cur" id="pjCur" ref={curRef} aria-hidden="true">
                <CursorArrow />
              </div>
            </div>
          </div>
          <div className="pj-deck" />
        </div>
        <div className="pj-info" aria-live="polite">
          <div>
            <h3>{project.name}</h3>
            <p>{project.description}</p>
          </div>
          <div>
            <ul>
              {project.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                Open live site
              </a>
            )}
            <a href={`/projects/${project.id}/`}>Read case study</a>
            <a href="/projects/">View all projects</a>
          </div>
        </div>
      </div>
    </section>
  )
}