/**
 * Deep links: `/?chain=base&split=12` opens split 12 on Base. Plain query params (no server rewrites needed).
 * Nothing secret ever goes in the link: a split id and a network name are public onchain data.
 */
import { CHAIN_KEYS, type ChainKey } from '@/contract'

export interface DeepLink {
  chain: ChainKey | null
  split: bigint | null
}

export function parseDeepLink(search: string = typeof window === 'undefined' ? '' : window.location.search): DeepLink {
  const params = new URLSearchParams(search)
  const c = params.get('chain')
  const s = params.get('split')
  const chain = c && (CHAIN_KEYS as string[]).includes(c) ? (c as ChainKey) : null
  const split = s && /^\d{1,18}$/.test(s) && BigInt(s) > 0n ? BigInt(s) : null
  return { chain, split }
}

/** Path + query for a split, to hand to buildShareLink(). */
export function splitPath(chain: ChainKey, splitId: bigint): string {
  return `/?chain=${chain}&split=${splitId.toString()}`
}

/** Keeps the address bar in step with what is open. Adds a history entry only when the target changes. */
export function syncDeepLink(chain: ChainKey, splitId: bigint | null, replace = false): void {
  if (typeof window === 'undefined') return
  const next = splitId === null ? window.location.pathname : `${window.location.pathname}?chain=${chain}&split=${splitId.toString()}`
  const current = window.location.pathname + window.location.search
  if (next === current) return
  try {
    if (replace) window.history.replaceState(null, '', next)
    else window.history.pushState(null, '', next)
  } catch { /* history unavailable: the link just will not update */ }
}
