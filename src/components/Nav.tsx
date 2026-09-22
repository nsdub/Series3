import Icon, { type IconName } from './Icon'

export type Screen = 'drill' | 'progress' | 'exam' | 'learn'

const TABS: { id: Screen; label: string; icon: IconName }[] = [
  { id: 'drill', label: 'Drill', icon: 'drill' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'exam', label: 'Exam', icon: 'exam' },
  { id: 'learn', label: 'Learn', icon: 'learn' },
]

export default function Nav({
  current, onChange,
}: { current: Screen; onChange: (screen: Screen) => void }) {
  return (
    <nav
      aria-label="Sections"
      className="grid shrink-0 grid-cols-4 border-t px-2 pt-2 pb-[max(10px,env(safe-area-inset-bottom))]"
      style={{ borderColor: 'var(--line)', background: 'rgba(11,9,21,.92)', backdropFilter: 'blur(12px)' }}
    >
      {TABS.map((tab) => {
        const active = tab.id === current
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={active ? 'page' : undefined}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors"
            style={{ color: active ? 'var(--accent)' : 'var(--text-3)' }}
          >
            <Icon name={tab.icon} size={21} strokeWidth={active ? 1.9 : 1.6} />
            <span className="text-[11px] font-semibold tracking-[0.01em]">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
