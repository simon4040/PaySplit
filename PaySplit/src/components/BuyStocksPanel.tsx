/**
 * Owner-only "Buy stocks" helper for the Stocks tab.
 * It never signs or moves funds. It shows what the treasury can spend, lets you pick a stock and an amount,
 * and opens a swap venue with USDC -> stock already chosen. The treasury wallet signs the swap on that venue.
 */
import { useState } from 'react'
import { useAccount, useBalance } from 'wagmi'
import { formatEther, formatUnits } from 'viem'
import { AlertTriangle, ArrowUpRight, Check, Copy, RefreshCw, ShoppingBag } from 'lucide-react'
import { useChain } from '@/hooks/useChain'
import type { StockToken } from '@/contract'
import { StockIcon } from '@/components/StockIcon'
import { SWAP_VENUES } from '@/helpers/swapLinks'
import { formatAddress, parseUsdc } from '@/utils'

const label = 'text-[0.65rem] font-semibold uppercase tracking-widest'
/** Below this the treasury cannot reliably pay Base gas. */
const LOW_GAS_WEI = 30_000_000_000_000n // 0.00003 ETH

/** USDC amount rounded DOWN to cents so "max" never exceeds the balance. */
function floorCents(raw: bigint): string {
  const [whole = '0', frac = ''] = formatUnits((raw / 10_000n) * 10_000n, 6).split('.')
  return `${whole}.${frac.padEnd(2, '0').slice(0, 2)}`
}

export function BuyStocksPanel({
  treasury, usdcRaw, tokens, onRefresh,
}: {
  treasury: `0x${string}`
  usdcRaw: bigint | null
  tokens: StockToken[]
  onRefresh: () => void
}) {
  const chain = useChain()
  const { address } = useAccount()
  const [symbol, setSymbol] = useState(tokens[0]?.symbol ?? '')
  const [amount, setAmount] = useState('')
  const [copied, setCopied] = useState<'token' | 'treasury' | null>(null)

  const gas = useBalance({ address: treasury, chainId: chain.id, query: { refetchInterval: 30_000 } })
  const token = tokens.find(t => t.symbol === symbol) ?? tokens[0]
  const available = usdcRaw ?? 0n
  const wanted = parseUsdc(amount)
  const isTreasury = !!address && address.toLowerCase() === treasury.toLowerCase()
  const lowGas = gas.data !== undefined && gas.data.value < LOW_GAS_WEI
  const tooMuch = wanted > available
  const ready = !!token && wanted > 0n && !tooMuch

  const copy = (what: 'token' | 'treasury', text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(what)
      setTimeout(() => setCopied(null), 1800)
    })
  }

  const open = (url: string) => { window.open(url, '_blank', 'noopener,noreferrer') }

  return (
    <section className="surface rounded-3xl p-5" aria-label="Buy stocks (owner only)">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl" style={{ background: 'rgba(245,200,66,0.12)', color: 'var(--accent)' }}>
            <ShoppingBag className="size-4" aria-hidden />
          </div>
          <div>
            <h3 className="display text-base font-bold leading-tight" style={{ color: 'var(--ink)', letterSpacing: '-0.02em' }}>Buy stocks</h3>
            <p className="text-xs" style={{ color: 'var(--subtle)' }}>Owner only · swap from the treasury wallet</p>
          </div>
        </div>
        <button onClick={onRefresh} className="btn-ghost flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold" aria-label="Refresh treasury balances">
          <RefreshCw className="size-3.5" aria-hidden />Refresh
        </button>
      </div>

      {/* What the treasury can spend (real balances) */}
      <dl className="mt-4 grid grid-cols-2 gap-2">
        <div className="surface-inner rounded-2xl px-3.5 py-3">
          <dt className={label} style={{ color: 'var(--subtle)' }}>USDC to spend</dt>
          <dd className="display mt-1 text-lg font-bold tabular-nums" style={{ color: available > 0n ? 'var(--ink)' : 'var(--muted)' }}>
            {usdcRaw === null ? '…' : floorCents(available)}
          </dd>
        </div>
        <div className="surface-inner rounded-2xl px-3.5 py-3">
          <dt className={label} style={{ color: 'var(--subtle)' }}>ETH for gas</dt>
          <dd className="display mt-1 text-lg font-bold tabular-nums" style={{ color: lowGas ? 'var(--danger)' : 'var(--ink)' }}>
            {gas.data ? Number(formatEther(gas.data.value)).toFixed(5) : '…'}
          </dd>
        </div>
      </dl>

      {(lowGas || available === 0n || (!!address && !isTreasury)) && (
        <ul className="mt-3 space-y-1.5" role="list">
          {!!address && !isTreasury && (
            <li className="flex gap-2 text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden />
              You are connected as {formatAddress(address)}. The swap has to be signed by the treasury wallet {formatAddress(treasury)}.
            </li>
          )}
          {lowGas && (
            <li className="flex gap-2 text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--danger)' }} aria-hidden />
              The treasury has almost no ETH. Send a little ETH on {chain.label} so it can pay gas.
            </li>
          )}
          {available === 0n && usdcRaw !== null && (
            <li className="flex gap-2 text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden />
              The treasury has no USDC yet. Fees arrive here when waiting fees are sent on.
            </li>
          )}
        </ul>
      )}

      {/* Pick a stock */}
      <p className={`${label} mb-2 mt-5`} style={{ color: 'var(--subtle)' }}>Stock</p>
      <div role="radiogroup" aria-label="Stock to buy" className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
        {tokens.map(t => {
          const on = t.symbol === token?.symbol
          return (
            <button
              key={t.symbol}
              role="radio" aria-checked={on}
              onClick={() => setSymbol(t.symbol)}
              className="flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-all active:scale-[0.97]"
              style={{
                background: on ? 'rgba(245,200,66,0.14)' : 'rgba(255,255,255,0.04)',
                color: on ? 'var(--accent)' : 'var(--ink-2)',
                boxShadow: on ? 'inset 0 0 0 1.5px rgba(245,200,66,0.55)' : 'inset 0 0 0 1px rgba(255,255,255,0.08)',
              }}
            >
              <StockIcon symbol={t.symbol} src={t.icon} size={28} />{t.symbol}
            </button>
          )
        })}
      </div>

      {/* Amount */}
      <p className={`${label} mb-2 mt-3`} style={{ color: 'var(--subtle)' }}>Amount to spend</p>
      <div className="surface-inner flex items-center gap-3 rounded-2xl px-4 py-3">
        <input
          inputMode="decimal" value={amount} aria-label="USDC amount to spend" placeholder="0.00"
          onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (v === '' || /^\d*\.?\d{0,6}$/.test(v)) setAmount(v) }}
          className="display min-w-0 flex-1 bg-transparent text-2xl font-bold tabular-nums outline-none placeholder:opacity-20"
          style={{ color: 'var(--ink)' }}
        />
        <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>USDC</span>
      </div>
      <div className="mt-2 flex gap-1.5">
        {[25, 50, 100].map(p => (
          <button key={p} disabled={available === 0n}
            onClick={() => setAmount(floorCents((available * BigInt(p)) / 100n))}
            className="btn-ghost min-h-10 rounded-full px-3.5 text-xs font-semibold disabled:opacity-40">
            {p === 100 ? 'Max' : `${p}%`}
          </button>
        ))}
      </div>
      {tooMuch && (
        <p role="alert" className="mt-2 text-xs" style={{ color: 'var(--danger)' }}>
          That is more than the {floorCents(available)} USDC the treasury holds.
        </p>
      )}

      {/* Venues */}
      <p className={`${label} mb-2 mt-5`} style={{ color: 'var(--subtle)' }}>Open a swap on</p>
      <div className="grid gap-2">
        {SWAP_VENUES.map((v, i) => (
          <button
            key={v.key}
            disabled={!ready}
            onClick={() => token && open(v.url({ usdc: chain.usdc, token: token.address, amount }))}
            className={`${i === 0 ? 'btn-gold' : 'btn-ghost'} flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-left disabled:cursor-not-allowed disabled:opacity-45`}
          >
            <span>
              <span className="block text-sm font-bold">{v.label}</span>
              <span className="block text-xs font-medium" style={{ opacity: 0.75 }}>{v.note}</span>
            </span>
            <ArrowUpRight className="size-4 shrink-0" aria-hidden />
          </button>
        ))}
      </div>
      {!ready && (
        <p className="mt-2 text-xs" style={{ color: 'var(--subtle)' }}>Choose a stock and an amount to open a swap.</p>
      )}

      {/* Copy helpers: Aerodrome may not pre-fill the pair, so keep the addresses handy */}
      <div className="mt-4 flex flex-wrap gap-2">
        {token && (
          <button onClick={() => copy('token', token.address)} className="btn-ghost flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold">
            {copied === 'token' ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            {copied === 'token' ? 'Copied' : `Copy ${token.symbol} address`}
          </button>
        )}
        <button onClick={() => copy('treasury', treasury)} className="btn-ghost flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold">
          {copied === 'treasury' ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied === 'treasury' ? 'Copied' : 'Copy treasury address'}
        </button>
      </div>

      <p className="mt-4 text-xs leading-relaxed" style={{ color: 'var(--subtle)' }}>
        This page only opens the venue you pick. It never signs or moves funds, and the treasury wallet approves the swap there.
        Check the pool price against the market price first, because pools can drift while stock markets are closed. These tokens are
        for eligible persons outside the US; you are responsible for confirming that applies to the treasury.
      </p>
    </section>
  )
}
