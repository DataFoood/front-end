'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { m, useInView } from 'motion/react'
import { Heart } from 'lucide-react'

const PHOTOS = [
  { src: '/images/fresh-pasta.webp', alt: 'Massa fresca com tomates e manjericão' },
  { src: '/images/coffee-moment.webp', alt: 'Uma pausa para o café' },
  { src: '/images/shared-table.webp', alt: 'Pratos e acompanhamentos para compartilhar' },
]
const visibility = (notify: () => void) => { document.addEventListener('visibilitychange', notify); return () => document.removeEventListener('visibilitychange', notify) }
const reducedMotion = (notify: () => void) => { const media = matchMedia('(prefers-reduced-motion: reduce)'); media.addEventListener('change', notify); return () => media.removeEventListener('change', notify) }

export function InspirationDeck() {
  const ref = useRef<HTMLButtonElement>(null)
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [front, setFront] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [paused, setPaused] = useState(false)
  const visible = useInView(ref)
  const reduced = useSyncExternalStore(reducedMotion, () => matchMedia('(prefers-reduced-motion: reduce)').matches, () => true)
  const foreground = useSyncExternalStore(visibility, () => document.visibilityState === 'visible', () => false)

  const cycle = useCallback(() => {
    if (pending.current) return
    if (reduced) { setFront(value => (value + 1) % PHOTOS.length); return }
    setLeaving(true)
    pending.current = setTimeout(() => {
      setFront(value => (value + 1) % PHOTOS.length)
      setLeaving(false)
      pending.current = null
    }, 480)
  }, [reduced])

  useEffect(() => {
    if (!visible || reduced || paused || !foreground) return
    const timer = setInterval(cycle, 4200)
    return () => clearInterval(timer)
  }, [visible, reduced, paused, foreground, cycle])
  useEffect(() => () => { if (pending.current) clearTimeout(pending.current) }, [])

  return <button ref={ref} type="button" aria-label="Trocar foto de inspiração" onClick={cycle}
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => { if (document.activeElement !== ref.current) setPaused(false) }}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
    className="absolute -left-1 bottom-2 isolate aspect-[0.8] w-[40%] rounded-2xl text-left outline-offset-8 focus-visible:outline-2 focus-visible:outline-rust sm:-left-3">
    {PHOTOS.map((photo, index) => {
      const depth = (index - front + PHOTOS.length) % PHOTOS.length
      const outgoing = depth === 0 && leaving
      return <m.span key={photo.src} aria-hidden={depth !== 0} data-card-depth={depth}
        initial={false} animate={{ x: outgoing ? 85 : depth * 3, y: outgoing ? -16 : depth * -7,
          rotate: outgoing ? 16 : [-6, 5, -12][depth], scale: outgoing ? 1.035 : 1 - depth * 0.045 }}
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 155, damping: 21 }}
        style={{ zIndex: 3 - depth }} className="absolute inset-0 flex flex-col rounded-2xl border border-line-warm bg-paper p-2.5 shadow-xl shadow-ink/15">
        <span className="relative block min-h-0 flex-1 overflow-hidden rounded-xl"><Image src={photo.src} alt={depth === 0 ? photo.alt : ''} fill sizes="(max-width: 639px) 36vw, 190px" className="object-cover" /></span>
        <span className="flex shrink-0 items-center justify-between gap-1 px-1 pb-1 pt-3"><span className="text-xs font-medium">Deu vontade?</span><Heart size={15} className="text-rust" aria-hidden /></span>
      </m.span>
    })}
  </button>
}
