/**
 * Public activity across every live network: splits that are holding USDC, or that have paid out.
 * Amounts are the on-chain totals, not a guess at the last transaction.
 */
import { CHAINS, type ChainKey } from '@/contract'
import { useCrossChainSplits, type PublicSplit } from '@/hooks/useCrossChainSplits'
import { displayName } from '@/hooks/useSplitName'
import { ChainLogo } from '@/components/ChainLogo'
import { Skeleton } from '@/components/ui'
import { formatAddress, formatUsdc } from '@/utils'

const SHOWN = 6

interface Props { onOpen: (chain: ChainKey, id: bigint) => void }

export function ActivityFeed({ onOpen }: Props) {
  const { splits, loading } = useCrossChainSplits()
  const rows = splits
    .filter(s => s.balance > 0n || s.distributed > 0n)
    .sort((a, b) => {
      const aWait = a.balance > 0n ? 1 : 0
      const bWait = b.balance > 0n ? 1 : 0
      if (aWait !== bWait) return bWait - aWait
      const av = a.balance > 0n ? a.balance : a.distributed
      const bv = b.balance > 0n ? b.balance : b.distributed
      if (av === bv) return a.id > b.id ? -1 : 1
      return av > bv ? -1 : 1
    })
    .slice(0, SHOWN)

  if (loading) {
    return (
      <section aria-label="Recent activity" className="space-y-3">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </section>
    )
  }
  if (rows.length === 0) return null

  return (
    <section aria-label="Recent activity" className="space-y-3">
      <div className="flex items-end justify-between px-1">
        <h2 className="display text-base font-bold" style={{ color: 'var(--ink)', letterSpacing: '-0.02em' }}>Recent activity</h2>
        <span className="text-xs" style={{ color: 'var(--subtle)' }}>Public · all networks</span>
      </div>
      <ul className="surface divide-y divide-white/[0.06] overflow-hidden rounded-3xl">
        {rows.map(s => (
          <li key={`${s.chain}-${s.id}`}>
            <ActivityRow split={s} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function ActivityRow({ split, onOpen }: { split: PublicSplit; onOpen: Props['onOpen'] }) {
  const waiting = split.balance > 0n
  const amount = waiting ? split.balance : split.distributed
  const people = split.recipientCount === 1n ? '1 recipient' : `${split.recipientCount.toString()} recipients`
  return (
    <button
      onClick={() => onOpen(split.chain, split.id)}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
    >
      <ChainLogo chainKey={split.chain} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold" style={{ color: 'var(--ink)' }}>
          {displayName(split.id, split.name)}
        </span>
        <span className="mt-0.5 block truncate text-xs" style={{ color: 'var(--muted)' }}>
          {CHAINS[split.chain].label} · {formatAddress(split.creator)} · {people}
          {waiting && split.distributed > 0n ? ` · ${formatUsdc(split.distributed)} paid` : ''}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-sm font-semibold tabular-nums" style={{ color: waiting ? 'var(--ink)' : 'var(--emerald)' }}>
          {formatUsdc(amount)}
        </span>
        <span className="block text-[0.65rem] font-medium" style={{ color: waiting ? 'var(--accent)' : 'var(--emerald)' }}>
          {waiting ? 'waiting' : 'paid out'}
        </span>
      </span>
    </button>
  )
}
