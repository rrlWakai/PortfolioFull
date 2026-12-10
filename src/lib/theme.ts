import { useSyncExternalStore } from 'react'
import { isIntroRunning } from './intro'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'process-theme'

let currentTheme: Theme = 'dark'
let transitionInFlight: ViewTransition | null = null
const listeners = new Set<() => void>()

function readStored(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'light' || v === 'dark') return v
  } catch {
    /* ignore */
  }
  return null
}

function systemPref(): Theme {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function applyTheme(t: Theme) {
  currentTheme = t
  document.documentElement.dataset.theme = t
}

export function getTheme(): Theme {
  return currentTheme
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function notify() {
  listeners.forEach((cb) => cb())
}

export function setTheme(next: Theme, origin?: { x: number; y: number }) {
  if (transitionInFlight) {
    try {
      transitionInFlight.skipTransition()
    } catch {
      /* ignore */
    }
    transitionInFlight = null
  }

  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const hasVT = typeof document !== 'undefined' && 'startViewTransition' in document

  let introRunning = false
  try {
    introRunning = isIntroRunning()
  } catch {
    /* ignore */
  }

  const useVT = hasVT && !reduce && !introRunning

  const root = document.documentElement

  const run = () => {
    applyTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
    notify()
  }

  if (useVT) {
    root.dataset.themeSwitching = 'vt'
    const vt = (document as Document & { startViewTransition: (cb: () => void) => ViewTransition }).startViewTransition(() => {
      run()
    })
    transitionInFlight = vt

    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? window.innerHeight / 2
    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    const cleanup = () => {
      delete root.dataset.themeSwitching
      transitionInFlight = null
    }

    vt.ready
      .then(() => {
        const anim = document.documentElement.animate(
          [
            { clipPath: `circle(0px at ${x}px ${y}px)` },
            { clipPath: `circle(${maxR}px at ${x}px ${y}px)` },
          ],
          {
            duration: 950,
            easing: 'cubic-bezier(0.65, 0, 0.25, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        )
        return anim.finished
      })
      .catch(() => {
        /* ignore */
      })

    vt.finished.then(cleanup).catch(cleanup)
  } else {
    root.dataset.themeSwitching = 'css'
    run()
    window.setTimeout(() => {
      delete root.dataset.themeSwitching
    }, 900 + 50)
  }
}

if (typeof document !== 'undefined') {
  const stored = readStored()
  const initial = stored ?? systemPref()
  currentTheme = initial
  document.documentElement.dataset.theme = initial
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => 'dark')
}