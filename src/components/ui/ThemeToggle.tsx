import { useRef, useCallback } from 'react'
import { Contrast } from 'lucide-react'
import { useTheme, setTheme } from '../../lib/theme'
import * as sfx from '../../lib/sfx'

export const ThemeToggle = () => {
  const theme = useTheme()
  const btnRef = useRef<HTMLButtonElement>(null)
  const isDark = theme === 'dark'

  const handleClick = useCallback(() => {
    const btn = btnRef.current
    const rect = btn?.getBoundingClientRect()
    const origin = rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined
    sfx.theme(!isDark)
    setTheme(isDark ? 'light' : 'dark', origin)
  }, [isDark])

  return (
    <button
      ref={btnRef}
      className="theme"
      type="button"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={handleClick}
    >
      <Contrast size={20} strokeWidth={1.5} />
    </button>
  )
}