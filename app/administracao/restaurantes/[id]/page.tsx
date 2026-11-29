'use client'

import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { RequireAuth } from '@/components/RequireAuth'
import { SiteFooter, SiteHeader } from '@/components/SiteHeader'
import { AddressEditor, HoursEditor, MenuEditor, PhotosEditor } from '@/components/painel/Editors'
import { InfoForm } from '@/components/painel/InfoForm'
import { Cover } from '@/components/Illustration'
import { EmptyState, PageLoader } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import type { Restaurant } from '@/lib/types'

const TABS = [['fotos', 'Fotos'], ['info', 'Informações'], ['endereco', 'Endereço'], ['horarios', 'Horários'], ['cardapio', 'Cardápio']]

function Editor() {
  const { id } = useParams<{ id: string }>()
  const params = useSearchParams()
  const tab = TABS.some(([key]) => key === params.get('aba')) ? params.get('aba') : 'fotos'
  const [loaded, setLoaded] = useState<{ id: string; restaurant?: Restaurant; error?: string } | null>(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    api<Restaurant>(`/api/restaurants/${id}/`, { signal: controller.signal })
      .then(restaurant => setLoaded({ id, restaurant }))
      .catch(err => { if (err?.name !== 'AbortError') setLoaded({ id, error: errorMessage(err) }) })
    return () => controller.abort()
  }, [id, reload])
  const current = loaded?.id === id ? loaded : null
  const restaurant = current?.restaurant
  const refresh = () => setReload(value => value + 1)
  return <div className="flex min-h-dvh flex-col">
    <SiteHeader />
    <main className="section-wrap w-full flex-1 pb-20 pt-10">
      <Link href="/administracao?aba=restaurantes" className="mb-8 inline-flex min-h-11 items-center gap-2 text-sm text-rust"><ArrowLeft size={16} aria-hidden /> Voltar aos restaurantes</Link>
      {!current ? <PageLoader /> : !restaurant ? <EmptyState title="Não foi possível abrir o cadastro" text={current.error} action={<button className="btn-primary" onClick={refresh}>Tentar novamente</button>} /> : <>
        <div className="mb-8 flex items-center gap-5">
          <Cover seed={restaurant.id} src={restaurant.cover_image} alt="" className="h-24 w-24 shrink-0 rounded-2xl" />
          <div className="min-w-0"><h1 className="break-words font-serif text-[clamp(28px,4vw,44px)] leading-tight">{restaurant.name}</h1>
            <Link href={`/restaurante/${restaurant.slug}`} className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm text-rust">Ver página pública <ArrowUpRight size={15} aria-hidden /></Link>
          </div>
        </div>
        <nav aria-label="Editar restaurante" className="mb-8 flex flex-wrap gap-x-6 gap-y-3 border-b border-line-warm">
          {TABS.map(([key, title]) => <Link key={key} href={`?aba=${key}`} aria-current={tab === key ? 'page' : undefined} className={`border-b-2 pb-3 text-sm ${tab === key ? 'border-rust text-rust' : 'border-transparent text-muted'}`}>{title}</Link>)}
        </nav>
        <div className="max-w-3xl">
          {current.error && <p role="alert" className="mb-4 text-sm text-danger">{current.error}</p>}
          {tab === 'fotos' && <><p className="mb-5 text-sm leading-7 text-ink-600">Adicione o link público direto da foto e escolha a capa. Fotos enviadas pelo estabelecimento ajudam a apresentar o lugar com fidelidade.</p><PhotosEditor key={id} restaurant={restaurant} onChange={refresh} /></>}
          {tab === 'info' && <InfoForm key={id} restaurant={restaurant} onSaved={refresh} onDeleted={refresh} allowDelete={false} />}
          {tab === 'endereco' && <AddressEditor key={id} restaurant={restaurant} onChange={refresh} />}
          {tab === 'horarios' && <HoursEditor key={id} restaurant={restaurant} onChange={refresh} />}
          {tab === 'cardapio' && <MenuEditor key={id} restaurant={restaurant} onChange={refresh} />}
        </div>
      </>}
    </main><SiteFooter />
  </div>
}

export default function AdminRestaurantPage() {
  return <Suspense fallback={<PageLoader />}><RequireAuth admin><Editor /></RequireAuth></Suspense>
}
