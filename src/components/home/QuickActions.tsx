/**
 * One-tap shortcuts under the hero. Tiles only show for pages that exist on the active network.
 * The check-in tile reflects your real check-in state.
 */
import { ArrowLeftRight, Landmark, Plus, Sparkles, type LucideIcon } from 'lucide-react'
import { useAccount } from 'wagmi'
import { useTabs, type Tab } from '@/components/BottomNav'
import { usePointsStatus } from '@/hooks/usePoints'

interface Props { onCreate: () => void; onNavigate: (tab: Tab) => void }

interface TileProps { icon: LucideIcon; label: string; hint?: string; ready?: boolean; onClick: () => void }

function Tile({ icon: Icon, label, hint, ready, onClick }: TileProps) {
  return (
    <button
      onClick={onClick}
      className="surface relative flex min-h-[5.25rem] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center transition-transform active:scale-[0.97]"
    >
      {ready && (
        <span className="absolute right-2 top-2 flex size-2.5" aria-label="Ready">
          <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: 'var(--emerald)' }} />
          <span className="relative inline-flex size-2.5 rounded-full" style={{ background: 'var(--emerald)' }} />
        </span>
      )}
      <span className="flex size-9 items-center justify-center rounded-xl" style={{ background: 'rgba(245,200,66,0.10)', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.2)' }}>
        <Icon className="size-4" style={{ color: 'var(--accent)' }} />
      </span>
      <span className="text-xs font-semibold leading-tight" style={{ color: 'var(--ink)' }}>{label}</span>
      {hint && <span className="-mt-1 text-[0.65rem] leading-tight" style={{ color: ready ? 'var(--emerald)' : 'var(--subtle)' }}>{hint}</span>}
    </button>
  )
}

export function QuickActions({ onCreate, onNavigate }: Props) {
  const available = useTabs()
  const { isConnected } = useAccount()
  const status = usePointsStatus()
  const ready = isConnected && status.loaded && status.canCheckInNow
  const checkHint = !isConnected ? '+5 STR daily' : !status.loaded ? undefined : ready ? 'Ready now' : `Day ${Math.min(status.streak, 7)} of 7`

  const tiles: TileProps[] = [
    { icon: Plus, label: 'New split', hint: 'Takes a minute', onClick: onCreate },
    { icon: Sparkles, label: 'Check in', hint: checkHint, ready, onClick: () => onNavigate('rewards') },
  ]
  if (available.includes('bridge')) tiles.push({ icon: ArrowLeftRight, label: 'Bridge', hint: 'Move USDC', onClick: () => onNavigate('bridge') })
  if (available.includes('stocks')) tiles.push({ icon: Landmark, label: 'Stocks', hint: 'Treasury', onClick: () => onNavigate('stocks') })

  return (
    <nav aria-label="Quick actions" className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
      {tiles.map(t => <Tile key={t.label} {...t} />)}
    </nav>
  )
}
