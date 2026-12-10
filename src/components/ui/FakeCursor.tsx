import type { RefObject } from 'react'

/** Same timing and easing as the Projects laptop cursor. */
export const CURSOR_TRANSITION = 'transform 1.1s cubic-bezier(.5,0,.2,1), opacity .45s ease'

/** The pointer art used by the Projects laptop, shared so both cursors match. */
export const CursorArrow = () => (
  <svg viewBox="0 0 20 28">
    <path d="M2 2v21l5.5-5 3.5 8 3-1.4-3.5-7.6H18z" fill="#000" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
)

type FakeCursorProps = {
  cursorRef: RefObject<HTMLDivElement | null>
  className?: string
}

/** Decorative pointer. Move it by setting a translate() on the wrapper. */
export const FakeCursor = ({ cursorRef, className = '' }: FakeCursorProps) => (
  <div className={`fake-cursor ${className}`.trim()} ref={cursorRef} aria-hidden="true">
    <CursorArrow />
  </div>
)
