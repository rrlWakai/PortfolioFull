import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/motion'

const ABOUT_TEXT =
  "I'm Rhen Lumbo, a freelance web developer in the Philippines and a student at Laguna State Polytechnic University. I build booking systems and websites for resorts, villas, and hotels, so small independent properties can take reservations directly on their own site. Every project starts with how your guests actually book."

type IntroState = 'idle' | 'cursor' | 'click' | 'dots' | 'typing' | 'live'

export const AboutSection = () => {
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const paraRef = useRef<HTMLParagraphElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([])

  const [state, setState] = useState<IntroState>('idle')
  const [dots, setDots] = useState(0)
  const [dotSeq, setDotSeq] = useState(0)
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (reduce) {
      setState('live')
      setDots(3)
      setTyped(ABOUT_TEXT)
      return
    }
    if (!sectionRef.current || !paraRef.current) return

    const words = ABOUT_TEXT.split(/\s+/)
    paraRef.current.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ')

    const ws = Array.from(paraRef.current.children) as Array<HTMLElement & { _v?: number }>
    let cur = 0
    let run = false

    const tick = () => {
      const p = paraRef.current
      const sec = sectionRef.current
      if (!p || !sec) return
      const r = sec.getBoundingClientRect()
      const total = sec.offsetHeight - window.innerHeight
      const t = Math.max(0, Math.min(1, -r.top / Math.max(1, total)))
      const tgt = Math.max(0, Math.min(1, (t - 0.06) / 0.8))
      cur += (tgt - cur) * 0.14
      if (Math.abs(tgt - cur) < 0.0004) cur = tgt
      ws.forEach((w, i) => {
        const v = Math.max(0, Math.min(1, cur * ws.length - i))
        if (w._v !== v) {
          w._v = v
          w.style.setProperty('--p', v.toFixed(3))
        }
      })
      if (cur !== tgt) {
        requestAnimationFrame(tick)
      } else {
        run = false
      }
    }

    const onScroll = () => {
      if (!run) {
        run = true
        requestAnimationFrame(tick)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    tick()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduce])

  useEffect(() => {
    if (state !== 'idle') return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const wait = (ms: number) =>
      new Promise<void>((r) => {
        const h = window.setTimeout(() => {
          timer = null
          r()
        }, ms)
        timer = h as unknown as ReturnType<typeof setTimeout>
      })

    const start = async () => {
      setState('cursor')
      await wait(1000)
      if (cancelled) return
      setState('click')
      await wait(240)
      if (cancelled) return
      setState('dots')
      setDots(3)
      for (let i = 0; i < 3; i += 1) {
        if (cancelled) return
        setDotSeq(i)
        await wait(260)
      }
      if (cancelled) return
      setState('typing')
      caretRef.current && (caretRef.current.style.opacity = '1')
      let n = 0
      const done = () => n >= ABOUT_TEXT.length
      const interval = setInterval(() => {
        if (done()) {
          clearInterval(interval)
          return
        }
        n += 1
        setTyped(ABOUT_TEXT.slice(0, n))
        if (done()) {
          setState('live')
          setDots(0)
        }
      }, 22)
    }

    const h = window.setTimeout(start, 1000)
    timer = h as unknown as ReturnType<typeof setTimeout>
    return () => {
      cancelled = true
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    }
  }, [state])

  return (
    <section className="ab" id="about" ref={sectionRef} data-about-state={state}>
      <div className="ab-in">
        <h2 className="sr">About</h2>
        <p ref={paraRef}>
          <span className="sr">{ABOUT_TEXT}</span>
          <span className="ab-type" aria-hidden="true">
            <span className="ab-type-ghost">{ABOUT_TEXT}</span>
            <span className="ab-type-live">{typed}</span>
          </span>
          <span
            className="ab-caret"
            aria-hidden="true"
            ref={caretRef}
            data-caret-state={state === 'typing' ? 'on' : 'off'}
          />
          <span className="ab-dots" aria-hidden="true" data-dots-state={dots}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="ab-dot" data-dot-seq={dotSeq} ref={(el) => { dotRefs.current[i] = el }} />
            ))}
          </span>
        </p>
      </div>
    </section>
  )
}
