import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeftRight, ArrowRight, ChevronLeft, ChevronRight, Landmark, Sparkles, Users, Wallet, Zap,
} from 'lucide-react'
import { Logo, LogoMark } from '@/components/Logo'

const X_URL = 'https://x.com/use_splitter'
const TG_URL = 'https://t.me/use_splitter'
const ENTERED = 'paysplit-entered'

export function shouldOpenApp(): boolean {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  if (q.get('chain') || q.get('split')) return true
  try { return sessionStorage.getItem(ENTERED) === '1' } catch { return false }
}

export function rememberApp(): void {
  try { sessionStorage.setItem(ENTERED, '1') } catch { /* private mode */ }
}

const fade = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}

const TICKER = [
  'Arc', 'Base', 'Arbitrum One', 'USDC', 'One-click payout', 'CCTP', 'STR points',
  'Named splits', 'Stock Treasury', 'Up to 20 recipients', '0.32% fee', 'Mainnet',
]

const FEATURES = [
  { icon: Users, kicker: 'Splits', title: 'Name it, then share it', body: 'A split is a list of wallets and percentages that add up to 100%. Up to 20 people. Even, 50/50, thirds, or 70/30 fill the shares for you.' },
  { icon: Wallet, kicker: 'Deposit', title: 'Anyone can fund it', body: 'Send USDC into a split from any wallet. The screen shows the live fee and what actually lands before you sign.' },
  { icon: Zap, kicker: 'Payout', title: 'One transaction, everyone paid', body: 'Distribute pays every recipient their share. A share that cannot land stays claimable by that person. It is never given to someone else.' },
  { icon: ArrowLeftRight, kicker: 'Bridge', title: 'USDC across networks', body: 'Circle CCTP moves USDC between Arc and Base, and from Arbitrum to Base. You see the fee, the receive amount, and live progress.' },
  { icon: Sparkles, kicker: 'STR', title: 'Points for showing up', body: 'Deposits, payouts, and bridges earn STR. Check in for +5 once a day. The 7th day in a row also pays +25. The leaderboard adds all three networks.' },
  { icon: Landmark, kicker: 'Stocks', title: 'Base treasury, in the open', body: 'On Base, 30% of protocol fees can be sent to a stock treasury. The app reads what that wallet holds. It never buys or sells for you.' },
]

const STEPS = [
  { n: '01', title: 'Create', body: 'Name the split, add people, set shares. Tags and the name are stored on-chain, so they show on any device.' },
  { n: '02', title: 'Fund', body: 'Deposit USDC. The protocol fee is quoted first. Today that fee is 0.32%, and the contract will not accept more than 5%.' },
  { n: '03', title: 'Pay', body: 'Anyone can distribute. Recipients get their percentage in the same transaction.' },
  { n: '04', title: 'Move', body: 'Bridge USDC when the money needs to live on another network, and pick up STR along the way.' },
]

const SLIDES = [
  {
    kicker: 'Team payout',
    title: 'Friday, one click',
    body: 'A named split holds the USDC. Distribute sends Ada, Ben, and Chi their shares together.',
    rows: [
      { who: 'Ada', tag: 'Design', pct: '40%', amt: '400.00' },
      { who: 'Ben', tag: 'Eng', pct: '35%', amt: '350.00' },
      { who: 'Chi', tag: 'Ops', pct: '25%', amt: '250.00' },
    ],
    foot: '1,000.00 USDC · Base',
  },
  {
    kicker: 'Partners',
    title: '50 / 50, already filled',
    body: 'Templates set the percentages so they still add up to exactly 100%. People you have paid stay on this device.',
    rows: [
      { who: 'You', tag: 'Creator', pct: '50%', amt: '50.00' },
      { who: 'Noah', tag: 'Partner', pct: '50%', amt: '50.00' },
    ],
    foot: '100.00 USDC · Arc',
  },
  {
    kicker: 'Bridge',
    title: 'Arc to Base, in the open',
    body: 'CCTP burns on the source and mints on the destination. The app shows the platform fee, the network fee, and what you receive.',
    rows: [
      { who: 'You send', tag: 'Arc', pct: '', amt: '250.00' },
      { who: 'Fee', tag: '0.32%', pct: '', amt: '0.80' },
      { who: 'You receive', tag: 'Base', pct: '', amt: '249.20' },
    ],
    foot: 'Platform fee only · the network fee is quoted in the app',
  },
  {
    kicker: 'Rewards',
    title: 'A streak you can share',
    body: 'Check in daily, climb the board, and share your rank. Points add up across Arc, Base, and Arbitrum.',
    rows: [
      { who: 'Check-in', tag: 'Today', pct: '', amt: '+5' },
      { who: 'Day 7', tag: 'Streak', pct: '', amt: '+25' },
      { who: 'Rank', tag: 'All networks', pct: '', amt: '#12' },
    ],
    foot: 'STR · public leaderboard',
  },
  {
    kicker: 'Treasury',
    title: 'Fees that can buy the market',
    body: 'On Base, send waiting fees on. 30% goes to the stock treasury, 70% to the fee wallet. Holdings are read on-chain.',
    rows: [
      { who: 'NVDAc', tag: 'Treasury', pct: '', amt: 'Held' },
      { who: 'AAPLc', tag: 'Treasury', pct: '', amt: 'Held' },
      { who: 'Stock share', tag: 'Of fees', pct: '', amt: '30%' },
    ],
    foot: 'Base only · the app does not trade',
  },
]

const NETWORKS = [
  { name: 'Arc', gas: 'Gas in USDC', note: 'Factory, points, names, and labels. Bridge to Base.', color: 'var(--chain-arc)' },
  { name: 'Base', gas: 'Gas in ETH', note: 'Same contracts, plus the stock treasury and FeeRouter.', color: 'var(--chain-base)' },
  { name: 'Arbitrum', gas: 'Gas in ETH', note: 'Splits and points are live. Bridge sends USDC to Base.', color: 'var(--chain-arbitrum)' },
]

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="currentColor">
      <path d="M14.7 10.3 22.4 1.5h-1.8l-6.7 7.6L8.4 1.5H1.6l8.1 11.5L1.6 22.5h1.8l7.1-8.1 5.7 8.1h6.8l-8.3-12.2Zm-2.5 2.8-.8-1.2L4.2 2.9h2.8l5.3 7.5.8 1.2 6.9 9.9h-2.8l-5.9-8.4Z" />
    </svg>
  )
}

function TgIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden fill="currentColor">
      <path d="M21.5 4.4 18.3 20c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.4-4.8 8.7-7.9c.4-.3 0-.5-.6-.2L6.3 13.1 1.7 11.6c-1-.3-1-.9.2-1.4L20.1 3.1c.8-.3 1.6.2 1.4 1.3Z" />
    </svg>
  )
}

function SocialLinks({ large = false }: { large?: boolean }) {
  const cls = large
    ? 'inline-flex min-h-12 items-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-opacity hover:opacity-80'
    : 'inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-semibold transition-opacity hover:opacity-80'
  const style = { background: 'rgba(255,255,255,0.05)', color: 'var(--ink)', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.2)' }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={X_URL} target="_blank" rel="noreferrer" className={cls} style={style}>
        <XIcon /> Follow on X
      </a>
      <a href={TG_URL} target="_blank" rel="noreferrer" className={cls} style={style}>
        <TgIcon /> Telegram
      </a>
    </div>
  )
}

function SplitMock({ slide }: { slide: typeof SLIDES[number] }) {
  return (
    <div className="surface-hero rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.65rem] font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)', letterSpacing: '0.12em' }}>{slide.kicker}</p>
        <span className="rounded-full px-2.5 py-1 text-[0.65rem] font-semibold" style={{ background: 'rgba(52,211,153,0.12)', color: 'var(--emerald)' }}>Live</span>
      </div>
      <h3 className="display mt-3 text-2xl font-bold" style={{ color: 'var(--ink)', letterSpacing: '-0.03em' }}>{slide.title}</h3>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{slide.body}</p>
      <div className="mt-5 space-y-2">
        {slide.rows.map(r => (
          <div key={r.who} className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={{ background: 'rgba(0,0,0,0.28)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)' }}>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold" style={{ background: 'rgba(245,200,66,0.12)', color: 'var(--accent)' }}>
              {r.who.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold" style={{ color: 'var(--ink)' }}>{r.who}</p>
              <p className="text-xs" style={{ color: 'var(--subtle)' }}>{r.tag}</p>
            </div>
            {r.pct && <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--muted)' }}>{r.pct}</span>}
            <span className="display text-sm font-bold tabular-nums" style={{ color: '#F2CC66' }}>{r.amt}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs" style={{ color: 'var(--subtle)' }}>{slide.foot}</p>
    </div>
  )
}

export function LandingPage({ onOpen, onStart }: { onOpen: () => void; onStart: () => void }) {
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (reduced || paused) return
    const id = window.setInterval(() => setSlide(n => (n + 1) % SLIDES.length), 5600)
    return () => window.clearInterval(id)
  }, [paused, reduced])

  const prev = () => setSlide(n => (n + SLIDES.length - 1) % SLIDES.length)
  const next = () => setSlide(n => (n + 1) % SLIDES.length)

  return (
    <div className="min-h-dvh" style={{ background: 'var(--bg-gradient)', color: 'var(--ink)' }}>
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ background: 'radial-gradient(900px 480px at 80% -10%, rgba(245,200,66,0.14), transparent 55%), radial-gradient(700px 400px at -10% 20%, rgba(61,123,255,0.12), transparent 50%)' }} />

      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 lg:px-8"
        style={{ background: 'rgba(12,12,12,0.82)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', borderBottom: '1px solid rgba(245,200,66,0.10)' }}
      >
        <a href="#top" className="shrink-0"><Logo /></a>
        <nav className="hidden items-center gap-6 text-sm font-medium lg:flex" style={{ color: 'var(--muted)' }}>
          <a href="#product" className="hover:text-white">Product</a>
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#stories" className="hover:text-white">In use</a>
          <a href="#networks" className="hover:text-white">Networks</a>
          <a href="#community" className="hover:text-white">Community</a>
        </nav>
        <div className="flex items-center gap-2">
          <a href={X_URL} target="_blank" rel="noreferrer" aria-label="PaySplit on X" className="hidden size-10 items-center justify-center rounded-full sm:flex" style={{ color: 'var(--ink)', background: 'rgba(255,255,255,0.05)' }}><XIcon /></a>
          <a href={TG_URL} target="_blank" rel="noreferrer" aria-label="PaySplit on Telegram" className="hidden size-10 items-center justify-center rounded-full sm:flex" style={{ color: 'var(--ink)', background: 'rgba(255,255,255,0.05)' }}><TgIcon /></a>
          <button onClick={onOpen} className="btn-gold inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold">
            Open app <ArrowRight className="size-4" />
          </button>
        </div>
      </header>

      <main id="top">
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-8 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pt-20">
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
            <motion.p variants={fade} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.28)' }}>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: 'var(--emerald)' }} />
                <span className="relative inline-flex size-2 rounded-full" style={{ background: 'var(--emerald)' }} />
              </span>
              Mainnet · Arc, Base, Arbitrum
            </motion.p>
            <motion.h1 variants={fade} className="display mt-5 text-4xl font-bold leading-[1.02] sm:text-6xl" style={{ letterSpacing: '-0.045em' }}>
              Split USDC.<br />
              <span style={{ background: 'var(--gold-grad)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Pay everyone at once.</span>
            </motion.h1>
            <motion.p variants={fade} className="mt-5 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: 'var(--muted)' }}>
              Name a split, give each person a percentage, deposit USDC, and distribute in one transaction. Bridge between networks, earn STR, and on Base watch protocol fees reach a public stock treasury.
            </motion.p>
            <motion.div variants={fade} className="mt-7 flex flex-wrap items-center gap-3">
              <button onClick={onStart} className="btn-gold inline-flex min-h-12 items-center gap-2 rounded-2xl px-6 text-sm font-bold">
                Get started <ArrowRight className="size-4" />
              </button>
              <button onClick={onOpen} className="btn-ghost inline-flex min-h-12 items-center gap-2 rounded-2xl px-6 text-sm font-semibold">
                Open app
              </button>
            </motion.div>
            <motion.div variants={fade} className="mt-6">
              <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>Follow the protocol</p>
              <SocialLinks />
            </motion.div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }} className="relative">
            <motion.div
              animate={reduced ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10"
            >
              <SplitMock slide={SLIDES[0]} />
            </motion.div>
            <motion.div
              animate={reduced ? undefined : { y: [0, 10, 0] }}
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-2 top-8 z-20 hidden rounded-2xl px-3 py-2 sm:block"
              style={{ background: 'rgba(16,16,16,0.9)', border: '1px solid rgba(245,200,66,0.28)', boxShadow: '0 12px 40px rgba(0,0,0,0.45)' }}
            >
              <p className="text-[0.62rem] font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>Award</p>
              <p className="display text-lg font-bold" style={{ color: 'var(--accent)' }}>+12 STR</p>
            </motion.div>
            <motion.div
              animate={reduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-1 bottom-10 z-20 hidden items-center gap-2 rounded-2xl px-3 py-2 sm:flex"
              style={{ background: 'rgba(16,16,16,0.9)', border: '1px solid rgba(61,123,255,0.35)' }}
            >
              <LogoMark size={28} id="ps-hero-mark" />
              <div>
                <p className="text-xs font-semibold">3 networks</p>
                <p className="text-[0.65rem]" style={{ color: 'var(--subtle)' }}>Same wallet</p>
              </div>
            </motion.div>
          </motion.div>
        </section>

        <div className="marquee relative mt-6 overflow-hidden border-y py-3" style={{ borderColor: 'rgba(245,200,66,0.12)', background: 'rgba(255,255,255,0.02)' }}>
          <div className="marquee-track">
            {[...TICKER, ...TICKER].map((item, i) => (
              <span key={`${item}-${i}`} className="mx-4 flex items-center gap-4 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--muted)' }}>
                <span style={{ color: 'var(--accent)' }}>◆</span>{item}
              </span>
            ))}
          </div>
        </div>

        <section id="product" className="mx-auto max-w-6xl px-4 py-16 lg:px-8 lg:py-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>The product</p>
              <h2 className="display mt-2 text-3xl font-bold sm:text-4xl" style={{ letterSpacing: '-0.03em' }}>A busy desk for shared money.</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              Splits, names, bridge, points, and the Base treasury live in one app. Each network keeps its own balances.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <motion.article
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: i * 0.05, duration: 0.45 }}
                className="surface rounded-3xl p-5"
              >
                <div className="flex size-10 items-center justify-center rounded-2xl" style={{ background: 'rgba(245,200,66,0.10)', color: 'var(--accent)' }}>
                  <f.icon className="size-4" />
                </div>
                <p className="mt-4 text-[0.65rem] font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>{f.kicker}</p>
                <h3 className="display mt-1 text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{f.body}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 pb-8 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>How it works</p>
          <h2 className="display mt-2 text-3xl font-bold sm:text-4xl" style={{ letterSpacing: '-0.03em' }}>Four steps. Then it is on-chain.</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-4">
            {STEPS.map(s => (
              <div key={s.n} className="rounded-3xl p-5" style={{ background: 'rgba(255,255,255,0.03)', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.12)' }}>
                <p className="display text-2xl font-bold" style={{ color: 'var(--accent)' }}>{s.n}</p>
                <h3 className="mt-3 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="stories" className="mx-auto max-w-6xl px-4 py-16 lg:px-8" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>In use</p>
              <h2 className="display mt-2 text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>What people open it for.</h2>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={prev} aria-label="Previous" className="flex size-10 items-center justify-center rounded-full" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink)' }}><ChevronLeft className="size-4" /></button>
              <button type="button" onClick={next} aria-label="Next" className="flex size-10 items-center justify-center rounded-full" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--ink)' }}><ChevronRight className="size-4" /></button>
            </div>
          </div>
          <div className="grid items-center gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <AnimatePresence mode="wait">
                <motion.div key={slide} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.35 }}>
                  <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>{SLIDES[slide].kicker}</p>
                  <h3 className="display mt-2 text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>{SLIDES[slide].title}</h3>
                  <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{SLIDES[slide].body}</p>
                </motion.div>
              </AnimatePresence>
              <div className="mt-6 flex gap-2">
                {SLIDES.map((s, i) => (
                  <button key={s.kicker} type="button" aria-label={s.kicker} onClick={() => setSlide(i)} className="h-1.5 rounded-full transition-all" style={{ width: i === slide ? 28 : 10, background: i === slide ? 'var(--accent)' : 'rgba(255,255,255,0.16)' }} />
                ))}
              </div>
              <button onClick={onStart} className="btn-gold mt-8 inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 text-sm font-bold">
                Start a split <ArrowRight className="size-4" />
              </button>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={slide} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
                <SplitMock slide={SLIDES[slide]} />
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <section id="networks" className="mx-auto max-w-6xl px-4 pb-8 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Networks</p>
          <h2 className="display mt-2 max-w-2xl text-3xl font-bold" style={{ letterSpacing: '-0.03em' }}>Three mainnets. Balances stay where you put them.</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {NETWORKS.map(n => (
              <article key={n.name} className="surface rounded-3xl p-5">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: n.color, boxShadow: `0 0 12px ${n.color}` }} />
                  <h3 className="display text-xl font-bold">{n.name}</h3>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>{n.gas}</p>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{n.note}</p>
              </article>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              ['Fee today', '0.32%', 'Quoted before you sign. Hard cap 5%.'],
              ['Base stock share', '30%', 'Of protocol fees, after you send them on.'],
              ['Recipients', '20', 'Shares are basis points and must total 100%.'],
            ].map(([k, v, d]) => (
              <div key={k} className="rounded-3xl p-5" style={{ background: 'linear-gradient(180deg, rgba(245,200,66,0.08), rgba(255,255,255,0.02))', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.16)' }}>
                <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--subtle)' }}>{k}</p>
                <p className="display mt-2 text-3xl font-bold" style={{ color: 'var(--accent)' }}>{v}</p>
                <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="community" className="mx-auto max-w-6xl px-4 py-16 lg:px-8">
          <div className="surface-hero overflow-hidden rounded-[2rem] p-6 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Community</p>
                <h2 className="display mt-2 text-3xl font-bold sm:text-4xl" style={{ letterSpacing: '-0.03em' }}>Follow the splits as they happen.</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--muted)' }}>
                  Product notes, payouts, and the leaderboard conversation live on X and Telegram. Both are @use_splitter.
                </p>
                <div className="mt-6"><SocialLinks large /></div>
              </div>
              <div className="grid gap-3">
                <a href={X_URL} target="_blank" rel="noreferrer" className="rounded-3xl p-5 transition-transform hover:-translate-y-0.5" style={{ background: 'rgba(0,0,0,0.35)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
                  <div className="flex items-center gap-2 font-semibold"><XIcon /> @use_splitter</div>
                  <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Follow on X for launches, routes, and the public board.</p>
                </a>
                <a href={TG_URL} target="_blank" rel="noreferrer" className="rounded-3xl p-5 transition-transform hover:-translate-y-0.5" style={{ background: 'rgba(0,0,0,0.35)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
                  <div className="flex items-center gap-2 font-semibold"><TgIcon /> @use_splitter</div>
                  <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Join Telegram to talk splits, bridges, and STR.</p>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 lg:px-8">
          <div className="rounded-[2rem] px-6 py-12 text-center sm:px-12" style={{ background: 'linear-gradient(135deg, rgba(245,200,66,0.16), rgba(255,255,255,0.03) 45%, rgba(61,123,255,0.12))', boxShadow: 'inset 0 0 0 1px rgba(245,200,66,0.22)' }}>
            <h2 className="display text-3xl font-bold sm:text-5xl" style={{ letterSpacing: '-0.04em' }}>Put the money on a split.</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
              Connect a wallet, pick a network, and pay the room in one transaction. A shared link opens that split directly.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button onClick={onStart} className="btn-gold inline-flex min-h-12 items-center gap-2 rounded-2xl px-6 text-sm font-bold">Get started</button>
              <button onClick={onOpen} className="btn-ghost inline-flex min-h-12 items-center gap-2 rounded-2xl px-6 text-sm font-semibold">Open app</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t px-4 py-8 lg:px-8" style={{ borderColor: 'rgba(245,200,66,0.10)' }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <SocialLinks />
          <p className="text-xs" style={{ color: 'var(--subtle)' }}>Mainnet USDC. Not an audit. Read the fee before you sign.</p>
        </div>
      </footer>
    </div>
  )
}
