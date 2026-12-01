'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { useConfirm } from '@/components/ConfirmDialog'
import { RequireAuth } from '@/components/RequireAuth'
import { SiteFooter, SiteHeader } from '@/components/SiteHeader'
import { EmptyState, LoadMore, PageLoader } from '@/components/ui'
import { api, errorMessage } from '@/lib/api'
import type { ManagedRestaurant, ManagedUser } from '@/lib/types'
import { usePaginated } from '@/lib/usePaginated'

function SearchForm({ initial, onSearch, restaurants }: { initial: string; onSearch: (q: string) => void; restaurants: boolean }) {
  const [value, setValue] = useState(initial)
  function submit(event: FormEvent) { event.preventDefault(); onSearch(value.trim()) }
  return <form onSubmit={submit} role="search" className="flex flex-col gap-3 sm:flex-row">
    <label className="relative flex-1">
      <span className="sr-only">{restaurants ? 'Buscar restaurante ou dono' : 'Buscar nome ou e-mail'}</span>
      <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-3.5 text-muted" />
      <input className="input pl-11" type="search" value={value} onChange={e => setValue(e.target.value)} maxLength={120} placeholder={restaurants ? 'Restaurante, nome ou e-mail do dono' : 'Nome ou e-mail do usuário'} />
    </label>
    <button type="submit" className="btn-primary">Buscar</button>
  </form>
}

function Management() {
  const params = useSearchParams()
  const router = useRouter()
  const restaurants = params.get('aba') === 'restaurantes'
  const query = params.get('q') || ''
  const withoutPhoto = restaurants && params.get('sem_foto') === '1'
  const owner = restaurants && /^\d+$/.test(params.get('dono') || '') ? Number(params.get('dono')) : undefined
  const ownerName = params.get('nome') || `Usuário #${owner}`
  const users = usePaginated<ManagedUser>(restaurants ? null : '/api/management/users/', { q: query })
  const places = usePaginated<ManagedRestaurant>(restaurants ? '/api/management/restaurants/' : null, { q: query, owner, without_photo: withoutPhoto || undefined })
  const list = restaurants ? places : users
  const { confirm, confirmation } = useConfirm()
  const locked = useRef(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState('')

  function navigate(next: { restaurants: boolean; q?: string; owner?: number; name?: string; withoutPhoto?: boolean }) {
    const search = new URLSearchParams()
    if (next.restaurants) search.set('aba', 'restaurantes')
    if (next.q) search.set('q', next.q)
    if (next.withoutPhoto) search.set('sem_foto', '1')
    if (next.owner) { search.set('dono', String(next.owner)); if (next.name) search.set('nome', next.name) }
    setNotice(''); setFailure('')
    router.replace(`/administracao${search.size ? `?${search}` : ''}`, { scroll: false })
  }

  async function remove(item: ManagedUser | ManagedRestaurant, restaurant: boolean) {
    if (locked.current) return
    locked.current = true
    try {
      const accepted = await confirm({
        title: `Excluir ${restaurant ? 'restaurante' : 'usuário'}?`,
        description: restaurant
          ? `${item.name} sairá do catálogo e das recomendações. As campanhas deste restaurante também serão canceladas.`
          : `A conta de ${item.name} será encerrada e suas sessões serão revogadas. Os restaurantes deste usuário sairão do catálogo, suas campanhas serão canceladas e seus comentários serão removidos.`,
        confirmLabel: restaurant ? 'Excluir restaurante' : 'Excluir usuário', tone: 'danger',
      })
      if (!accepted) return
      setBusy(true); setFailure(''); setNotice('')
      await api(`/api/management/${restaurant ? 'restaurants' : 'users'}/${item.id}/`, { method: 'DELETE' })
      if (restaurant) places.update(rows => rows.filter(row => row.id !== item.id))
      else users.update(rows => rows.filter(row => row.id !== item.id))
      // Reconta a outra lista quando o administrador voltar à aba.
      setNotice(`${restaurant ? 'Restaurante excluído' : 'Conta encerrada'}: ${item.name}.`)
    } catch (err) { setFailure(errorMessage(err)) }
    finally { locked.current = false; setBusy(false) }
  }

  return <div className="flex min-h-dvh flex-col">
    <SiteHeader />
    <main className="section-wrap w-full flex-1 pb-20 pt-10 sm:pt-14">
      <div className="mb-9 max-w-2xl">
        <p className="eyebrow mb-4 flex items-center gap-2"><ShieldCheck size={16} aria-hidden /> Área restrita</p>
        <h1 className="mb-4 font-serif text-[clamp(34px,5vw,52px)] tracking-[-0.035em]">Administração</h1>
        <p className="text-sm leading-7 text-ink-600">Cuide de quem participa do DataFood. Encontre uma conta, veja os restaurantes vinculados e remova os que descumprirem as regras.</p>
      </div>
      <nav aria-label="Gerenciar" className="mb-7 flex gap-6 border-b border-line-warm">
        {[false, true].map(tab => <Link key={String(tab)} href={tab ? '/administracao?aba=restaurantes' : '/administracao'} aria-current={restaurants === tab ? 'page' : undefined}
          className={`border-b-2 pb-3 text-sm ${restaurants === tab ? 'border-rust font-medium text-rust' : 'border-transparent text-muted hover:text-ink'}`}>
          {tab ? 'Restaurantes' : 'Usuários'}
        </Link>)}
      </nav>
      {owner && <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-peach/60 px-4 py-3 text-sm">
        <span className="min-w-0 break-words">Restaurantes de <strong>{ownerName}</strong></span>
        <button className="ml-auto inline-flex min-h-10 items-center gap-2 text-rust" onClick={() => navigate({ restaurants: true, q: query, withoutPhoto })}><X size={15} aria-hidden /> Remover filtro</button>
      </div>}
      <SearchForm key={`${restaurants}-${query}`} initial={query} restaurants={restaurants} onSearch={q => navigate({ restaurants, q, owner, name: ownerName, withoutPhoto })} />
      {restaurants && <label className="mt-4 inline-flex min-h-11 items-center gap-3 text-sm text-ink-600"><input type="checkbox" checked={withoutPhoto} onChange={e => navigate({ restaurants, q: query, owner, name: ownerName, withoutPhoto: e.target.checked })} className="h-4 w-4 accent-rust" /> Somente sem foto</label>}
      {notice && <p role="status" className="mt-5 rounded-xl bg-sage/20 p-4 text-sm text-ink">{notice}</p>}
      {failure && <p role="alert" className="mt-5 rounded-xl bg-danger-bg p-4 text-sm text-danger">{failure}</p>}
      <section aria-label={restaurants ? 'Lista de restaurantes' : 'Lista de usuários'} aria-busy={list.loading || busy} className="mt-7">
        {list.loading ? <PageLoader /> : <>
          <p className="mb-4 text-xs text-muted">{list.count} {restaurants ? (list.count === 1 ? 'restaurante encontrado' : 'restaurantes encontrados') : (list.count === 1 ? 'usuário encontrado' : 'usuários encontrados')}</p>
          {list.error && <div role="alert" className="mb-5 rounded-xl border border-line-warm p-5 text-sm"><p>{list.error}</p><button className="btn-ghost mt-3" onClick={list.reload}>Tentar novamente</button></div>}
          {!list.error && list.items.length === 0 && <EmptyState title="Nenhum resultado" text="Tente outro nome ou e-mail, ou remova os filtros da busca." />}
          <div className="divide-y divide-line-warm border-y border-line-warm">
            {restaurants ? places.items.map(place => <article key={place.id} className="flex flex-col gap-5 py-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0 break-words">
                <h2 className="font-serif text-2xl">{place.name}</h2>
                <p className="mt-2 text-sm text-ink-600">{place.owner ? `Dono: ${place.owner.name}` : 'Sem dono vinculado'}</p>
                {place.owner && <p className="mt-1 text-xs text-muted">{place.owner.email}</p>}
                {place.is_demo && <span className="mt-2 inline-block text-xs text-muted">Restaurante demonstrativo</span>}
                {!place.cover_image && <span className="mt-2 block text-xs text-rust">Sem foto cadastrada</span>}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link href={`/administracao/restaurantes/${place.id}?aba=fotos`} className="btn-ghost">Editar cadastro e fotos</Link>
                <Link href={`/restaurante/${place.slug}`} className="btn-ghost">Ver restaurante <ArrowUpRight size={15} aria-hidden /></Link>
                <button disabled={busy} className="btn-ghost text-danger" aria-label={`Excluir restaurante ${place.name}`} onClick={() => remove(place, true)}><Trash2 size={16} aria-hidden /> Excluir</button>
              </div>
            </article>) : users.items.map(person => <article key={person.id} className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 break-words">
                <h2 className="font-serif text-2xl">{person.name}</h2>
                <p className="mt-2 text-sm text-ink-600">{person.email}</p>
                <p className="mt-2 text-xs text-muted">{person.is_staff ? 'Administrador' : person.role === 'owner' ? 'Dono de restaurante' : 'Cliente'} · {person.level >= 2 ? 'PRO' : 'Gratuito'}{!person.is_active ? ' · Conta inativa' : ''}</p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button className="btn-ghost" onClick={() => navigate({ restaurants: true, owner: person.id, name: person.name })}>Ver restaurantes ({person.restaurants_count}) <ArrowUpRight size={15} aria-hidden /></button>
                <button disabled={busy || !person.can_delete} title={!person.can_delete ? 'Esta conta está protegida contra exclusão' : undefined} className="btn-ghost text-danger" aria-label={`Excluir usuário ${person.name}`} onClick={() => remove(person, false)}><Trash2 size={16} aria-hidden /> Excluir</button>
              </div>
            </article>)}
          </div>
          <LoadMore shown={list.items.length} total={list.count} hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} noun={restaurants ? 'restaurantes' : 'usuários'} />
        </>}
      </section>
    </main>
    <SiteFooter />
    {confirmation}
  </div>
}

export default function AdminPage() {
  return <Suspense fallback={<PageLoader />}><RequireAuth admin><Management /></RequireAuth></Suspense>
}
