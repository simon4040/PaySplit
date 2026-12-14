/** The success state after a deposit or payout: animated check, what really happened, and a share button. */
import { motion, useReducedMotion } from 'framer-motion'
import { ExternalLink, Share2 } from 'lucide-react'
import { springs } from '@/components/ui'

interface Props {
  title: string
  /** What happened, from the receipt. Omitted while the receipt is still being read. */
  line?: string
  txUrl: string | null
  onShare?: () => void
  onReset: () => void
  resetLabel: string
}

export function ReceiptCard({ title, line, txUrl, onShare, onReset, resetLabel }: Props) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={springs.gentle}
      className="rounded-3xl p-4"
      style={{ background: 'linear-gradient(135deg, rgba(52,211,153,0.10) 0%, rgba(245,200,66,0.06) 100%)', border: '1px solid rgba(52,211,153,0.28)' }}
      role="status"
    >
      <div className="flex items-center gap-3">
        <motion.div
          initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={springs.snappy}
          className="flex size-10 shrink-0 items-center justify-center rounded-full"
          style={{ background: 'rgba(52,211,153,0.16)', boxShadow: '0 0 0 1px rgba(52,211,153,0.35)' }}
        >
          <svg className="size-5" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path className="draw-check" d="M4 10.5l4 4 8-8.5" stroke="#34D399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold" style={{ color: 'var(--emerald)' }}>{title}</p>
          {line && <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--ink-2)' }}>{line}</p>}
          {txUrl && (
            <a href={txUrl} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs" style={{ color: 'var(--muted)' }}>
              View on explorer <ExternalLink className="size-3" />
            </a>
          )}
        </div>
        <button onClick={onReset} className="min-h-11 shrink-0 rounded-xl px-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>{resetLabel}</button>
      </div>
      {onShare && (
        <button onClick={onShare} className="btn-gold mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold">
          <Share2 className="size-4" /> Share receipt
        </button>
      )}
    </motion.div>
  )
}
