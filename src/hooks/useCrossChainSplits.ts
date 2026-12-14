/**
 * Public splits on every live network, read in one batched pass (newest first, capped per chain).
 * Home uses this for the activity list and for "your money" (balances you still pay out, plus
 * USDC you can claim). No event scanning, so a provider block-range limit cannot blank the page.
 */
import { useMemo } from 'react'
import { useAccount, useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { CHAINS, CHAIN_KEYS, type ChainKey } from '@/contract'
import { displayName } from '@/hooks/useSplitName'

/** Newest splits read per chain. Enough for the live networks; a full history scan is not. */
const MAX_PER_CHAIN = 80

export interface PublicSplit {
  chain: ChainKey
  id: bigint
  creator: string
  balance: bigint
  distributed: bigint
  recipientCount: bigint
  name: string
}

export interface MoneyLine {
  chain: ChainKey
  id: bigint
  name: string
  amount: bigint
  kind: 'pay' | 'claim'
}

interface Target { chain: ChainKey; id: bigint }

function newestIds(total: bigint): bigint[] {
  if (total <= 0n) return []
  const n = total > BigInt(MAX_PER_CHAIN) ? BigInt(MAX_PER_CHAIN) : total
  const floor = total - n + 1n
  const ids: bigint[] = []
  for (let id = total; id >= floor; id--) ids.push(id)
  return ids
}

function factoryCall(chain: ChainKey, functionName: string, args?: readonly unknown[]) {
  return {
    address: CHAINS[chain].factory.address,
    abi: CHAINS[chain].factory.abi as Abi,
    chainId: CHAINS[chain].id,
    functionName,
    args,
  }
}

export function useCrossChainSplits() {
  const counts = useReadContracts({
    contracts: CHAIN_KEYS.map(k => factoryCall(k, 'splitCount')),
    query: { refetchInterval: 20_000 },
  })

  const { targets, truncated } = useMemo(() => {
    const targets: Target[] = []
    const truncated: ChainKey[] = []
    CHAIN_KEYS.forEach((k, i) => {
      const row = counts.data?.[i]
      if (row?.status !== 'success') return
      const total = row.result as bigint
      if (total > BigInt(MAX_PER_CHAIN)) truncated.push(k)
      for (const id of newestIds(total)) targets.push({ chain: k, id })
    })
    return { targets, truncated }
  }, [counts.data])

  const details = useReadContracts({
    contracts: targets.map(t => factoryCall(t.chain, 'getSplit', [t.id])),
    query: { enabled: targets.length > 0, refetchInterval: 20_000 },
  })

  const nameCalls = useMemo(() => CHAIN_KEYS.map(k => ({
    chain: k,
    ids: targets.filter(t => t.chain === k).map(t => t.id),
  })).filter(c => c.ids.length > 0), [targets])

  const names = useReadContracts({
    contracts: nameCalls.map(c => ({
      address: CHAINS[c.chain].names.address,
      abi: CHAINS[c.chain].names.abi as Abi,
      chainId: CHAINS[c.chain].id,
      functionName: 'namesOf',
      args: [c.ids],
    })),
    query: { enabled: nameCalls.length > 0, refetchInterval: 20_000 },
  })

  const splits = useMemo(() => {
    const nameByKey: Record<string, string> = {}
    nameCalls.forEach((c, i) => {
      const row = names.data?.[i]
      if (row?.status !== 'success') return
      const list = row.result as string[]
      c.ids.forEach((id, j) => { nameByKey[`${c.chain}:${id}`] = (list[j] ?? '').trim() })
    })
    const out: PublicSplit[] = []
    targets.forEach((t, i) => {
      const row = details.data?.[i]
      if (row?.status !== 'success') return
      const [creator, balance, distributed, recipientCount] = row.result as [string, bigint, bigint, bigint]
      out.push({
        chain: t.chain, id: t.id, creator, balance, distributed, recipientCount,
        name: nameByKey[`${t.chain}:${t.id}`] ?? '',
      })
    })
    return out
  }, [targets, details.data, names.data, nameCalls])

  return {
    splits,
    truncated,
    loading: counts.isLoading || (targets.length > 0 && details.isLoading),
  }
}

const emptyByChain = (): Record<ChainKey, { waiting: bigint; claim: bigint }> => {
  const out = {} as Record<ChainKey, { waiting: bigint; claim: bigint }>
  for (const k of CHAIN_KEYS) out[k] = { waiting: 0n, claim: 0n }
  return out
}

/**
 * USDC the connected wallet still has to pay out (balances of splits they created)
 * and USDC they can claim (a payout that could not be delivered).
 */
export function useYourMoney() {
  const { address } = useAccount()
  const board = useCrossChainSplits()
  const me = address?.toLowerCase()

  const recipients = useReadContracts({
    contracts: board.splits.map(s => factoryCall(s.chain, 'getRecipients', [s.id])),
    query: { enabled: !!me && board.splits.length > 0, refetchInterval: 20_000 },
  })

  const claimTargets = useMemo(() => {
    if (!me) return [] as Target[]
    const found: Target[] = []
    board.splits.forEach((s, i) => {
      const row = recipients.data?.[i]
      if (row?.status !== 'success') return
      const [addrs] = row.result as [string[], bigint[]]
      if (addrs.some(a => a.toLowerCase() === me)) found.push({ chain: s.chain, id: s.id })
    })
    return found
  }, [me, board.splits, recipients.data])

  const claims = useReadContracts({
    contracts: claimTargets.map(t => factoryCall(t.chain, 'claimable', [t.id, address!])),
    query: { enabled: !!address && claimTargets.length > 0, refetchInterval: 20_000 },
  })

  const byChain = emptyByChain()
  let waiting = 0n
  const lines: MoneyLine[] = []

  if (me) {
    for (const s of board.splits) {
      if (s.creator.toLowerCase() !== me || s.balance <= 0n) continue
      waiting += s.balance
      byChain[s.chain].waiting += s.balance
      lines.push({ chain: s.chain, id: s.id, name: displayName(s.id, s.name), amount: s.balance, kind: 'pay' })
    }
  }

  let claim = 0n
  claimTargets.forEach((t, i) => {
    const row = claims.data?.[i]
    if (row?.status !== 'success') return
    const amount = row.result as bigint
    if (amount <= 0n) return
    claim += amount
    byChain[t.chain].claim += amount
    const split = board.splits.find(s => s.chain === t.chain && s.id === t.id)
    lines.push({
      chain: t.chain, id: t.id,
      name: displayName(t.id, split?.name),
      amount, kind: 'claim',
    })
  })

  lines.sort((a, b) => (a.amount === b.amount ? 0 : a.amount > b.amount ? -1 : 1))

  const recOn = !!me && board.splits.length > 0
  const loading = board.loading
    || (recOn && recipients.isLoading)
    || (claimTargets.length > 0 && claims.isLoading)

  return { waiting, claim, byChain, lines, truncated: board.truncated, loading }
}
