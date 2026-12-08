/**
 * Displays full details for one split: balance hero, recipients list,
 * distribute button, and deposit panel.
 */
import { useState, useEffect, useRef } from 'react'
import { useAccount, useReadContract, useWaitForTransactionReceipt, useSwitchChain } from 'wagmi'
import { useWriteContract } from '@/hooks/useWrite'
import { erc20Abi } from 'viem'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2, ArrowDownToLine, Send, GitBranch, Copy, Check, Share2, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { ReceiptCard } from '@/components/ReceiptCard'
import { ShareSheet } from '@/components/ShareSheet'
import { motion } from 'framer-motion'
import { recipientColor, springs } from '@/components/ui'
import { readDeposit, readPayout, type DepositReceipt, type PayoutReceipt, type Receipt } from '@/helpers/receipts'
import { splitPath } from '@/helpers/deeplink'
import type { CardData } from '@/helpers/shareCard'
import { useSplitName, displayName } from '@/hooks/useSplitName'
import { TokenUSDC } from '@web3icons/react'
import { useChain } from '@/hooks/useChain'
import { formatUsdc, parseUsdc, bpsToPercent, formatAddress, parseOnchainError } from '@/utils'
import { explorerTxUrl } from '@/explorer'
import { Amount, usdcDecimalsFor } from '@/onchain-money'
import { useRecipientLabels } from '@/hooks/useRecipientLabels'
import { RecipientTagsEditor } from '@/components/RecipientTagsEditor'
import { useFeeConfig, previewFee } from '@/hooks/useFeeConfig'
import { useActivity, announceAward } from '@/hooks/usePoints'
import { estimateAward } from '@/hooks/strTiers'
import { StrNotice } from '@/components/StrNotice'
import { formatUnits, type Abi } from 'viem'

/** USDC amount with at least 2 and at most 6 decimals, trailing zeros trimmed. */
function fmtPrecise(raw: bigint): string {
  const [whole, frac = ''] = formatUnits(raw, 6).split('.')
  const trimmed = frac.replace(/0+$/, '').padEnd(2, '0')
  return `${Number(whole).toLocaleString('en-US')}.${trimmed}`
}

// ─── Copy button ──────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handle = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <button
      onClick={handle}
      title={copied ? 'Copied!' : 'Copy address'}
      className="shrink-0 flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs transition-all"
      style={{
        color: copied ? 'var(--success)' : 'var(--subtle)',
        background: copied ? 'rgba(245,200,66,0.08)' : 'transparent',
      }}
      onMouseEnter={e => { if (!copied) e.currentTarget.style.color = 'var(--muted)' }}
      onMouseLeave={e => { if (!copied) e.currentTarget.style.color = 'var(--subtle)' }}
    >
      {copied
        ? <><Check className="size-3" /><span>Copied</span></>
        : <Copy className="size-3" />}
    </button>
  )
}

interface Props { splitId: bigint }

const QUICK_AMOUNTS = ['1', '5', '10', '25', '100']

// ─── Deposit ──────────────────────────────────────────────────────────────────

function DepositSection({ splitId, onDeposited, onShare }: { splitId: bigint; onDeposited: () => void; onShare: (r: DepositReceipt) => void }) {
  const chain = useChain()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const { address, isConnected, chainId } = useAccount()
  const { switchChain } = useSwitchChain()
  const isWrongChain = isConnected && chainId !== chain.id

  const { data: userBalance, refetch: refetchBal } = useReadContract({
    address: chain.usdc, abi: erc20Abi, functionName: 'balanceOf',
    args: [address!], chainId: chain.id,
    query: { enabled: !!address },
  })
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: chain.usdc, abi: erc20Abi, functionName: 'allowance',
    args: [address!, chain.points.address], chainId: chain.id,
    query: { enabled: !!address },
  })

  const formattedBal = userBalance !== undefined
    ? Amount.fromRaw(userBalance, usdcDecimalsFor(chain.id)).toFixed(2)
    : null

  const parsed = parseUsdc(amount)
  const needsApproval = parsed > 0n && (allowance === undefined || allowance < parsed)

  // Fee preview (mirrors the contract's integer math) + recipient-list version the deposit is pinned to
  const { feeBps } = useFeeConfig()
  const bps = feeBps !== undefined ? BigInt(feeBps) : 0n
  const { net, fee } = previewFee(parsed, bps)
  const showFee = feeBps !== undefined && parsed > 0n
  const { earnedToday, tierToday } = useActivity()
  const depositEst = estimateAward(parsed, earnedToday, tierToday)
  const { data: versionData } = useReadContract({
    address: chain.factory.address, abi: chain.factory.abi,
    functionName: 'splitVersion', args: [splitId], chainId: chain.id,
    query: { refetchInterval: 8000 },
  })
  const version = versionData as bigint | undefined

  const { writeContract: approve, data: approveHash, isPending: approveP } = useWriteContract()
  const { isLoading: approveConf } = useWaitForTransactionReceipt({
    hash: approveHash, query: { enabled: !!approveHash },
  })

  const { writeContract: deposit, data: depositHash, isPending: depositP, reset: resetDeposit } = useWriteContract()
  const { isLoading: depositConf, isSuccess: depositDone, data: depositReceipt } = useWaitForTransactionReceipt({
    hash: depositHash, query: { enabled: !!depositHash },
  })

  const depositInfo = readDeposit(depositReceipt, chain.factory.abi, chain.factory.address, splitId)
  const txUrl = depositHash ? explorerTxUrl(chain.id, depositHash) : null
  const isBusy = approveP || approveConf || depositP || depositConf

  const notifiedDepositRef = useRef<string | null>(null)
  useEffect(() => {
    if (!depositDone || !depositHash || notifiedDepositRef.current === depositHash) return
    notifiedDepositRef.current = depositHash
    void refetchBal()
    void refetchAllowance()
    onDeposited()
    // Refresh STR points, balances and the leaderboard
    void queryClient.invalidateQueries()
    announceAward(depositReceipt?.logs ?? [], chain.points.abi as Abi)
  }, [depositDone, depositHash, depositReceipt, refetchBal, refetchAllowance, onDeposited, queryClient, chain.points.abi])

  const handleApprove = () => {
    if (isWrongChain) { switchChain({ chainId: chain.id }); return }
    approve({
      address: chain.usdc, abi: erc20Abi, functionName: 'approve',
      args: [chain.points.address, parsed], chainId: chain.id,
    }, {
      onSuccess: () => { void refetchAllowance(); toast.success('Approval confirmed.') },
      onError: (err) => toast.error(parseOnchainError(err)),
    })
  }

  const handleDeposit = () => {
    if (isWrongChain) { switchChain({ chainId: chain.id }); return }
    if (version === undefined) return
    deposit({
      address: chain.points.address, abi: chain.points.abi, functionName: 'depositToSplit',
      args: [splitId, parsed, version], chainId: chain.id,
    }, {
      onError: (err) => toast.error(parseOnchainError(err)),
    })
  }

  if (depositDone) {
    return (
      <ReceiptCard
        title="USDC deposited"
        line={depositInfo
          ? `${fmtPrecise(depositInfo.net)} USDC added to the split${depositInfo.fee > 0n ? ` · ${fmtPrecise(depositInfo.fee)} fee` : ''}`
          : undefined}
        txUrl={txUrl}
        onShare={depositInfo ? () => onShare(depositInfo) : undefined}
        onReset={() => { resetDeposit(); setAmount('') }}
        resetLabel="Deposit more"
      />
    )
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl px-4 py-3.5" style={{ background: 'rgba(255,255,255,0.04)', boxShadow: '0 0 0 1px rgba(245,200,66,0.10)' }}>
        <input
          inputMode="decimal" value={amount}
          onChange={e => { const v = e.target.value.replace(/[^0-9.]/g, ''); if (v === '' || /^\d*\.?\d*$/.test(v)) setAmount(v) }}
          placeholder="0.00"
          className="display w-full bg-transparent text-3xl font-bold tabular-nums outline-none placeholder:opacity-20"
          style={{ color: 'var(--ink)' }}
        />
        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>USDC</span>
          {formattedBal !== null && (
            <button onClick={() => setAmount(formattedBal)} className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              {formattedBal} max
            </button>
          )}
        </div>
      </div>

      {showFee && (
        <div className="rounded-2xl px-4 py-3 text-xs" style={{
          background: 'rgba(245,200,66,0.05)', border: '1px solid rgba(245,200,66,0.14)',
        }}>
          <p className="tabular-nums" style={{ color: 'var(--ink-2)' }}>
            <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{fmtPrecise(parsed)} USDC</span>
            {' → '}
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{fmtPrecise(net)}</span> to split
            {' + '}
            <span style={{ fontWeight: 600 }}>{fmtPrecise(fee)}</span> fee
          </p>
          <p className="mt-1" style={{ color: 'var(--subtle)' }}>
            Protocol fee {bpsToPercent(bps)}% · only the amount after the fee is credited to this split
          </p>
        </div>
      )}

      {parsed > 0n && <StrNotice est={depositEst} what="deposit" />}

      <div className="flex gap-1.5 flex-wrap">
        {QUICK_AMOUNTS.map(q => (
          <button key={q} onClick={() => setAmount(q)}
            className="rounded-full px-3 py-1 text-xs font-semibold transition-all"
            style={{
              background: amount === q ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
              color: amount === q ? '#0c0c0c' : 'var(--muted)',
              boxShadow: amount === q ? '0 0 14px rgba(245,200,66,0.25)' : '0 0 0 1px rgba(255,255,255,0.09)',
            }}>
            ${q}
          </button>
        ))}
      </div>

      {!isConnected ? (
        <p className="text-xs text-center" style={{ color: 'var(--muted)' }}>Connect your wallet to deposit</p>
      ) : needsApproval ? (
        <button disabled={parsed === 0n || isBusy} onClick={isWrongChain ? () => switchChain({ chainId: chain.id }) : handleApprove}
          className="w-full rounded-2xl py-3.5 text-sm font-semibold transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)', boxShadow: '0 0 0 1px rgba(245,200,66,0.22)' }}>
          {isBusy
            ? <span className="flex items-center justify-center gap-2"><Loader2 className="size-4 animate-spin" />Approving…</span>
            : isWrongChain ? 'Switch Network' : 'Approve USDC'}
        </button>
      ) : (
        <button disabled={parsed === 0n || isBusy || version === undefined} onClick={isWrongChain ? () => switchChain({ chainId: chain.id }) : handleDeposit}
          className="w-full rounded-2xl py-3.5 text-sm font-semibold transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          style={{
            background: parsed > 0n ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
            color: parsed > 0n ? '#0c0c0c' : 'var(--muted)',
            boxShadow: parsed > 0n && !isBusy ? '0 0 28px rgba(245,200,66,0.24)' : 'none',
          }}>
          {isBusy ? <><Loader2 className="size-4 animate-spin" />Depositing…</>
            : isWrongChain ? 'Switch Network'
            : <><Send className="size-4" />{amount ? `Deposit ${amount} USDC` : 'Deposit USDC'}</>}
        </button>
      )}
    </div>
  )
}

// ─── Distribute ───────────────────────────────────────────────────────────────

function DistributeSection({
  splitId, balance, onDistributed, onShare,
}: {
  splitId: bigint
  balance: bigint
  onDistributed: () => void
  onShare: (r: PayoutReceipt) => void
}) {
  const chain = useChain()
  const queryClient = useQueryClient()
  const { isConnected, chainId } = useAccount()
  const { switchChain } = useSwitchChain()
  const isWrongChain = isConnected && chainId !== chain.id
  const canDistribute = balance > 0n
  const { earnedToday, tierToday } = useActivity()
  const distEst = estimateAward(balance, earnedToday, tierToday)

  const { writeContract, data: hash, isPending, reset } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, data: receipt } = useWaitForTransactionReceipt({
    hash, query: { enabled: !!hash },
  })

  const payoutInfo = readPayout(receipt, chain.factory.abi, chain.factory.address, splitId)
  const txUrl = hash ? explorerTxUrl(chain.id, hash) : null
  const notifiedRef = useRef<string | null>(null)

  useEffect(() => {
    if (!isSuccess || !hash || notifiedRef.current === hash) return
    notifiedRef.current = hash
    onDistributed()
    void queryClient.invalidateQueries()
    announceAward(receipt?.logs ?? [], chain.points.abi as Abi)
  }, [isSuccess, hash, receipt, onDistributed, queryClient, chain.points.abi])

  const handleDistribute = () => {
    if (isWrongChain) { switchChain({ chainId: chain.id }); return }
    writeContract({
      address: chain.points.address, abi: chain.points.abi,
      functionName: 'distribute', args: [splitId], chainId: chain.id,
    }, {
      onSuccess: () => toast.success('Distributed to all recipients.'),
      onError: (err) => toast.error(parseOnchainError(err)),
    })
  }

  if (isSuccess) {
    return (
      <ReceiptCard
        title="Distributed"
        line={payoutInfo
          ? `${fmtPrecise(payoutInfo.amount)} USDC sent to ${payoutInfo.recipientCount} ${payoutInfo.recipientCount === 1 ? 'recipient' : 'recipients'}`
          : undefined}
        txUrl={txUrl}
        onShare={payoutInfo ? () => onShare(payoutInfo) : undefined}
        onReset={reset}
        resetLabel="Done"
      />
    )
  }

  if (!isConnected) {
    return (
      <div className="rounded-2xl py-3.5 px-4 text-center text-sm" style={{
        background: 'rgba(255,255,255,0.04)', boxShadow: '0 0 0 1px rgba(245,200,66,0.10)',
        color: 'var(--muted)',
      }}>
        Connect wallet to distribute
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <button
        disabled={(!canDistribute && !isWrongChain) || isPending || isConfirming}
        onClick={handleDistribute}
        className="w-full rounded-2xl py-4 text-sm font-semibold transition-all active:scale-[0.99] disabled:cursor-not-allowed flex items-center justify-center gap-2"
        style={{
          background: canDistribute || isWrongChain ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
          color: canDistribute || isWrongChain ? '#0c0c0c' : 'var(--muted)',
          boxShadow: canDistribute && !isPending && !isConfirming
            ? '0 4px 32px rgba(245,200,66,0.28), 0 0 0 1px rgba(245,200,66,0.20)'
            : 'none',
          opacity: (!canDistribute && !isWrongChain) ? 0.45 : 1,
        }}
      >
        {isWrongChain ? 'Switch Network'
          : isPending ? <><Loader2 className="size-4 animate-spin" /> Confirm in wallet…</>
          : isConfirming ? <><Loader2 className="size-4 animate-spin" /> Distributing…</>
          : <><ArrowDownToLine className="size-4" /> Distribute</>}
      </button>
      {canDistribute && <StrNotice est={distEst} what="distribution" />}
      <p className="text-center text-xs" style={{ color: 'var(--muted)', opacity: 0.8 }}>
        {!canDistribute && !isWrongChain
          ? 'Deposit USDC to this split first'
          : 'Sends full balance to all recipients'}
      </p>
    </div>
  )
}

// ─── Root card ────────────────────────────────────────────────────────────────

type ActionTab = 'fund' | 'payout'

export function SplitCard({ splitId }: Props) {
  const chain = useChain()
  const [optimisticBalanceZero, setOptimisticBalanceZero] = useState(false)
  const [tabPick, setTabPick] = useState<ActionTab | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareReceipt, setShareReceipt] = useState<Receipt | null>(null)

  const { data: splitData, isLoading: splitLoading, isError: splitError, refetch: refetchSplit } = useReadContract({
    address: chain.factory.address, abi: chain.factory.abi,
    functionName: 'getSplit', args: [splitId], chainId: chain.id,
    query: { refetchInterval: 8000 },
  })
  const { data: recipientData, isLoading: recLoading } = useReadContract({
    address: chain.factory.address, abi: chain.factory.abi,
    functionName: 'getRecipients', args: [splitId], chainId: chain.id,
    query: { refetchInterval: 12000 },
  })

  const [creator, rawBalance, totalDistributed] = (splitData as [string, bigint, bigint, bigint] | undefined) ?? ['', 0n, 0n, 0n]
  const addrs = (recipientData as [string[], bigint[]] | undefined)?.[0] ?? []
  const bpsArr = (recipientData as [string[], bigint[]] | undefined)?.[1] ?? []

  const { address: me } = useAccount()
  const { labelFor, onChain: tagsOnChain } = useRecipientLabels(splitId, addrs)
  const { name } = useSplitName(splitId)
  const [editingTags, setEditingTags] = useState(false)
  const isCreator = !!me && !!creator && creator.toLowerCase() === me.toLowerCase()

  const balance = optimisticBalanceZero && rawBalance > 0n ? 0n : rawBalance
  const isLoading = splitLoading || recLoading
  const formattedBalance = formatUsdc(balance)
  const hasBalance = balance > 0n

  // Which action is showing: your pick, else Pay out when there is money to pay, else Add funds.
  const tab: ActionTab = tabPick ?? (hasBalance ? 'payout' : 'fund')

  const handleDistributed = () => {
    setOptimisticBalanceZero(true)
    void refetchSplit()
  }

  const handleDeposited = () => {
    setOptimisticBalanceZero(false)
    void refetchSplit()
  }

  // The date on the card is when you opened Share (read in the click, not during render)
  const [shareDate, setShareDate] = useState('')
  const openShare = (r: Receipt | null) => {
    setShareDate(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }))
    setShareReceipt(r)
    setShareOpen(true)
  }

  const splitName = displayName(splitId, name)
  const cardFor = (r: Receipt | null): Omit<CardData, 'host'> => {
    const date = shareDate
    const base = {
      chainKey: chain.key, chainLabel: chain.label, splitName, splitId: splitId.toString(),
      recipients: addrs.map((a, i) => ({ label: labelFor(a), addr: a, bps: Number(bpsArr[i] ?? 0n) })),
    }
    if (r?.kind === 'payout') {
      return { ...base, kind: 'payout', amount: fmtPrecise(r.amount),
        detail: `sent to ${r.recipientCount} ${r.recipientCount === 1 ? 'recipient' : 'recipients'}`,
        footer: `${r.txHash.slice(0, 10)}… · ${date}` }
    }
    if (r?.kind === 'deposit') {
      return { ...base, kind: 'deposit', amount: fmtPrecise(r.net),
        detail: r.fee > 0n ? `after a ${fmtPrecise(r.fee)} USDC protocol fee` : 'no protocol fee',
        footer: `${r.txHash.slice(0, 10)}… · ${date}` }
    }
    return { ...base, kind: 'split', amount: formatUsdc(balance),
      detail: totalDistributed > 0n ? `${formatUsdc(totalDistributed)} USDC paid out all-time` : `${addrs.length} ${addrs.length === 1 ? 'recipient' : 'recipients'}`,
      footer: date }
  }
  const shareText = shareReceipt?.kind === 'payout'
    ? `Paid out ${fmtPrecise(shareReceipt.amount)} USDC to ${shareReceipt.recipientCount} recipients on ${chain.label} with PaySplit.`
    : shareReceipt?.kind === 'deposit'
      ? `Added ${fmtPrecise(shareReceipt.net)} USDC to "${splitName}" on ${chain.label} with PaySplit.`
      : `"${splitName}": a USDC payment split on ${chain.label}. Fund it or follow the payouts:`

  if (splitError && !splitData && !splitLoading) {
    return (
      <div className="surface flex flex-col items-center gap-3 rounded-3xl px-6 py-12 text-center" role="alert">
        <div className="flex size-12 items-center justify-center rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <SearchX className="size-5" style={{ color: 'var(--subtle)' }} />
        </div>
        <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>Split #{splitId.toString()} could not be loaded</p>
        <p className="max-w-[18rem] text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
          It may not exist on {chain.label}, or the network is slow right now.
        </p>
        <button onClick={() => void refetchSplit()} className="btn-ghost min-h-11 rounded-xl px-4 text-sm font-semibold">Try again</button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Balance hero */}
      <div className="surface-hero rounded-3xl p-6">
        <div className="mb-5 flex items-center gap-2">
          <TokenUSDC variant="branded" size={18} />
          <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>Balance</span>
          {hasBalance && (
            <span className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{ background: 'var(--emerald-dim)', color: 'var(--emerald)' }}>
              <span className="inline-block size-1.5 animate-pulse rounded-full bg-current" />
              Ready
            </span>
          )}
          <button
            onClick={() => openShare(null)}
            disabled={isLoading}
            aria-label="Share this split"
            className="btn-ghost ml-auto flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold disabled:opacity-50"
          >
            <Share2 className="size-3.5" /> Share
          </button>
        </div>

        {isLoading ? (
          <div className="skeleton h-14 w-44 rounded-2xl" />
        ) : (
          <>
            <div className="flex items-baseline gap-2.5">
              <span className="display font-bold tabular-nums" style={{ color: 'var(--ink)', fontSize: 'clamp(2.8rem,10vw,3.6rem)', letterSpacing: '-0.04em' }}>
                {formattedBalance}
              </span>
              <span className="text-xl font-medium" style={{ color: 'var(--muted)' }}>USDC</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs tabular-nums">
              <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink-2)' }}>
                {addrs.length} {addrs.length === 1 ? 'recipient' : 'recipients'}
              </span>
              {totalDistributed > 0n && (
                <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink-2)' }}>
                  {formatUsdc(totalDistributed)} USDC paid out
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Actions: Add funds / Pay out */}
      <div className="surface rounded-3xl p-4">
        <div role="tablist" aria-label="Split actions" className="relative mb-4 grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ background: 'rgba(0,0,0,0.30)' }}>
          {([['fund', 'Add funds'], ['payout', 'Pay out']] as const).map(([key, label]) => {
            const active = tab === key
            return (
              <button
                key={key} role="tab" id={`tab-${key}`} aria-selected={active} aria-controls={`panel-${key}`}
                onClick={() => setTabPick(key)}
                className="relative min-h-11 rounded-xl text-sm font-semibold transition-colors"
                style={{ color: active ? '#0c0c0c' : 'var(--muted)' }}
              >
                {active && (
                  <motion.span layoutId="split-action-pill" transition={springs.snappy}
                    className="absolute inset-0 rounded-xl" style={{ background: 'var(--gold-grad)', boxShadow: '0 4px 18px rgba(245,200,66,0.28)' }} />
                )}
                <span className="relative z-10 flex items-center justify-center gap-1.5">
                  {key === 'fund' ? <Send className="size-3.5" /> : <ArrowDownToLine className="size-3.5" />}
                  {label}
                  {key === 'payout' && hasBalance && !active && <span className="size-1.5 rounded-full" style={{ background: 'var(--emerald)' }} aria-label="Funds ready" />}
                </span>
              </button>
            )
          })}
        </div>
        {/* Both stay mounted so an amount you typed or a transaction in progress is never lost when you switch */}
        <div role="tabpanel" id="panel-fund" aria-labelledby="tab-fund" hidden={tab !== 'fund'}>
          <DepositSection splitId={splitId} onDeposited={handleDeposited} onShare={r => openShare(r)} />
        </div>
        <div role="tabpanel" id="panel-payout" aria-labelledby="tab-payout" hidden={tab !== 'payout'}>
          <DistributeSection splitId={splitId} balance={balance} onDistributed={handleDistributed} onShare={r => openShare(r)} />
        </div>
      </div>

      {/* Recipients */}
      <div className="surface rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="size-3.5" style={{ color: 'var(--accent)' }} />
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)', letterSpacing: '0.08em' }}>Recipients</span>
          </div>
          <div className="flex items-center gap-2">
            {isCreator && tagsOnChain && addrs.length > 0 && !editingTags && (
              <button
                onClick={() => setEditingTags(true)}
                className="btn-ghost flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
              >
                Edit tags
              </button>
            )}
            {addrs.length > 0 && (
              <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)' }}>
                {addrs.length}
              </span>
            )}
          </div>
        </div>

        {/* Who gets what, at a glance */}
        {addrs.length > 0 && (
          <div role="img" aria-label="Share breakdown by recipient" className="mb-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {addrs.map((addr, i) => (
              <span key={addr} className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Number(bpsArr[i] ?? 0n) / 100}%`, background: recipientColor(i), minWidth: 3 }} />
            ))}
          </div>
        )}

        {editingTags && (
          <RecipientTagsEditor splitId={splitId} addrs={addrs} labelFor={labelFor} onClose={() => setEditingTags(false)} />
        )}

        {recLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map(i => <div key={i} className="skeleton h-14 rounded-2xl" />)}
          </div>
        ) : addrs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(245,200,66,0.10)' }}>
              <GitBranch className="size-5" style={{ color: 'var(--subtle)' }} />
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--muted)' }}>No recipients configured</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--subtle)' }}>This split has no recipients yet</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {addrs.map((addr, i) => {
              const pct = bpsToPercent(bpsArr[i] ?? 0n)
              const label = labelFor(addr)
              const color = recipientColor(i)
              return (
                <div key={addr} className="rounded-2xl px-4 py-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-6 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold"
                        style={{ background: `${color}26`, color, boxShadow: `inset 0 0 0 1px ${color}55` }}>
                        {i + 1}
                      </div>
                      <div className="min-w-0">
                        {label && (
                          <p className="display mb-0.5 truncate text-[0.95rem] font-bold leading-tight" style={{ color: '#F2CC66', letterSpacing: '-0.02em' }}>
                            {label}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5">
                          <span className="mono text-xs tabular-nums" style={{ color: label ? 'var(--subtle)' : 'var(--ink-2)' }}>
                            {formatAddress(addr)}
                          </span>
                          <CopyButton text={addr} />
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-0.5">
                      <span className="display text-lg font-bold tabular-nums" style={{ color }}>{pct}</span>
                      <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>%</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {creator && creator !== '0x0000000000000000000000000000000000000000' && (
          <p className="mt-4 text-xs" style={{ color: 'var(--subtle)' }}>
            Created by <span className="mono">{formatAddress(creator)}</span>
          </p>
        )}
      </div>

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        data={shareOpen ? cardFor(shareReceipt) : null}
        path={splitPath(chain.key, splitId)}
        title={shareReceipt ? 'Share receipt' : 'Share this split'}
        shareText={shareText}
        fileName={`paysplit-${chain.key}-split-${splitId.toString()}${shareReceipt ? '-receipt' : ''}.png`}
      />
    </div>
  )
}
