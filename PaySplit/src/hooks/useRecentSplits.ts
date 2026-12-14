/**
 * The newest public splits on the active network, read straight from the factory (no event scanning):
 * the last `limit` ids in one batched read. Splits are public onchain data.
 */
import { useReadContract, useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { useChain } from '@/hooks/useChain'

export interface RecentSplit {
  id: bigint
  creator: string
  balance: bigint
  distributed: bigint
  recipientCount: bigint
}

export function useRecentSplits(limit = 40) {
  const chain = useChain()
  const count = useReadContract({
    address: chain.factory.address, abi: chain.factory.abi, functionName: 'splitCount',
    chainId: chain.id, query: { refetchInterval: 15_000 },
  })
  const total = count.data as bigint | undefined

  const ids: bigint[] = []
  if (total !== undefined && total > 0n) {
    const floor = total > BigInt(limit) ? total - BigInt(limit) + 1n : 1n
    for (let id = total; id >= floor; id--) ids.push(id)
  }

  const q = useReadContracts({
    contracts: ids.map(id => ({
      address: chain.factory.address, abi: chain.factory.abi as Abi,
      functionName: 'getSplit', args: [id], chainId: chain.id,
    })),
    query: { enabled: ids.length > 0, refetchInterval: 20_000 },
  })

  const items: RecentSplit[] = []
  ids.forEach((id, i) => {
    const r = q.data?.[i]
    if (r?.status === 'success') {
      const [creator, balance, distributed, recipientCount] = r.result as [string, bigint, bigint, bigint]
      items.push({ id, creator, balance, distributed, recipientCount })
    }
  })
  return { items, loading: count.isLoading || (ids.length > 0 && q.isLoading), total }
}
