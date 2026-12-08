/**
 * Share sheet: shows the generated PNG card, the share link, and one-tap actions
 * (share, copy link, save image, copy card + link, X, Telegram).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Copy, Download, ImageIcon, Link2, Loader2, Send, Share2, X } from 'lucide-react'
import { toast } from 'sonner'
import { renderShareCard, type CardData } from '@/helpers/shareCard'
import { buildShareLink } from '@/helpers/share'
import { Skeleton, springs, useFocusTrap } from '@/components/ui'

export interface ShareSheetProps {
  open: boolean
  onClose: () => void
  /** Card content without the host (the sheet adds it from the real link). */
  data: Omit<CardData, 'host'> | null
  /** App path to link to, e.g. "/?chain=base&split=12". */
  path: string
  title: string
  /** Text posted with the link. */
  shareText: string
  fileName: string
}

const sec = 'btn-ghost flex min-h-11 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50'

export function ShareSheet({ open, onClose, data, path, title, shareText, fileName }: ShareSheetProps) {
  const reduce = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  useFocusTrap(panelRef, open, onClose)

  const [link, setLink] = useState('')
  const [blob, setBlob] = useState<Blob | null>(null)
  const [preview, setPreview] = useState('')
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState<'link' | 'card' | null>(null)

  const dataKey = data ? JSON.stringify(data) : ''

  // Resolve the real share link once per open, then draw the card with its host on it.
  useEffect(() => {
    if (!open || !data) return
    let cancelled = false
    let url = ''
    setBlob(null); setPreview(''); setFailed(false)
    void (async () => {
      try {
        const l = await buildShareLink(path)
        if (cancelled) return
        setLink(l)
        const b = await renderShareCard({ ...data, host: new URL(l).host })
        if (cancelled) return
        url = URL.createObjectURL(b)
        setBlob(b); setPreview(url)
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
    // data is captured through dataKey so a re-render with identical content does not redraw the card
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dataKey, path])

  const flash = useCallback((k: 'link' | 'card') => {
    setCopied(k)
    setTimeout(() => setCopied(null), 1800)
  }, [])

  const copyLink = async () => {
    if (!link) return
    try { await navigator.clipboard.writeText(link); flash('link'); toast.success('Link copied') }
    catch { toast.error('Could not copy. Select the link and copy it by hand.') }
  }

  const saveImage = () => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = fileName
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write
  const copyCard = async () => {
    if (!blob || !link) return
    try {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          'image/png': blob,
          'text/plain': new Blob([link], { type: 'text/plain' }),
        })])
      } catch {
        // Some browsers only accept one type per item: copy the image alone.
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      }
      flash('card'); toast.success('Card copied. Paste it anywhere.')
    } catch {
      toast.error('Your browser blocked image copy. Use Save image instead.')
    }
  }

  const nativeShare = async () => {
    if (!blob || !link) return
    const file = new File([blob], fileName, { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title, text: `${shareText} ${link}` })
      else await navigator.share({ title, text: shareText, url: link })
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') void copyLink()
    }
  }

  const open_ = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')
  const postX = () => open_(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(link)}`)
  const postTg = () => open_(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`)

  const hasNativeShare = typeof navigator.share === 'function'
  const ready = !!blob && !!link

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <div className="absolute inset-0" style={{ background: 'rgba(4,4,4,0.82)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }} />
          <motion.div
            ref={panelRef}
            role="dialog" aria-modal="true" aria-label={title}
            className="relative w-full max-w-md overflow-y-auto rounded-t-3xl sm:rounded-3xl"
            style={{
              background: '#141414', border: '1px solid rgba(245,200,66,0.16)',
              boxShadow: '0 32px 80px rgba(0,0,0,0.7)', maxHeight: '92dvh',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }}
            initial={reduce ? false : { y: '100%' }} animate={{ y: 0 }} exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={springs.sheet}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 sm:hidden" aria-hidden>
              <div className="h-1 w-9 rounded-full" style={{ background: 'rgba(255,255,255,0.14)' }} />
            </div>

            <div className="px-5 pb-6 pt-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="display text-lg font-bold" style={{ color: 'var(--ink)', letterSpacing: '-0.02em' }}>{title}</h2>
                <button onClick={onClose} aria-label="Close"
                  className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-white/[0.07]"
                  style={{ color: 'var(--muted)' }}>
                  <X className="size-4" />
                </button>
              </div>

              {/* Card preview (the exact image that gets saved and shared) */}
              <div className="overflow-hidden rounded-2xl" style={{ aspectRatio: '1200 / 630', boxShadow: '0 0 0 1px rgba(245,200,66,0.18), 0 12px 40px rgba(0,0,0,0.5)' }}>
                {preview ? (
                  <img src={preview} alt={`${title} preview`} className="block h-full w-full object-cover" />
                ) : failed ? (
                  <div className="flex h-full items-center justify-center px-6 text-center text-sm" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--muted)' }}>
                    The card could not be drawn in this browser. You can still copy the link below.
                  </div>
                ) : (
                  <Skeleton className="h-full w-full !rounded-none" />
                )}
              </div>

              {/* Link row */}
              <div className="mt-4 flex items-center gap-2 rounded-2xl p-1.5 pl-3.5" style={{ background: 'rgba(255,255,255,0.04)', boxShadow: '0 0 0 1px rgba(245,200,66,0.12)' }}>
                <Link2 className="size-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden />
                <input readOnly value={link || 'Preparing link…'} aria-label="Share link"
                  onFocus={e => e.currentTarget.select()}
                  className="mono min-w-0 flex-1 bg-transparent text-xs outline-none" style={{ color: 'var(--ink-2)' }} />
                <button onClick={() => void copyLink()} disabled={!link}
                  className="btn-gold flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold disabled:opacity-50">
                  {copied === 'link' ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy</>}
                </button>
              </div>

              {/* Actions */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                {hasNativeShare && (
                  <button onClick={() => void nativeShare()} disabled={!ready}
                    className="btn-gold col-span-2 flex min-h-12 items-center justify-center gap-2 rounded-2xl text-sm font-bold disabled:opacity-50">
                    {ready ? <Share2 className="size-4" /> : <Loader2 className="size-4 animate-spin" />}Share card
                  </button>
                )}
                <button onClick={saveImage} disabled={!blob} className={sec}><Download className="size-4" />Save image</button>
                {canCopyImage && (
                  <button onClick={() => void copyCard()} disabled={!ready} className={sec}>
                    {copied === 'card' ? <Check className="size-4" /> : <ImageIcon className="size-4" />}Copy card + link
                  </button>
                )}
                <button onClick={postX} disabled={!link} className={sec}>
                  <span className="flex size-4 items-center justify-center text-[0.8rem] font-black leading-none" aria-hidden>X</span>Post on X
                </button>
                <button onClick={postTg} disabled={!link} className={sec}><Send className="size-4" />Telegram</button>
              </div>
              <p className="mt-3 text-center text-xs" style={{ color: 'var(--subtle)' }}>
                The link opens this exact split. Anyone can view it. Only the people you pay can claim.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
