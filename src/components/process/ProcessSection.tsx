import { useEffect, useRef, CSSProperties } from 'react'
import * as THREE from 'three'
import { sceneBuilders, updateInkColor } from './wireframes/scenes'
import { subscribe } from '../../lib/theme'

type CustomStyle = CSSProperties & Record<string, string | number>

interface SceneState {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  holder: THREE.Group
  update: (t: number, hover: number) => void
  canvas: HTMLCanvasElement
  card: HTMLElement
  sc0: number
  ax: number
  ay: number
  h: number
  t: number
  vis: boolean
  draw: () => void
  cleanup: () => void
}

export const ProcessSection = () => {
  const gridRef = useRef<HTMLDivElement>(null)
  const scenesRef = useRef<SceneState[]>([])

  // IntersectionObserver for staggered entrance
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            grid.classList.add('on')
            io.disconnect()
          }
        },
        { threshold: 0.15 }
      )
      io.observe(grid)
    } else {
      grid.classList.add('on')
    }
  }, [])

  // Shared projector light across grid (CSS variables)
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    let raf = 0
    let px = 0
    let py = 0

    const paint = () => {
      raf = 0
      const g = gridRef.current
      if (!g) return
      const cards = g.querySelectorAll('.card')
      cards.forEach((c) => {
        const card = c as HTMLElement
        const r = card.getBoundingClientRect()
        card.style.setProperty('--x', (px - r.left) + 'px')
        card.style.setProperty('--y', (py - r.top) + 'px')
      })
    }

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return
      px = ev.clientX
      py = ev.clientY
      if (!raf) raf = requestAnimationFrame(paint)
    }

    const onPointerLeave = () => {
      const cards = grid.querySelectorAll('.card')
      cards.forEach((c) => {
        const card = c as HTMLElement
        card.style.setProperty('--x', '-400px')
        card.style.setProperty('--y', '-400px')
      })
    }

    grid.addEventListener('pointermove', onPointerMove)
    grid.addEventListener('pointerleave', onPointerLeave)

    return () => {
      grid.removeEventListener('pointermove', onPointerMove)
      grid.removeEventListener('pointerleave', onPointerLeave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  // Initialize Three.js scenes for each card
  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cards = Array.from(grid.querySelectorAll('.card')) as HTMLElement[]

    // Global pointer position
    let gPx = -9999
    let gPy = -9999

    const onGlobalMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        gPx = e.clientX
        gPy = e.clientY
      }
    }
    window.addEventListener('pointermove', onGlobalMove)

    const scenes: SceneState[] = []

    cards.forEach((card, index) => {
      // Create canvas
      const canvas = document.createElement('canvas')
      canvas.style.position = 'absolute'
      canvas.style.inset = '0'
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.style.zIndex = '0'
      canvas.style.pointerEvents = 'none'
      card.insertBefore(canvas, card.firstChild)

      // Renderer
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
      renderer.setClearColor(0x000000, 0)

      // Scene setup
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
      camera.position.z = 7

      const holder = new THREE.Group()
      const g = new THREE.Group()
      holder.add(g)
      scene.add(holder)

      // Build scene
      const { group, update } = sceneBuilders[index](g)
      g.add(group)

      // State
      const state: SceneState = {
        renderer,
        scene,
        camera,
        holder,
        update,
        canvas,
        card,
        sc0: 1,
        ax: 0,
        ay: 0,
        h: 0,
        t: 2 + index,
        vis: false,
        draw: () => {},
        cleanup: () => {}
      }

      // Draw function
      const draw = () => {
        if (!state.vis) return

        // Pointer parallax
        const rc = card.getBoundingClientRect()
        const nx = Math.max(-1.5, Math.min(1.5, (gPx - (rc.left + rc.width / 2)) / rc.width))
        const ny = Math.max(-1.5, Math.min(1.5, (gPy - (rc.top + rc.height / 2)) / rc.height))
        state.ax += (ny * 0.35 - state.ax) * 0.06
        state.ay += (nx * 0.5 - state.ay) * 0.06
        state.holder.rotation.set(state.ax, state.ay, 0)

        // Hover scale
        state.h += ((state.card.matches(':hover') ? 1 : 0) - state.h) * 0.08
        state.holder.scale.setScalar((state.sc0 || 1) * (1 + state.h * 0.07))

        // Update animation
        state.t += 1/60 * (1 + state.h * 1.4)
        update(state.t, state.h)

        // Render
        renderer.render(scene, camera)
      }

      // Resize handler
      const resize = () => {
        const w = card.clientWidth
        const h = card.clientHeight
        if (!w || !h) return

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(w, h, false)

        camera.aspect = w / h
        camera.updateProjectionMatrix()

        const hh = 7 * Math.tan((16 * Math.PI) / 180)
        const hw = hh * camera.aspect
        state.sc0 = Math.min(1, hw / 2.1, hh / 1.9)
        holder.position.set(Math.max(hw - 1.6 * state.sc0, hw * 0.3), hh * 0.22, 0)

        if (reduce) draw()
      }

      const ro = new ResizeObserver(resize)
      ro.observe(card)

      // Intersection observer
      const io = new IntersectionObserver((entries) => {
        state.vis = entries[0].isIntersecting
        if (state.vis && reduce) draw()
      })
      io.observe(card)

      // Hover
      const onEnter = () => { state.h = 1 }
      const onLeave = () => { state.h = 0 }
      card.addEventListener('pointerenter', onEnter)
      card.addEventListener('pointerleave', onLeave)

      // Initial draw for reduced motion
      if (reduce) {
        resize()
        draw()
      }

      // Cleanup
      const cleanup = () => {
        ro.disconnect()
        io.disconnect()
        card.removeEventListener('pointerenter', onEnter)
        card.removeEventListener('pointerleave', onLeave)
        renderer.dispose()
        g.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose()
            if (Array.isArray(obj.material)) {
              obj.material.forEach(m => m.dispose?.())
            } else {
              obj.material?.dispose?.()
            }
          } else if (obj instanceof THREE.LineSegments) {
            obj.geometry?.dispose()
            obj.material?.dispose?.()
          }
        })
        try { renderer.forceContextLoss() } catch {}
        canvas.remove()
      }

      state.draw = draw
      state.cleanup = cleanup

      scenes.push(state)
    })

    scenesRef.current = scenes

    // Shared rAF loop
    let rafId: number

    const frame = (_now: number) => {
      if (reduce) return

      scenes.forEach((s) => {
        if (!s.vis) return
        s.draw()
      })

      rafId = requestAnimationFrame(frame)
    }

    if (!reduce) {
      rafId = requestAnimationFrame(frame)
    }

    // Cleanup
    return () => {
      window.removeEventListener('pointermove', onGlobalMove)
      if (rafId) cancelAnimationFrame(rafId)
      scenes.forEach(s => s.cleanup())
    }
  }, [])

  // Repaint Three.js scenes on theme change (synchronously inside the store callback)
  useEffect(() => {
    const handleThemeChange = () => {
      scenesRef.current.forEach(s => {
        updateInkColor(s.holder)
        if (s.vis) {
          const rc = s.card.getBoundingClientRect()
          const nx = Math.max(-1.5, Math.min(1.5, (0 - (rc.left + rc.width / 2)) / rc.width))
          const ny = Math.max(-1.5, Math.min(1.5, (0 - (rc.top + rc.height / 2)) / rc.height))
          s.ax += (ny * 0.35 - s.ax) * 0.06
          s.ay += (nx * 0.5 - s.ay) * 0.06
          s.holder.rotation.set(s.ax, s.ay, 0)
          s.renderer.render(s.scene, s.camera)
        }
      })
    }
    const unsub = subscribe(handleThemeChange)
    return () => unsub()
  }, [])

  return (
    <section className="wrap" id="process">
      <header>
        <h2>From the first call to going live, and after</h2>
        <p>Six steps, always in this order. Every project starts with a conversation, and the work doesn't stop at launch.</p>
      </header>

      <section className="grid" id="grid" ref={gridRef} aria-label="Project process">
        <article className="card c1" style={{ '--i': 0 } as CustomStyle}>
          <div className="n" aria-hidden="true">1</div>
          <div>
            <h3>Discovery</h3>
            <p>
              We talk through your property, your guests, and how bookings reach you today.
            </p>
          </div>
        </article>
        <article className="card c2" style={{ '--i': 1 } as CustomStyle}>
          <div className="n" aria-hidden="true">2</div>
          <div>
            <h3>Proposal & Agreement</h3>
            <p>
              Scope, price, and timeline in writing before any work begins.
            </p>
          </div>
        </article>
        <article className="card c3" style={{ '--i': 2 } as CustomStyle}>
          <div className="n" aria-hidden="true">3</div>
          <div>
            <h3>Design</h3>
            <p>
              Layouts and a clickable booking flow for you to react to.
            </p>
          </div>
        </article>
        <article className="card c4" style={{ '--i': 3 } as CustomStyle}>
          <div className="n" aria-hidden="true">4</div>
          <div>
            <h3>Testing</h3>
            <p>
              Reservations and payments checked on real phones.
            </p>
          </div>
        </article>
        <article className="card c5" style={{ '--i': 4 } as CustomStyle}>
          <div className="n" aria-hidden="true">5</div>
          <div>
            <h3>Launch</h3>
            <p>
              Domain, hosting, and a walkthrough for your team.
            </p>
          </div>
        </article>
        <article className="card c6" style={{ '--i': 5 } as CustomStyle}>
          <div className="n" aria-hidden="true">6</div>
          <div>
            <h3>Support and Growth</h3>
            <p style={{ marginBottom: '14px' }}>
              Fixes, updates, and improvements as your rooms, rates, and seasons change.
            </p>
            <div className="live"><i></i>Ongoing after launch</div>
          </div>
        </article>
      </section>
    </section>
  )
}