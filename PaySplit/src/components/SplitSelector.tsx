/**
 * Your splits on the active network (newest first), with search, and a "Jump to any split" input.
 * Balances come from one batched read shared with the Home summary.
 */
import { useState } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import { ChevronRight, Hash, Search, Trash2, X, Check } from 'lucide-react'
import { useChain } from '@/hooks/useChain'
import { useSplitIds } from '@/hooks/useSplitIds'
import { hideSplit, filterVisible } from '@/hooks/useSplitTitle'
import { displayName, useSplitNames } from '@/hooks/useSplitName'
import { useSplitSummaries, type SplitSummary } from '@/hooks/useSplitSummaries'
import { formatUsdc } from '@/utils'

interface Props {
  selected: bigint | null
  onSelect: (id: bigint) => void
  onDeselect?: () => void
}

function SplitRow({
  splitId, name, summary, selected, onSelect, onHide,
}: {
  splitId: bigint
  /** On-chain name ("" when the split has none). */
  name: string
  summary: SplitSummary | undefined
  selected: bigint | null
  onSelect: (id: bigint) => void
  onHide: (id: bigint) => void
}) {
  const isSelected = selected === splitId
  const [confirming, setConfirming] = useState(false)

  const balance = summary?.balance ?? 0n
  const recipientCount = summary?.recipientCount ?? 0n
  const label = displayName(splitId, name)
  const ready = balance > 0n

  const handleDeleteClick = (e: React.MouseEvent) => { e.stopPropagation(); setConfirming(true) }
  const handleConfirm = (e: React.MouseEvent) => { e.stopPropagation(); onHide(splitId) }
  const handleCancel = (e: React.MouseEvent) => { e.stopPropagation(); setConfirming(false) }

  return (
    <div
      className="flex items-center gap-1 rounded-2xl transition-all"
      style={{
        background: isSelected ? 'rgba(245,200,66,0.08)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${isSelected ? 'rgba(245,200,66,0.30)' : 'rgba(255,255,255,0.07)'}`,
      }}
    >
      <button
        onClick={() => onSelect(splitId)}
        aria-label={`Open ${label}`}
        className="flex min-h-[3.75rem] min-w-0 flex-1 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors hover:bg-white/[0.03]"
      >
        <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: isSelected ? 'rgba(245,200,66,0.16)' : 'rgba(255,255,255,0.06)' }}>
          <span className="display text-sm font-bold tabular-nums" style={{ color: isSelected ? 'var(--accent)' : 'var(--muted)' }}>
            {splitId.toString()}
          </span>
          {ready && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full ring-2 ring-[#131313]" style={{ background: 'var(--emerald)' }} aria-label="Funds ready to pay out" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="display truncate text-[0.95rem] font-bold leading-tight"
            style={{ color: name ? '#F2CC66' : isSelected ? 'var(--ink)' : 'var(--ink-2)', letterSpacing: '-0.02em' }}>
            {label}
          </p>
          <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
            {summary ? (
              <>
                <span style={{ color: ready ? 'var(--emerald)' : undefined, fontWeight: ready ? 600 : undefined }}>{formatUsdc(balance)} USDC</span>
                {' · '}{recipientCount.toString()} {recipientCount === 1n ? 'recipient' : 'recipients'}
              </>
            ) : <span className="skeleton inline-block h-3 w-32 rounded" />}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0" style={{ color: isSelected ? 'var(--accent)' : 'var(--muted)', opacity: isSelected ? 1 : 0.5 }} />
      </button>

      <div className="flex shrink-0 items-center gap-1 pr-2">
        {confirming ? (
          <>
            <button onClick={handleConfirm} aria-label="Confirm remove from list"
              className="flex size-10 items-center justify-center rounded-xl transition-all"
              style={{ background: 'rgba(248,113,113,0.14)', color: '#f87171' }}>
              <Check className="size-4" />
            </button>
            <button onClick={handleCancel} aria-label="Cancel"
              className="flex size-10 items-center justify-center rounded-xl transition-all"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--muted)' }}>
              <X className="size-4" />
            </button>
          </>
        ) : (
          <button
            onClick={handleDeleteClick} aria-label="Remove from list"
            className="flex size-10 items-center justify-center rounded-xl transition-colors hover:bg-red-400/10 hover:text-red-400"
            style={{ color: 'var(--subtle)' }}
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}

export function SplitSelector({ selected, onSelect, onDeselect }: Props) {
  const chain = useChain()
  const { address } = useAccount()
  const { ids: rawIds, loading } = useSplitIds(address)
  const [jumpId, setJumpId] = useState('')
  const [query, setQuery] = useState('')
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set())

  const { data: splitCount } = useReadContract({
    address: chain.factory.address, abi: chain.factory.abi,
    functionName: 'splitCount', chainId: chain.id,
    query: { refetchInterval: 8000 },
  })
  const count = splitCount as bigint | undefined

  const visibleIds = filterVisible(chain.id, rawIds)
    .filter(id => !hiddenIds.has(id.toString()))
    .slice()
    .reverse()

  const handleHide = (id: bigint) => {
    hideSplit(chain.id, id)
    setHiddenIds(prev => new Set([...prev, id.toString()]))
    if (selected === id) onDeselect?.()
  }

  const handleJump = () => {
    const n = BigInt(parseInt(jumpId, 10))
    if (n > 0n && count !== undefined && n <= count) { onSelect(n); setJumpId('') }
  }

  const { names } = useSplitNames(visibleIds)
  const { map: summaries } = useSplitSummaries(visibleIds)
  const showSkeleton = !!address && loading && visibleIds.length === 0
  const canJump = !!address && count !== undefined && count > 0n

  const q = query.trim().toLowerCase()
  const shownIds = q
    ? visibleIds.filter(id => displayName(id, names[id.toString()]).toLowerCase().includes(q) || id.toString() === q.replace('#', ''))
    : visibleIds

  return (
    <section className="surface rounded-3xl p-5" aria-label="Your splits">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>
            Your Splits
          </h2>
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink-2)' }}>
            {chain.label}
          </span>
        </div>
        {visibleIds.length > 0 && (
          <span className="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums" style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)' }}>
            {visibleIds.length}
          </span>
        )}
      </div>

      {visibleIds.length > 4 && (
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
          <input
            value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or number"
            aria-label="Search your splits"
            className="min-h-11 w-full rounded-xl pl-9 pr-3 text-sm outline-none"
            style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--ink-2)', boxShadow: '0 0 0 1px rgba(245,200,66,0.12)' }}
          />
        </div>
      )}

      {/* List: fixed minimum height so the card does not jump between states */}
      <div className="max-h-[24rem] min-h-[9rem] overflow-y-auto pr-0.5">
        {!address ? (
          <div className="flex h-[9rem] flex-col items-center justify-center text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--ink-2)' }}>Connect your wallet</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--subtle)' }}>Your splits on this network will appear here</p>
          </div>
        ) : showSkeleton ? (
          <div className="space-y-2.5">
            {[1, 2].map(i => <div key={i} className="skeleton h-[3.75rem] rounded-2xl" />)}
          </div>
        ) : visibleIds.length === 0 ? (
          <div className="flex h-[9rem] flex-col items-center justify-center text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--ink-2)' }}>No splits created yet</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--subtle)' }}>Tap Create New Split to make your first one</p>
          </div>
        ) : shownIds.length === 0 ? (
          <p className="py-8 text-center text-sm" style={{ color: 'var(--muted)' }}>No split matches "{query}"</p>
        ) : (
          <div className="space-y-2">
            {shownIds.map(id => (
              <SplitRow
                key={`${chain.id}-${id.toString()}`} splitId={id} name={names[id.toString()] ?? ''}
                summary={summaries[id.toString()]} selected={selected} onSelect={onSelect} onHide={handleHide}
              />
            ))}
          </div>
        )}
      </div>

      {/* Jump to a split by number (always shown, so the card keeps the same shape) */}
      <div className="mt-4 border-t pt-4" style={{ borderColor: 'rgba(245,200,66,0.10)' }}>
        <label htmlFor="jump-split" className="mb-2.5 block text-xs" style={{ color: 'var(--muted)' }}>
          Jump to any split{' '}
          <span style={{ color: 'var(--subtle)' }}>
            {count !== undefined && count > 0n ? `(1 – ${count.toString()} exist)` : ''}
          </span>
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Hash className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
            <input
              id="jump-split" type="number" min="1" value={jumpId} disabled={!canJump}
              onChange={e => setJumpId(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleJump()}
              placeholder="Split number"
              className="min-h-11 w-full rounded-xl pl-8 pr-3 text-sm tabular-nums outline-none disabled:opacity-50"
              style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--ink-2)', boxShadow: '0 0 0 1px rgba(245,200,66,0.12)' }}
            />
          </div>
          <button
            disabled={!jumpId || !canJump}
            onClick={handleJump}
            className="btn-ghost min-h-11 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
            style={{ color: 'var(--accent)' }}
          >
            View
          </button>
        </div>
      </div>
    </section>
  )
}
