/**
 * "Live across networks": real split counts per network and the number of wallets earning STR.
 * Tapping a network switches to it.
 */
import { CHAINS, CHAIN_KEYS, type ChainKey } from '@/contract'
import { useChain } from '@/hooks/useChain'
import { useNetworkStats } from '@/hooks/useNetworkStats'
import { ChainLogo } from '@/components/ChainLogo'
import { CHAIN_COLOR, Skeleton } from '@/components/ui'

const fmt = (n: bigint | number) => Number(n).toLocaleString('en-US')

export function NetworkPulse({ onPick }: { onPick: (key: ChainKey) => void }) {
  const active = useChain()
  const stats = useNetworkStats()

  return (
    <section aria-label="Live across networks" className="surface rounded-3xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: 'var(--emerald)' }} />
            <span className="relative inline-flex size-2 rounded-full" style={{ background: 'var(--emerald)' }} />
          </span>
          Live on {CHAIN_KEYS.length} networks
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="display text-2xl font-bold tabular-nums" style={{ color: 'var(--ink)', letterSpacing: '-0.03em' }}>
            {stats.splitsLoaded ? fmt(stats.totalSplits) : <Skeleton className="h-7 w-14" />}
          </p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>splits created</p>
        </div>
        <div>
          <p className="display text-2xl font-bold tabular-nums" style={{ color: 'var(--ink)', letterSpacing: '-0.03em' }}>
            {stats.earners !== undefined ? fmt(stats.earners) : <Skeleton className="h-7 w-14" />}
          </p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>wallets earning STR</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Switch network">
        {CHAIN_KEYS.map(k => {
          const isActive = k === active.key
          const color = CHAIN_COLOR[k]
          const count = stats.splits[k]
          return (
            <button
              key={k}
              onClick={() => { if (!isActive) onPick(k) }}
              aria-pressed={isActive}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 transition-all active:scale-[0.97]"
              style={{
                background: isActive ? `${color}1f` : 'rgba(255,255,255,0.04)',
                boxShadow: isActive ? `inset 0 0 0 1.5px ${color}99` : 'inset 0 0 0 1px rgba(255,255,255,0.07)',
              }}
            >
              <span className="flex items-center gap-1.5">
                <ChainLogo chainKey={k} size={16} />
                <span className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{CHAINS[k].label}</span>
              </span>
              <span className="text-[0.7rem] tabular-nums" style={{ color: 'var(--muted)' }}>
                {count !== undefined ? `${fmt(count)} ${count === 1n ? 'split' : 'splits'}` : '…'}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
