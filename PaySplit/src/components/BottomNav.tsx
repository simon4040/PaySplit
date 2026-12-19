import { motion } from 'framer-motion'
import { ArrowLeftRight, Home, Landmark, Trophy } from 'lucide-react'
import { useChain } from '@/hooks/useChain'
import { springs } from '@/components/ui'

export type Tab = 'home' | 'bridge' | 'rewards' | 'stocks'

const ITEMS: { key: Tab; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'bridge', label: 'Bridge', icon: ArrowLeftRight },
  { key: 'rewards', label: 'Rewards', icon: Trophy },
  { key: 'stocks', label: 'Stocks', icon: Landmark },
]

/** Tabs available on a network: Stocks only exists where a Stock Treasury is set up (Base). */
export function useTabs(): Tab[] {
  const chain = useChain()
  return ITEMS.filter(i => i.key !== 'stocks' || !!chain.stock).map(i => i.key)
}

/** Floating glass dock: Home / Bridge / Rewards, plus Stocks on Base. Hidden on the desktop shell. */
export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const available = useTabs()
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 lg:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div
        className="pointer-events-auto mx-auto flex max-w-md items-stretch justify-around gap-1 rounded-[1.75rem] p-1.5"
        style={{
          background: 'var(--glass)',
          backdropFilter: 'blur(22px) saturate(160%)',
          WebkitBackdropFilter: 'blur(22px) saturate(160%)',
          border: '1px solid rgba(245,200,66,0.16)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        {ITEMS.filter(i => available.includes(i.key)).map(({ key, label, icon: Icon }) => {
          const active = tab === key
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              aria-current={active ? 'page' : undefined}
              className="relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.4rem] transition-colors active:scale-[0.97]"
              style={{ color: active ? 'var(--accent)' : 'var(--subtle)' }}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill" transition={springs.snappy}
                  className="absolute inset-0 rounded-[1.4rem]"
                  style={{ background: 'linear-gradient(180deg, rgba(245,200,66,0.18) 0%, rgba(245,200,66,0.08) 100%)', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.28)' }}
                />
              )}
              <Icon className="relative z-10 size-[1.2rem]" strokeWidth={active ? 2.3 : 1.9} />
              <span className="relative z-10 text-[0.7rem] font-semibold" style={{ letterSpacing: '0.01em' }}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/** Vertical nav for the desktop sidebar. Same tabs as the mobile dock. */
export function SideNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const available = useTabs()
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {ITEMS.filter(i => available.includes(i.key)).map(({ key, label, icon: Icon }) => {
        const active = tab === key
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            aria-current={active ? 'page' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-semibold transition-colors"
            style={{
              color: active ? '#0c0c0c' : 'var(--muted)',
              background: active ? 'var(--gold-grad)' : 'transparent',
              boxShadow: active ? '0 6px 20px rgba(245,200,66,0.18)' : 'none',
            }}
          >
            <Icon className="size-4" strokeWidth={active ? 2.4 : 1.9} />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
