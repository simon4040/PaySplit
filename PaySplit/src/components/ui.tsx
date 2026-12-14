/** Small shared UI helpers: motion presets, loading skeleton, and a focus trap for dialogs. */
import { useEffect, useRef, type RefObject } from 'react'

export const springs = {
  snappy: { type: 'spring', stiffness: 420, damping: 32 } as const,
  gentle: { type: 'spring', stiffness: 300, damping: 26 } as const,
  sheet: { type: 'spring', stiffness: 400, damping: 36 } as const,
}

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.24, ease: [0.25, 0.1, 0.25, 1.0] as [number, number, number, number] },
}

/** Recipient colours, in order. Used for the share bar, row accents and the share card. */
export const RECIPIENT_COLORS = ['#F5C842', '#34D399', '#60A5FA', '#A78BFA', '#FB7185', '#F59E0B', '#2DD4BF', '#F472B6'] as const
export const recipientColor = (i: number): string => RECIPIENT_COLORS[i % RECIPIENT_COLORS.length]

export const CHAIN_COLOR: Record<string, string> = { arc: '#8B7CFF', base: '#3D7BFF', arbitrum: '#28B8F0' }

export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden className={`skeleton rounded-2xl ${className}`} style={style} />
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'

/**
 * Dialog behaviour: moves focus in when it opens, keeps Tab inside, closes on Escape,
 * and gives focus back to whatever opened it.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  // Keep the latest onClose without restarting the trap (parents re-render on every data refresh)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const node = ref.current
    const first = node?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return }
      if (e.key !== 'Tab' || !node) return
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null)
      if (items.length === 0) return
      const a = items[0]
      const z = items[items.length - 1]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [open, ref])
}
