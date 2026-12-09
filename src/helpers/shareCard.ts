/**
 * Draws the shareable PNG card in the browser (no server). 1200x630 at 2x, the size X, Telegram and Discord
 * show best. Everything on the card is real data passed in by the caller.
 */
import { CHAIN_COLOR, recipientColor } from '@/components/ui'

export interface CardRecipient { label: string; addr: string; bps: number }

export interface CardData {
  kind: 'split' | 'payout' | 'deposit' | 'rank'
  chainKey: string
  chainLabel: string
  splitName: string
  splitId: string
  recipients: CardRecipient[]
  /** Headline number, already formatted, e.g. "1,250.00". */
  amount: string
  /** Small line under the number. */
  detail: string
  /** Right side of the footer (date, tx). */
  footer: string
  /** Site host shown bottom left. */
  host: string
  /** Unit after the headline number (defaults to USDC). */
  unit?: string
  /** Line under the title (defaults to "Split #id · network"). */
  subtitle?: string
  /** Replaces the recipients panel with a ranked list (used by the rank card). */
  panel?: { title: string; rows: { label: string; value: string; strong?: boolean }[] }
}

const W = 1200
const H = 630
const SCALE = 2
const GOLD = '#F5C842'
const SG = '"Space Grotesk", "DM Sans", system-ui, sans-serif'
const DM = '"DM Sans", system-ui, sans-serif'
const MONO = '"JetBrains Mono", Menlo, monospace'

const KIND_LABEL = { split: 'SPLIT', payout: 'PAYOUT RECEIPT', deposit: 'DEPOSIT RECEIPT', rank: 'STR RANK' } as const
const STAT_LABEL = { split: 'BALANCE', payout: 'PAID OUT', deposit: 'ADDED TO SPLIT', rank: 'TOTAL STR' } as const
const MEDAL = ['#F5C842', '#D3D8DF', '#D08A4E'] as const

type Ctx = CanvasRenderingContext2D

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

function fit(c: Ctx, text: string, maxW: number): string {
  if (c.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && c.measureText(`${t}…`).width > maxW) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

/** Letter-spaced text (canvas letterSpacing is not supported everywhere). */
function spaced(c: Ctx, text: string, x: number, y: number, gap: number, align: 'left' | 'right' = 'left') {
  const widths = [...text].map(ch => c.measureText(ch).width)
  const total = widths.reduce((s, w) => s + w + gap, 0) - gap
  let cx = align === 'right' ? x - total : x
  c.textAlign = 'left'
  ;[...text].forEach((ch, i) => { c.fillText(ch, cx, y); cx += widths[i] + gap })
}

function shortAddr(a: string) { return `${a.slice(0, 6)}…${a.slice(-4)}` }

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load(`700 52px ${SG}`), document.fonts.load(`500 20px ${DM}`),
      document.fonts.load(`700 20px ${DM}`), document.fonts.load(`500 16px ${MONO}`),
    ])
    await document.fonts.ready
  } catch { /* fall back to system fonts */ }
}

function drawLogo(c: Ctx, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  const g = c.createLinearGradient(0, 0, size, size)
  g.addColorStop(0, 'rgba(245,200,66,0.30)'); g.addColorStop(1, 'rgba(245,200,66,0.06)')
  rr(c, 0, 0, size, size, size * 0.3); c.fillStyle = g; c.fill()
  c.strokeStyle = 'rgba(245,200,66,0.5)'; c.lineWidth = 1.2; c.stroke()
  const s = (size * 0.62) / 24
  c.translate(size * 0.19, size * 0.19)
  c.scale(s, s)
  const gg = c.createLinearGradient(0, 0, 0, 24)
  gg.addColorStop(0, '#FFE9A6'); gg.addColorStop(1, GOLD)
  c.strokeStyle = gg; c.fillStyle = gg; c.lineWidth = 2.2; c.lineCap = 'round'
  for (const d of ['M12 4.6V10', 'M12 10c0 3.2-6 3.2-6 7.4', 'M12 10c0 3.2 6 3.2 6 7.4']) c.stroke(new Path2D(d))
  for (const [cx, cy] of [[12, 3.7], [6, 19], [18, 19]]) { c.beginPath(); c.arc(cx, cy, 1.9, 0, Math.PI * 2); c.fill() }
  c.restore()
}

export async function renderShareCard(d: CardData): Promise<Blob> {
  await loadFonts()
  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const c = canvas.getContext('2d')
  if (!c) throw new Error('Canvas is not available in this browser')
  c.scale(SCALE, SCALE)
  c.textBaseline = 'alphabetic'

  const chainColor = CHAIN_COLOR[d.chainKey] ?? GOLD

  // Background
  c.fillStyle = '#0a0a0b'; c.fillRect(0, 0, W, H)
  let g = c.createRadialGradient(1100, 60, 0, 1100, 60, 620)
  g.addColorStop(0, 'rgba(245,200,66,0.22)'); g.addColorStop(1, 'rgba(245,200,66,0)')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  g = c.createRadialGradient(80, 600, 0, 80, 600, 520)
  g.addColorStop(0, `${chainColor}33`); g.addColorStop(1, `${chainColor}00`)
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  rr(c, 24, 24, W - 48, H - 48, 30); c.strokeStyle = 'rgba(245,200,66,0.24)'; c.lineWidth = 1.5; c.stroke()

  // Brand
  drawLogo(c, 60, 54, 52)
  c.fillStyle = '#fff'; c.font = `700 30px ${SG}`; c.textAlign = 'left'
  c.fillText('Pay', 124, 86)
  const payW = c.measureText('Pay').width
  c.fillStyle = GOLD; c.fillText('Split', 124 + payW, 86)
  c.fillStyle = '#b8b8b8'; c.font = `600 11px ${DM}`; spaced(c, 'PROTOCOL', 125, 106, 4.2)

  // Network pill
  c.font = `700 18px ${DM}`
  const pw = c.measureText(d.chainLabel).width + 56
  rr(c, W - 60 - pw, 56, pw, 42, 21); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fill()
  c.strokeStyle = `${chainColor}88`; c.lineWidth = 1.2; c.stroke()
  c.beginPath(); c.arc(W - 60 - pw + 24, 77, 6, 0, Math.PI * 2); c.fillStyle = chainColor; c.fill()
  c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(d.chainLabel, W - 60 - pw + 40, 83)

  // Left: title + headline number
  c.fillStyle = GOLD; c.font = `700 14px ${DM}`; spaced(c, KIND_LABEL[d.kind], 60, 190, 3.2)
  c.fillStyle = '#fff'; c.font = `700 52px ${SG}`; c.textAlign = 'left'
  c.fillText(fit(c, d.splitName, 520), 60, 250)
  c.fillStyle = '#b8b8b8'; c.font = `500 20px ${DM}`
  c.fillText(d.subtitle ?? `Split #${d.splitId} · ${d.chainLabel}`, 60, 286)

  c.fillStyle = '#a0a0a0'; c.font = `700 13px ${DM}`; spaced(c, STAT_LABEL[d.kind], 60, 360, 3)
  let size = 78
  c.font = `700 ${size}px ${SG}`
  while (c.measureText(d.amount).width > 360 && size > 40) { size -= 4; c.font = `700 ${size}px ${SG}` }
  c.fillStyle = '#fff'; c.fillText(d.amount, 60, 360 + 12 + size * 0.82)
  const numW = c.measureText(d.amount).width
  c.fillStyle = GOLD; c.font = `600 28px ${SG}`; c.fillText(d.unit ?? 'USDC', 60 + numW + 14, 360 + 12 + size * 0.82)
  c.fillStyle = '#c8c8c8'; c.font = `500 20px ${DM}`
  c.fillText(fit(c, d.detail, 540), 60, 360 + 12 + size * 0.82 + 44)

  // Right: recipients card
  const cx = 640, cy = 150, cw = 500, ch = 380
  rr(c, cx, cy, cw, ch, 28); c.fillStyle = 'rgba(255,255,255,0.045)'; c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 1.2; c.stroke()
  if (d.panel) {
    c.fillStyle = '#a0a0a0'; c.font = `700 13px ${DM}`; spaced(c, d.panel.title, cx + 32, cy + 48, 3)
    d.panel.rows.slice(0, 6).forEach((r, i) => {
      const y = cy + 106 + i * 46
      const medal = i < 3 ? MEDAL[i] : null
      c.beginPath(); c.arc(cx + 46, y - 7, 14, 0, Math.PI * 2)
      c.fillStyle = medal ? `${medal}30` : 'rgba(255,255,255,0.08)'; c.fill()
      c.fillStyle = medal ?? '#c8c8c8'; c.font = `700 15px ${SG}`; c.textAlign = 'center'; c.fillText(String(i + 1), cx + 46, y - 2)
      c.textAlign = 'left'; c.fillStyle = r.strong ? GOLD : '#fff'; c.font = `500 19px ${MONO}`
      c.fillText(fit(c, r.label, 220), cx + 74, y)
      c.textAlign = 'right'; c.fillStyle = r.strong ? GOLD : '#fff'; c.font = `700 22px ${SG}`
      c.fillText(r.value, cx + cw - 32, y)
    })
  } else {
    c.fillStyle = '#a0a0a0'; c.font = `700 13px ${DM}`; spaced(c, 'RECIPIENTS', cx + 32, cy + 48, 3)
    c.fillStyle = GOLD; c.font = `700 15px ${DM}`; c.textAlign = 'right'; c.fillText(String(d.recipients.length), cx + cw - 32, cy + 48)

    const barX = cx + 32, barY = cy + 72, barW = cw - 64
    rr(c, barX, barY, barW, 14, 7); c.save(); c.clip()
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(barX, barY, barW, 14)
    let off = 0
    d.recipients.forEach((r, i) => {
      const w = (r.bps / 10000) * barW
      c.fillStyle = recipientColor(i); c.fillRect(barX + off, barY, Math.max(w - 2, 1), 14); off += w
    })
    c.restore()

    const shown = d.recipients.slice(0, d.recipients.length > 5 ? 4 : 5)
    shown.forEach((r, i) => {
      const y = cy + 134 + i * 44
      c.beginPath(); c.arc(cx + 40, y - 7, 6, 0, Math.PI * 2); c.fillStyle = recipientColor(i); c.fill()
      c.fillStyle = '#fff'; c.font = `600 20px ${DM}`; c.textAlign = 'left'
      c.fillText(fit(c, r.label || shortAddr(r.addr), 270), cx + 60, y)
      const pct = r.bps / 100
      c.fillStyle = GOLD; c.font = `700 22px ${SG}`; c.textAlign = 'right'
      c.fillText(`${Number.isInteger(pct) ? pct : pct.toFixed(2).replace(/0+$/, '')}%`, cx + cw - 32, y)
    })
    if (d.recipients.length > 5) {
      c.fillStyle = '#a0a0a0'; c.font = `500 18px ${DM}`; c.textAlign = 'left'
      c.fillText(`+ ${d.recipients.length - 4} more recipients`, cx + 60, cy + 134 + 4 * 44)
    }

  }

  // Footer
  c.fillStyle = '#9a9a9a'; c.font = `500 16px ${MONO}`; c.textAlign = 'left'; c.fillText(d.host, 60, 578)
  c.textAlign = 'right'; c.fillText(d.footer, W - 60, 578)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/png')
  })
}
