/**
 * One view of the connected wallet's USDC on every live network: balances still sitting in
 * splits they created, and payouts they can claim. Hidden until there is something to show.
 */
import { useAccount } from 'wagmi'
import { CHAINS, CHAIN_KEYS, type ChainKey } from '@/contract'
import { useYourMoney, type MoneyLine } from '@/hooks/useCrossChainSplits'
import { ChainLogo } from '@/components/ChainLogo'
import { CHAIN_COLOR } from '@/components/ui'
import { formatUsdc } from '@/utils'

const SHOWN = 4

interface Props {
  onOpen: (chain: ChainKey, id: bigint) => void
  onPick: (chain: ChainKey) => void
}

export function YourMoney({ onOpen, onPick }: Props) {
  const { isConnected } = useAccount()
  const money = useYourMoney()
  if (!isConnected || money.loading || (money.waiting === 0n && money.claim === 0n)) return null

  const lines = money.lines.slice(0, SHOWN)

  const openChain = (key: ChainKey) => {
    const onThis = money.lines.filter(l => l.chain === key)
    if (onThis.length === 1) onOpen(onThis[0].chain, onThis[0].id)
    else onPick(key)
  }

  return (
    <section aria-label="Your money" className="surface rounded-3xl p-5">
      <p className="text-xs font-semibold uppercase" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>
        Your money
      </p>
      <p className="mt-1 text-xs" style={{ color: 'var(--subtle)' }}>Across every network</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="display text-2xl font-bold tabular-nums" style={{ color: 'var(--ink)', letterSpacing: '-0.03em' }}>
            {formatUsdc(money.waiting)}
          </p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>in your splits</p>
        </div>
        <div>
          <p className="display text-2xl font-bold tabular-nums" style={{ color: money.claim > 0n ? 'var(--emerald)' : 'var(--ink)', letterSpacing: '-0.03em' }}>
            {formatUsdc(money.claim)}
          </p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>ready to claim</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Your USDC by network">
        {CHAIN_KEYS.map(k => {
          const sum = money.byChain[k].waiting + money.byChain[k].claim
          const on = sum > 0n
          const color = CHAIN_COLOR[k]
          return (
            <button
              key={k}
              onClick={() => openChain(k)}
              className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 transition-all active:scale-[0.97]"
              style={{
                background: on ? `${color}1f` : 'rgba(255,255,255,0.04)',
                boxShadow: on ? `inset 0 0 0 1.5px ${color}99` : 'inset 0 0 0 1px rgba(255,255,255,0.07)',
              }}
            >
              <span className="flex items-center gap-1.5">
                <ChainLogo chainKey={k} size={14} />
                <span className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>{CHAINS[k].label}</span>
              </span>
              <span className="text-[0.7rem] tabular-nums" style={{ color: on ? 'var(--ink-2)' : 'var(--subtle)' }}>
                {on ? `${formatUsdc(sum)} USDC` : 'Nothing'}
              </span>
            </button>
          )
        })}
      </div>

      {lines.length > 0 && (
        <ul className="mt-3 space-y-1">
          {lines.map(line => <MoneyRow key={`${line.kind}-${line.chain}-${line.id}`} line={line} onOpen={onOpen} />)}
        </ul>
      )}
      {money.truncated.length > 0 && (
        <p className="mt-3 text-xs" style={{ color: 'var(--subtle)' }}>
          Showing the newest splits on {money.truncated.map(k => CHAINS[k].label).join(', ')}.
        </p>
      )}
    </section>
  )
}

function MoneyRow({ line, onOpen }: { line: MoneyLine; onOpen: Props['onOpen'] }) {
  const claim = line.kind === 'claim'
  return (
    <li>
      <button
        onClick={() => onOpen(line.chain, line.id)}
        className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-1 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
      >
        <ChainLogo chainKey={line.chain} size={22} />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold" style={{ color: 'var(--ink)' }}>{line.name}</span>
        <span className="shrink-0 text-right">
          <span className="block text-sm font-semibold tabular-nums" style={{ color: claim ? 'var(--emerald)' : 'var(--ink)' }}>
            {formatUsdc(line.amount)}
          </span>
          <span className="block text-[0.65rem]" style={{ color: 'var(--subtle)' }}>{claim ? 'to claim' : 'to pay out'}</span>
        </span>
      </button>
    </li>
  )
}
