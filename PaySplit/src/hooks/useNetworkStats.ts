/**
 * Real, cheap protocol numbers for the landing page: how many splits exist on each live network
 * (one batched read), and how many wallets hold STR points (from the leaderboard).
 */
import { useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { CHAINS, CHAIN_KEYS, type ChainKey } from '@/contract'
import { useLeaderboard } from '@/hooks/usePoints'

export function useNetworkStats() {
  const { data, isLoading } = useReadContracts({
    contracts: CHAIN_KEYS.map(k => ({
      address: CHAINS[k].factory.address, abi: CHAINS[k].factory.abi as Abi,
      chainId: CHAINS[k].id, functionName: 'splitCount',
    })),
    query: { refetchInterval: 20_000 },
  })

  const splits = {} as Partial<Record<ChainKey, bigint>>
  let totalSplits = 0n
  CHAIN_KEYS.forEach((k, i) => {
    const r = data?.[i]
    if (r?.status === 'success') {
      const v = r.result as bigint
      splits[k] = v
      totalSplits += v
    }
  })

  const board = useLeaderboard('all')
  return {
    splits,
    totalSplits,
    splitsLoaded: Object.keys(splits).length > 0,
    loading: isLoading,
    earners: board.data?.length,
  }
}
