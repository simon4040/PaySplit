import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ConnectKitButton } from 'connectkit'
import { Plus, ExternalLink, Sparkles, Users, Wallet, Zap, Loader2, type LucideIcon } from 'lucide-react'
import { useAccount } from 'wagmi'
import { explorerAddressUrl } from '@/explorer'
import { useChain, useChainSwitch } from '@/hooks/useChain'
import { parseDeepLink, syncDeepLink } from '@/helpers/deeplink'
import { useSplitSummaries } from '@/hooks/useSplitSummaries'
import { fadeUp } from '@/components/ui'
import { ChainProvider } from '@/components/ChainProvider'
import { ChainSwitcher } from '@/components/ChainSwitcher'
import { BottomNav, useTabs, type Tab } from '@/components/BottomNav'
import { formatAddress, formatUsdc } from '@/utils'
import { CreateSplitSheet } from '@/components/CreateSplitSheet'
import { SplitCard } from '@/components/SplitCard'
import { SplitSelector } from '@/components/SplitSelector'
import { FeeAdminPanel } from '@/components/FeeAdminPanel'
import { StocksPage, StockSummaryLink } from '@/components/StocksPage'
import { RewardsPage } from '@/components/RewardsPage'
import { BridgePage } from '@/components/BridgePage'
import { useTotalPoints } from '@/hooks/usePoints'
import { useSplitIds } from '@/hooks/useSplitIds'
import { filterVisible } from '@/hooks/useSplitTitle'
import { SplitHeading } from '@/components/SplitHeading'
import { Logo } from '@/components/Logo'
import { QuickActions } from '@/components/home/QuickActions'
import { NetworkPulse } from '@/components/home/NetworkPulse'
import { RewardsSnapshot } from '@/components/home/RewardsSnapshot'
import { ExploreSplits } from '@/components/home/ExploreSplits'
import { YourMoney } from '@/components/home/YourMoney'
import { ActivityFeed } from '@/components/home/ActivityFeed'
import type { ChainKey } from '@/contract'

const FEATURES: { icon: LucideIcon; label: string; body: string }[] = [
  { icon: Users, label: 'Custom splits', body: 'Name it, add recipients and exact shares.' },
  { icon: Wallet, label: 'Deposit USDC', body: 'Fund any split from your wallet.' },
  { icon: Zap, label: 'One-click payout', body: 'Pay every recipient at once.' },
]

function AppInner() {
  const chain = useChain()
  const explorerUrl = explorerAddressUrl(chain.id, chain.factory.address)
  const { isConnected, address } = useAccount()
  const [createOpen, setCreateOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  // A shared link (?chain=base&split=12) opens that split straight away
  const [selectedId, setSelectedId] = useState<bigint | null>(() => parseDeepLink().split)
  const [tab, setTab] = useState<Tab>('home')
  const { setChainKey } = useChainSwitch()

  // Keep the address bar in step with the open split, and follow the browser's back/forward buttons
  const firstSync = useRef(true)
  useEffect(() => {
    syncDeepLink(chain.key, selectedId, firstSync.current)
    firstSync.current = false
  }, [chain.key, selectedId])
  useEffect(() => {
    const onPop = () => {
      const link = parseDeepLink()
      if (link.chain && link.chain !== chain.key) setChainKey(link.chain)
      setSelectedId(link.split)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [chain.key, setChainKey])
  const totals = useTotalPoints()
  // A tab that does not exist on this network (Stocks outside Base) falls back to Home
  const available = useTabs()
  const activeTab: Tab = available.includes(tab) ? tab : 'home'
  // Feature cards are an intro: shown until you have created a split
  const myIds = useSplitIds(address)
  const myVisibleIds = filterVisible(chain.id, myIds.ids)
  const hasSplits = isConnected && myVisibleIds.length > 0
  const summary = useSplitSummaries(hasSplits ? myVisibleIds : [])
  const showIntro = !isConnected || (!myIds.loading && !hasSplits)

  const handleCreated = (id: bigint) => {
    setSelectedId(id)
    setTab('home')
  }

  // Tapping Home while inside a split returns to the list
  const handleChainChange = () => {
    setSelectedId(null)
    setSwitching(true)
    setTimeout(() => setSwitching(false), 900)
  }

  const handleTab = (next: Tab) => {
    if (next === 'home' && activeTab === 'home') setSelectedId(null)
    setTab(next)
  }

  const openSplit = (key: ChainKey, id: bigint) => {
    setTab('home')
    if (key !== chain.key) setChainKey(key)
    setSelectedId(id)
  }

  return (
    <div className="min-h-dvh" style={{ background: 'var(--bg-gradient)' }}>
      {/* Header */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between px-4 py-3"
        style={{
          background: 'rgba(12,12,12,0.88)',
          backdropFilter: 'blur(20px) saturate(140%)',
          WebkitBackdropFilter: 'blur(20px) saturate(140%)',
          borderBottom: '1px solid rgba(245,200,66,0.10)',
        }}
      >
        <div className="flex items-center gap-3">
          <Logo />
          {explorerUrl && (
            <a
              href={explorerUrl} target="_blank" rel="noreferrer"
              className="hidden sm:flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-70"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--muted)' }}
            >
              <span className="mono">{formatAddress(chain.factory.address)}</span>
              <ExternalLink className="size-3" />
            </a>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isConnected && totals.loaded && (
            <button
              onClick={() => setTab('rewards')}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold tabular-nums transition-opacity hover:opacity-80"
              style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)', boxShadow: '0 0 0 1px rgba(245,200,66,0.22)' }}
              title="Your STR points"
            >
              <Sparkles className="size-3.5" />
              {totals.total.toString()} STR
            </button>
          )}
          <ConnectKitButton
            customTheme={{
              '--ck-font-family': "'DM Sans', sans-serif",
              '--ck-primary-button-background': '#F5C842',
              '--ck-primary-button-color': '#0c0c0c',
              '--ck-primary-button-hover-background': '#FFD966',
              '--ck-body-background': '#161616',
              '--ck-body-color': '#ffffff',
              '--ck-body-color-muted': '#a0a0a0',
              '--ck-body-background-secondary': '#1e1e1e',
              '--ck-body-action-color': '#F5C842',
              '--ck-border-radius': '16px',
            }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 pt-8 pb-32 space-y-5">
        {/* Network switcher: drives every page */}
        <ChainSwitcher onChange={handleChainChange} />
        {switching && (
          <p className="-mt-2 flex items-center justify-center gap-1.5 text-xs" style={{ color: 'var(--muted)' }}>
            <Loader2 className="size-3 animate-spin" /> Loading {chain.label} data…
          </p>
        )}

        {/* One keyed wrapper: when the network changes, the whole page resets and loads fresh data */}
        <motion.div key={`${activeTab}-${chain.id}`} className="space-y-5" {...fadeUp}>

        {/* ───────── Home ───────── */}
        {activeTab === 'home' && selectedId === null && (
          <>
            <div className="surface-hero rounded-3xl p-6">
              {hasSplits ? (
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)', letterSpacing: '0.09em' }}>
                    Across your splits · {chain.label}
                  </p>
                  <p className="mt-2 flex items-baseline gap-2">
                    <span className="display font-bold tabular-nums" style={{ color: 'var(--ink)', fontSize: 'clamp(2.2rem,9vw,2.9rem)', letterSpacing: '-0.04em', lineHeight: 1 }}>
                      {summary.loading ? '…' : formatUsdc(summary.total)}
                    </span>
                    <span className="text-lg font-medium" style={{ color: 'var(--accent)' }}>USDC</span>
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink-2)' }}>
                      {myVisibleIds.length} {myVisibleIds.length === 1 ? 'split' : 'splits'}
                    </span>
                    {summary.readyCount > 0 && (
                      <span className="rounded-full px-2.5 py-1 font-semibold" style={{ background: 'var(--emerald-dim)', color: 'var(--emerald)' }}>
                        {summary.readyCount} ready to pay out
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <div className="mb-5">
                  <h1 className="display text-2xl font-bold" style={{ color: 'var(--ink)', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
                    Split USDC, <span style={{ background: 'var(--gold-grad)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>fairly.</span>
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                    Create a split, add recipients and shares, fund it, and pay everyone in one click.
                  </p>
                </div>
              )}
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-gold inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-bold"
              >
                <Plus className="size-4" />
                Create New Split
              </button>
              <p className="mt-3 text-center text-xs" style={{ color: 'var(--subtle)' }}>
                {isConnected
                  ? 'Add recipients and shares, send USDC, then distribute in one click.'
                  : 'Connect your wallet to create and manage splits'}
              </p>
            </div>

            <YourMoney onOpen={openSplit} onPick={key => { setChainKey(key); handleChainChange() }} />

            {/* One-tap shortcuts */}
            <QuickActions onCreate={() => setCreateOpen(true)} onNavigate={handleTab} />

            {/* Your Splits: always shown, same place every time */}
            <SplitSelector selected={selectedId} onSelect={setSelectedId} onDeselect={() => setSelectedId(null)} />

            {/* Discover: the newest public splits that hold or have paid out USDC */}
            <ExploreSplits onSelect={setSelectedId} />

            <ActivityFeed onOpen={openSplit} />

            {/* Live numbers across every network; tap one to switch */}
            <NetworkPulse onPick={key => { setChainKey(key); handleChainChange() }} />

            {/* Your STR, rank, streak and the top earners */}
            <RewardsSnapshot onNavigate={handleTab} />

            {/* Stock Treasury summary: Base only (renders nothing on other networks) */}
            {chain.key === 'base' && <StockSummaryLink onOpen={() => setTab('stocks')} />}

            {/* Intro cards: only until you have created a split */}
            {showIntro && (
              <div className="grid grid-cols-3 gap-2.5">
                {FEATURES.map(({ icon: Icon, label, body }) => (
                  <div
                    key={label}
                    className="rounded-2xl p-3 flex flex-col gap-2"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(245,200,66,0.09)' }}
                  >
                    <div className="size-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'rgba(245,200,66,0.09)' }}>
                      <Icon className="size-3.5" style={{ color: 'var(--accent)' }} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold leading-tight" style={{ color: 'var(--ink)' }}>{label}</p>
                      <p className="mt-0.5 leading-snug" style={{ color: 'var(--muted)', fontSize: '0.68rem' }}>{body}</p>
                    </div>
                  </div>
                ))}
              </div>

            )}

            {/* Owner-only fee controls (renders nothing for other wallets) */}
            <FeeAdminPanel />
          </>
        )}

        {/* Selected split detail */}
        {activeTab === 'home' && selectedId !== null && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedId(null)}
                className="flex min-h-11 items-center gap-1.5 pr-3 text-sm font-medium transition-opacity hover:opacity-70"
                style={{ color: 'var(--muted)' }}
              >
                <svg className="size-4" fill="none" viewBox="0 0 16 16" aria-hidden>
                  <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                All splits
              </button>
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-ghost flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                style={{ color: 'var(--accent)' }}
              >
                <Plus className="size-3" /> New
              </button>
            </div>

            <SplitHeading key={`${chain.id}-${selectedId.toString()}`} splitId={selectedId} />

            <SplitCard key={`${chain.id}-${selectedId.toString()}`} splitId={selectedId} />
          </div>
        )}

        {activeTab === 'bridge' && <BridgePage />}
        {activeTab === 'rewards' && <RewardsPage />}
        {activeTab === 'stocks' && <StocksPage />}
        </motion.div>
      </main>

      <BottomNav tab={activeTab} onChange={handleTab} />

      {/* Create sheet */}
      <CreateSplitSheet open={createOpen} onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
    </div>
  )
}

export default function App() {
  return (
    <ChainProvider>
      <AppInner />
    </ChainProvider>
  )
}
