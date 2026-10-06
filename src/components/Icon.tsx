import type { ReactElement } from 'react'

/**
 * Drawn icons.
 *
 * The previous version used geometric characters (◆ ▲ ◼ ●) and an emoji flame
 * as navigation icons, which is the cheapest tell there is. These are real
 * paths on a 24-unit grid with a consistent 1.6 stroke, so they sit together
 * as a set.
 */
export type IconName = 'drill' | 'progress' | 'exam' | 'learn' | 'settings' | 'flame' | 'back' | 'check' | 'cross' | 'flag'

const PATHS: Record<IconName, ReactElement> = {
  // Target: the drill is about aim, not volume.
  drill: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3" />
    </>
  ),
  progress: (
    <>
      <path d="M3.5 19.5h17" />
      <path d="M6.8 19.5v-5.4M11.6 19.5V8.6M16.4 19.5v-8" />
    </>
  ),
  exam: (
    <>
      <circle cx="12" cy="13" r="7.6" />
      <path d="M12 9.2V13l2.6 1.7" />
      <path d="M9.4 2.6h5.2" />
    </>
  ),
  learn: (
    <>
      <path d="M4 5.2v12.4a1.6 1.6 0 0 0 1.6 1.6H19" />
      <path d="M19 19.2V4.4a1.2 1.2 0 0 0-1.2-1.2H5.6A1.6 1.6 0 0 0 4 4.8" />
      <path d="M8 8h7M8 11.6h5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.1 14a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V20a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H4a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H10a1.6 1.6 0 0 0 1-1.5V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V10a1.6 1.6 0 0 0 1.5 1H20a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
    </>
  ),
  flame: (
    <>
      <path d="M12 2.8c2.6 3 4 5.2 4 7a4 4 0 0 1-8 0c0-.9.3-1.8.9-2.8-2 1.6-3.1 3.6-3.1 5.9a6.2 6.2 0 1 0 12.4 0c0-4-2.1-7.4-6.2-10.1z" />
    </>
  ),
  back: <path d="M15 5.5 8.5 12l6.5 6.5" />,
  check: <path d="M4.5 12.5 9.5 17.5 19.5 7" />,
  cross: <path d="M6 6l12 12M18 6L6 18" />,
  // Marked for review, the way a paper exam lets you mark a question to come back to.
  flag: <path d="M5.5 21V3.8M5.5 4.4h12.2l-2.6 4.6 2.6 4.6H5.5" />,
}

export default function Icon({
  name, size = 22, className, strokeWidth = 1.6,
}: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  const filled = name === 'flame'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}
