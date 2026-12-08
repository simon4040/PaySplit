/**
 * Deep links that open a swap venue with USDC -> stock already chosen.
 * The app never signs or sends anything here: it only opens the venue, and the treasury wallet signs there.
 */
export interface SwapVenue {
  key: 'aerodrome' | 'uniswap' | 'matcha'
  label: string
  note: string
  /** True when the link also fills in the amount. */
  fillsAmount: boolean
  url: (p: SwapParams) => string
}

export interface SwapParams {
  /** USDC token address on the chain. */
  usdc: string
  /** Stock token address. */
  token: string
  /** Decimal amount of USDC to sell, e.g. "250" or "12.5". Empty = leave it to the venue. */
  amount: string
}

const ADDRESS = /^0x[a-fA-F0-9]{40}$/

/** Only well-formed addresses and plain decimal amounts ever reach a URL. */
function clean({ usdc, token, amount }: SwapParams): SwapParams | null {
  if (!ADDRESS.test(usdc) || !ADDRESS.test(token)) return null
  return { usdc, token, amount: /^\d+(\.\d+)?$/.test(amount) ? amount : '' }
}

export const SWAP_VENUES: SwapVenue[] = [
  {
    key: 'aerodrome',
    label: 'Aerodrome',
    note: 'Deepest stock liquidity on Base',
    fillsAmount: false,
    url: p => {
      const c = clean(p)
      return c ? `https://aerodrome.finance/swap?from=${c.usdc}&to=${c.token}` : 'https://aerodrome.finance/swap'
    },
  },
  {
    key: 'uniswap',
    label: 'Uniswap',
    note: 'Fills in the amount for you',
    fillsAmount: true,
    url: p => {
      const c = clean(p)
      if (!c) return 'https://app.uniswap.org/swap'
      const q = new URLSearchParams({ chain: 'base', inputCurrency: c.usdc, outputCurrency: c.token })
      if (c.amount) { q.set('value', c.amount); q.set('field', 'INPUT') }
      return `https://app.uniswap.org/swap?${q.toString()}`
    },
  },
  {
    key: 'matcha',
    label: 'Matcha (0x)',
    note: 'Compares many pools',
    fillsAmount: true,
    url: p => {
      const c = clean(p)
      if (!c) return 'https://matcha.xyz'
      const q = new URLSearchParams({ buyChain: '8453', buyAddress: c.token })
      // Matcha documents whole-number amounts only
      if (c.amount && /^\d+$/.test(c.amount)) q.set('sellAmount', c.amount)
      return `https://matcha.xyz/tokens/base/${c.usdc}?${q.toString()}`
    },
  },
]
