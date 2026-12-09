/**
 * "Latest active splits": the newest public splits on this network that hold or have paid out USDC.
 * Splits and their names are public onchain data written by their creators, so names are shown as
 * plain text only.
 */
import { motion } from 'framer-motion'
import { useAccount } from 'wagmi'
import { Users } from 'lucide-react'
import { useChain } from '@/hooks/useChain'
import { useRecentSplits } from '@/hooks/useRecentSplits'
import { displayName, useSplitNames } from '@/hooks/useSplitName'
import { formatUsdc } from '@/utils'
import { CHAIN_COLOR, Skeleton, fadeUp } from '@/components/ui'

const SHOWN = 8

export function ExploreSplits({ onSelect }: { onSelect: (id: bigint) => void }) {
  const chain = useChain()
  const { address } = useAccount()
  const { items, loading } = useRecentSplits(40)
  const active = items.filter(s => s.distributed > 0n || s.balance > 0n).slice(0, SHOWN)
  const { names } = useSplitNames(active.map(s => s.id))
  const me = address?.toLowerCase()
  const color = CHAIN_COLOR[chain.key]

  if (loading) {
    return (
      <section aria-label="Latest active splits" className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <div className="flex gap-3 overflow-hidden"><Skeleton className="h-28 w-56 shrink-0" /><Skeleton className="h-28 w-56 shrink-0" /></div>
      </section>
    )
  }
  if (active.length === 0) return null

  return (
    <section aria-label="Latest active splits" className="space-y-3">
      <div className="flex items-end justify-between px-1">
        <h2 className="display text-base font-bold" style={{ color: 'var(--ink)', letterSpacing: '-0.02em' }}>Latest active splits</h2>
        <span className="text-xs" style={{ color: 'var(--subtle)' }}>Public · {chain.label}</span>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2" style={{ scrollbarWidth: 'none' }}>
        {active.map((s, i) => {
          const mine = !!me && s.creator.toLowerCase() === me
          return (
            <motion.li key={s.id.toString()} className="snap-start" {...fadeUp} transition={{ ...fadeUp.transition, delay: Math.min(i, 5) * 0.04 }}>
              <button
                onClick={() => onSelect(s.id)}
                className="surface flex h-full w-56 flex-col gap-3 rounded-2xl p-4 text-left transition-transform active:scale-[0.98]"
                style={{ boxShadow: `inset 0 0 0 1px ${color}33` }}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="mono rounded-md px-1.5 py-0.5 text-[0.65rem] font-semibold" style={{ background: `${color}22`, color: 'var(--ink-2)' }}>#{s.id.toString()}</span>
                  {mine && <span className="rounded-full px-2 py-0.5 text-[0.65rem] font-semibold" style={{ background: 'rgba(245,200,66,0.14)', color: 'var(--accent)' }}>Yours</span>}
                </span>
                <span className="display truncate text-sm font-bold" style={{ color: 'var(--ink)' }} title={displayName(s.id, names[s.id.toString()])}>
                  {displayName(s.id, names[s.id.toString()])}
                </span>
                <span className="grid grid-cols-2 gap-2 text-xs">
                  <span>
                    <span className="block tabular-nums font-semibold" style={{ color: s.distributed > 0n ? 'var(--emerald)' : 'var(--muted)' }}>{formatUsdc(s.distributed)}</span>
                    <span style={{ color: 'var(--subtle)' }}>paid out</span>
                  </span>
                  <span>
                    <span className="block tabular-nums font-semibold" style={{ color: 'var(--ink-2)' }}>{formatUsdc(s.balance)}</span>
                    <span style={{ color: 'var(--subtle)' }}>waiting</span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--muted)' }}>
                  <Users className="size-3" /> {s.recipientCount.toString()} {s.recipientCount === 1n ? 'recipient' : 'recipients'}
                </span>
              </button>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
