/**
 * STR snapshot for the landing page: your total, rank and streak, the top three earners, and a
 * "Share my rank" card. Everything comes from the same reads the Rewards tab uses.
 */
import { useState } from 'react'
import { useAccount } from 'wagmi'
import { Medal, Share2, Trophy } from 'lucide-react'
import { CHAINS, CHAIN_KEYS } from '@/contract'
import { useLeaderboard, usePointsStatus, useTotalPoints, STREAK_LENGTH } from '@/hooks/usePoints'
import { ShareSheet } from '@/components/ShareSheet'
import { Skeleton } from '@/components/ui'
import { formatAddress } from '@/utils'
import type { Tab } from '@/components/BottomNav'
import type { CardData } from '@/helpers/shareCard'

const MEDALS = ['#F5C842', '#D3D8DF', '#D08A4E'] as const

export function RewardsSnapshot({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const { address, isConnected } = useAccount()
  const totals = useTotalPoints()
  const status = usePointsStatus()
  const board = useLeaderboard('all')
  const [shareOpen, setShareOpen] = useState(false)
  const [shareDate, setShareDate] = useState('')

  const entries = board.data ?? []
  const me = address?.toLowerCase()
  const myIdx = me ? entries.findIndex(e => e.address.toLowerCase() === me) : -1
  const rank = myIdx >= 0 ? myIdx + 1 : null
  const top = entries.slice(0, 3)
  const streakDots = Math.min(status.streak, STREAK_LENGTH)
  const canShare = isConnected && totals.loaded && totals.total > 0n

  const openShare = () => {
    setShareDate(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }))
    setShareOpen(true)
  }

  const cardData: Omit<CardData, 'host'> | null = shareOpen ? {
    kind: 'rank',
    chainKey: 'all',
    chainLabel: 'All networks',
    splitName: rank ? `Rank #${rank}` : 'STR points',
    splitId: '',
    recipients: [],
    amount: totals.total.toString(),
    unit: 'STR',
    subtitle: rank ? `of ${entries.length} wallets on the leaderboard` : 'PaySplit STR points',
    detail: `Across ${CHAIN_KEYS.map(k => CHAINS[k].label).join(', ')}`,
    footer: shareDate,
    panel: {
      title: 'TOP EARNERS',
      rows: entries.slice(0, 5).map(e => ({
        label: formatAddress(e.address),
        value: e.points.toString(),
        strong: e.address.toLowerCase() === me,
      })),
    },
  } : null

  return (
    <section aria-label="STR rewards" className="surface rounded-3xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>
          <Trophy className="size-3.5" style={{ color: 'var(--accent)' }} /> STR rewards
        </p>
        <button onClick={() => onNavigate('rewards')} className="min-h-9 px-1 text-xs font-semibold transition-opacity hover:opacity-70" style={{ color: 'var(--accent)' }}>
          Open rewards
        </button>
      </div>

      {isConnected ? (
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="flex items-baseline gap-1.5">
              <span className="display text-3xl font-bold tabular-nums" style={{ color: 'var(--ink)', letterSpacing: '-0.04em' }}>
                {totals.loaded ? totals.total.toString() : '…'}
              </span>
              <span className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>STR</span>
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
              {rank ? `Rank #${rank} of ${entries.length}` : board.isLoading ? 'Loading rank…' : 'Earn STR to join the leaderboard'}
            </p>
          </div>
          {canShare && (
            <button onClick={openShare} className="btn-ghost flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              <Share2 className="size-3.5" /> Share rank
            </button>
          )}
        </div>
      ) : (
        <p className="mb-4 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
          Check in daily, deposit and pay out to earn STR points and climb the leaderboard.
        </p>
      )}

      {isConnected && status.loaded && (
        <div className="mb-4" aria-label={`Check-in streak: ${streakDots} of ${STREAK_LENGTH} days`}>
          <div className="flex gap-1.5">
            {Array.from({ length: STREAK_LENGTH }, (_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < streakDots ? 'var(--gold-grad)' : 'rgba(255,255,255,0.08)' }} />
            ))}
          </div>
          <p className="mt-1.5 text-xs" style={{ color: 'var(--subtle)' }}>
            {status.canCheckInNow ? 'Check-in ready. Keep your streak going.' : `${streakDots}-day streak. Day ${STREAK_LENGTH} pays a bonus.`}
          </p>
        </div>
      )}

      <div className="rounded-2xl p-1" style={{ background: 'rgba(255,255,255,0.03)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)' }}>
        {board.isLoading ? (
          <div className="space-y-1.5 p-2"><Skeleton className="h-8" /><Skeleton className="h-8" /><Skeleton className="h-8" /></div>
        ) : top.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs" style={{ color: 'var(--subtle)' }}>No points yet. Be the first on the board.</p>
        ) : (
          <ol>
            {top.map((e, i) => {
              const mine = e.address.toLowerCase() === me
              return (
                <li key={e.address} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2" style={{ background: mine ? 'rgba(245,200,66,0.07)' : 'transparent' }}>
                  <Medal className="size-4 shrink-0" style={{ color: MEDALS[i] }} strokeWidth={2.2} aria-label={`Rank ${i + 1}`} />
                  <span className="mono min-w-0 flex-1 truncate text-sm" style={{ color: mine ? 'var(--accent)' : 'var(--ink-2)' }}>{formatAddress(e.address)}{mine ? ' (you)' : ''}</span>
                  <span className="display text-sm font-bold tabular-nums" style={{ color: MEDALS[i] }}>{e.points.toString()}</span>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        data={cardData}
        path="/"
        title="Share your rank"
        shareText={`${rank ? `I'm #${rank}` : "I'm earning"} on the PaySplit STR leaderboard with ${totals.total.toString()} STR.`}
        fileName="paysplit-str-rank.png"
      />
    </section>
  )
}
