'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import type { User } from '@/lib/types'

export function TasteDialog({ user, busy, onSuggest }: { user: User; busy: boolean; onSuggest: (query: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open])
  return <>
    <button ref={trigger} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-olive px-3 text-xs text-white" onClick={() => { dialog.current?.showModal(); setOpen(true) }}>
      <Sparkles size={14} aria-hidden /> PRO <span className="hidden sm:inline">· Seus gostos</span>
    </button>
    <dialog ref={dialog} aria-labelledby="taste-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md rounded-3xl border border-line bg-paper p-6 text-ink shadow-xl backdrop:bg-ink/50 sm:p-8"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }) }}>
      <div className="mb-5 flex items-center justify-between gap-3"><span className="rounded-full bg-sage px-3 py-1 text-xs text-olive">DataFood PRO</span><button className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-cream-dark" aria-label="Fechar seus gostos" onClick={() => dialog.current?.close()}><X size={18} aria-hidden /></button></div>
      <h2 id="taste-title" className="mb-4 font-serif text-3xl">Seu gosto, seu ponto de partida</h2>
      <p className="text-sm leading-7 text-ink-600">{user.allow_info ? 'Podemos usar seus favoritos e preferências para sugerir lugares. O que você pedir na conversa sempre vem primeiro.' : 'Você pode conversar normalmente. Para incluir seus favoritos e preferências nas sugestões, autorize a personalização no perfil.'}</p>
      {user.allow_info && <button className="btn-accent mt-6 w-full" disabled={busy} onClick={() => { dialog.current?.close(); onSuggest('Sugira algo pelos meus gostos') }}>Sugira algo pelos meus gostos</button>}
      <Link className="mt-5 block py-2 text-sm text-rust underline" href="/perfil?aba=privacidade">{user.allow_info ? 'Ajustar meus gostos e privacidade' : 'Ativar personalização no perfil'}</Link>
    </dialog>
  </>
}
