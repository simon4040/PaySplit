/**
 * Balances and recipient counts for many splits in ONE batched read (instead of one poll per row).
 * Used by the splits list and the Home summary, which share the same query.
 */
import { useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { useChain } from '@/hooks/useChain'

export interface SplitSummary {
  creator: string
  balance: bigint
  distributed: bigint
  recipientCount: bigint
}

export function useSplitSummaries(ids: bigint[]) {
  const chain = useChain()
  const q = useReadContracts({
    contracts: ids.map(id => ({
      address: chain.factory.address, abi: chain.factory.abi as Abi,
      functionName: 'getSplit', args: [id], chainId: chain.id,
    })),
    query: { enabled: ids.length > 0, refetchInterval: 10_000 },
  })

  const map: Record<string, SplitSummary> = {}
  ids.forEach((id, i) => {
    const r = q.data?.[i]
    if (r?.status === 'success') {
      const [creator, balance, distributed, recipientCount] = r.result as [string, bigint, bigint, bigint]
      map[id.toString()] = { creator, balance, distributed, recipientCount }
    }
  })
  const all = Object.values(map)
  return {
    map,
    total: all.reduce((s, x) => s + x.balance, 0n),
    readyCount: all.filter(x => x.balance > 0n).length,
    loading: q.isLoading,
  }
}
