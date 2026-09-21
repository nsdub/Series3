export type Screen = 'drill' | 'board' | 'session' | 'learn' | 'plan'

const TABS: { id: Screen; label: string }[] = [
  { id: 'drill', label: 'Drill' },
  { id: 'board', label: 'Board' },
  { id: 'session', label: 'Session' },
  { id: 'learn', label: 'Learn' },
  { id: 'plan', label: 'Plan' },
]

export default function Nav({
  current, onChange,
}: { current: Screen; onChange: (screen: Screen) => void }) {
  return (
    <nav
      aria-label="Sections"
      className="grid shrink-0 grid-cols-5 border-t-2 border-[var(--brass)]/70 bg-[var(--floor-2)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      {TABS.map((tab) => {
        const active = tab.id === current
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={active ? 'page' : undefined}
            className="board relative py-3.5 text-[17px] transition-colors"
            style={{ color: active ? 'var(--brass)' : 'color-mix(in srgb, var(--chrome) 52%, transparent)' }}
          >
            {tab.label}
            {active ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-4 top-0 h-[3px]"
                style={{ background: 'var(--brass)' }}
              />
            ) : null}
          </button>
        )
      })}
    </nav>
  )
}
