'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { m } from 'motion/react'
import { ArrowUpRight, MapPin, Utensils } from 'lucide-react'
import { PhotoGallery } from '@/components/PhotoGallery'
import { useConfirm } from '@/components/ConfirmDialog'
import { DetailTelemetry } from '@/components/DetailTelemetry'
import { recordDetailAction } from '@/lib/analytics'
import { Cover } from '@/components/Illustration'
import { CatalogProvenance } from '@/components/CatalogProvenance'
import { FavoriteButton, OpenBadge } from '@/components/RestaurantCard'
import { SiteFooter, SiteHeader } from '@/components/SiteHeader'
import { EmptyState, LoadMore, PageLoader, SectionTitle, Spinner, Stars, TextArea } from '@/components/ui'
import { api, ApiError, errorMessage } from '@/lib/api'
import {
  DAYS,
  formatAddress,
  formatDate,
  formatIntervals,
  formatPhone,
  formatPrice,
  formatRating,
  joinNames,
  priceDetail,
  priceSymbol,
  todayIndex,
  whatsappLink,
} from '@/lib/format'
import type { PublicPromotion, Restaurant, Review } from '@/lib/types'
import { usePaginated } from '@/lib/usePaginated'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const CHANNEL_LABELS: [keyof Restaurant, string][] = [
  ['has_dine_in', 'Salão'],
  ['has_delivery', 'Delivery'],
  ['has_take_out', 'Retirada'],
  ['has_drive_thru', 'Drive-thru'],
  ['has_reservation', 'Aceita reserva'],
  ['accepts_vale_refeicao', 'Vale-refeição'],
  ['accepts_online_order', 'Pedido online'],
]

function ActivePromotions({ restaurant, loggedIn, isOwner }: { restaurant: Restaurant; loggedIn: boolean; isOwner: boolean }) {
  // vitrine: as 5 mais recentes (paginação padrão, uma página)
  const { items } = usePaginated<PublicPromotion>(`/api/restaurants/${restaurant.id}/promotions/active/`, {}, 5)
  if (!items.length) return null

  return (
    <section className="mb-12" aria-label="Promoções">
      <div className="flex flex-col gap-3">
        {items.map(p => (
          <article key={p.id} className="rounded-md border-l-[3px] border-rust bg-white px-5 py-4">
            <p className="eyebrow mb-1">Promoção</p>
            <h2 className="mb-1 text-[16px] font-medium">{p.title}</h2>
            <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink-600">{p.message}</p>
            {(p.coupon_code || p.valid_until) && (
              <p className="mt-2 text-[12px] text-ink-350">
                {p.coupon_code && (
                  <>
                    Cupom <strong className="text-ink">{p.coupon_code}</strong>
                  </>
                )}
                {p.coupon_code && p.valid_until && ' · '}
                {p.valid_until && `${p.coupon_code ? 'válida' : 'Válida'} até ${formatDate(p.valid_until)}`}
              </p>
            )}
          </article>
        ))}
      </div>
      {!isOwner && (
        <p className="mt-3 text-[12px] text-ink-300">
          Quer receber as próximas no Telegram ou por e-mail?{' '}
          {loggedIn ? (
            <Link href="/perfil?aba=promocoes" className="text-rust underline">
              Salve o restaurante e ative as promoções no perfil
            </Link>
          ) : (
            <Link href={`/login?next=/restaurante/${restaurant.slug}`} className="text-rust underline">
              Entre e salve o restaurante
            </Link>
          )}
          .
        </p>
      )}
    </section>
  )
}

function ReviewForm({ restaurantId, onCreated }: { restaurantId: number; onCreated: () => void }) {
  const toast = useToast()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!rating) {
      toast.error('Escolha uma nota de 1 a 5.')
      return
    }
    setSending(true)
    try {
      await api(`/api/restaurants/${restaurantId}/reviews/`, {
        method: 'POST',
        body: { rating, title: title.trim(), description: description.trim() },
      })
      toast.success('Avaliação publicada. Obrigado!')
      setRating(0)
      setTitle('')
      setDescription('')
      onCreated()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 p-5">
      <div>
        <span className="label">Sua nota</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Nota" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-0.5"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" strokeWidth="1.5" className={`stroke-rust ${n <= (hover || rating) ? 'fill-rust' : 'fill-none'}`} aria-hidden>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <input className="input" placeholder="Título (opcional)" maxLength={150} value={title} onChange={e => setTitle(e.target.value)} aria-label="Título" />
      <TextArea label="Comentário (opcional)" value={description} onChange={e => setDescription(e.target.value)} placeholder="Como foi a experiência?" />
      <button type="submit" disabled={sending} className="btn-primary self-start">
        {sending ? <Spinner className="h-4 w-4 border-ink-600 border-t-white" /> : 'Publicar avaliação'}
      </button>
    </form>
  )
}

function Reviews({ restaurant, onChange }: { restaurant: Restaurant; onChange: () => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const { confirm, confirmation } = useConfirm()
  const reviews = usePaginated<Review>(`/api/restaurants/${restaurant.id}/reviews/`, {}, 5)
  const isOwner = !!user && user.id === restaurant.owner

  const changed = () => {
    reviews.reload()
    onChange() // nota média, total e has_reviewed vêm do detalhe
  }

  const deleteReview = async (review: Review) => {
    if (!(await confirm({
      title: 'Excluir sua avaliação?',
      description: 'Sua nota e seu comentário serão removidos da página deste restaurante.',
      confirmLabel: 'Excluir avaliação',
      tone: 'danger',
    }))) return
    try {
      await api(`/api/restaurants/${restaurant.id}/reviews/${review.id}/`, { method: 'DELETE' })
      toast.success('Avaliação excluída.')
      changed()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
      {confirmation}
      <div className="flex flex-col gap-4">
        {reviews.loading && <Spinner />}
        {!reviews.loading && reviews.items.length === 0 && <p className="text-sm text-ink-300">Ainda sem avaliações. Seja o primeiro!</p>}
        {reviews.items.map(rv => (
          <article key={rv.id} className="card p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Stars value={rv.rating} />
              <span className="text-[11px] text-ink-250">
                {rv.author_name} · {formatDate(rv.created_at)}
              </span>
            </div>
            {rv.title && <h3 className="mb-1 text-[15px] font-medium">{rv.title}</h3>}
            {rv.description && <p className="text-sm leading-relaxed text-ink-600">{rv.description}</p>}
            {user && rv.author === user.id && (
              <button onClick={() => deleteReview(rv)} className="mt-3 text-xs text-ink-250 hover:text-error">
                Excluir minha avaliação
              </button>
            )}
          </article>
        ))}
        <LoadMore shown={reviews.items.length} total={reviews.count} hasMore={reviews.hasMore} loading={reviews.loadingMore} onClick={reviews.loadMore} noun="avaliações" />
      </div>
      <div>
        {!user ? (
          <div className="card p-5 text-sm text-ink-500">
            <Link href={`/login?next=/restaurante/${restaurant.slug}`} className="text-rust underline">
              Entre
            </Link>{' '}
            para avaliar este restaurante.
          </div>
        ) : isOwner ? (
          <p className="text-sm text-ink-300">Donos não avaliam o próprio restaurante.</p>
        ) : restaurant.has_reviewed ? (
          <p className="text-sm text-ink-300">Você já avaliou este restaurante.</p>
        ) : (
          <ReviewForm restaurantId={restaurant.id} onCreated={changed} />
        )}
      </div>
    </div>
  )
}

export default function RestaurantePage() {
  const { slug } = useParams<{ slug: string }>()
  const router = useRouter()
  const { user } = useAuth()
  // resultado chaveado pelo slug + contador de recarga (após avaliar/excluir)
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState<{ slug: string; data?: Restaurant; error?: 'not-found' | 'error' } | null>(null)
  const load = useCallback(() => setReloadKey(k => k + 1), [])

  useEffect(() => {
    api<Restaurant>(`/api/restaurants/by-slug/${encodeURIComponent(slug)}/`)
      .then(data => {
        setState({ slug, data })
        document.title = `${data.name} · DataFood`
      })
      .catch(err => setState({ slug, error: err instanceof ApiError && err.status === 404 ? 'not-found' : 'error' }))
  }, [slug, reloadKey])

  const current = state?.slug === slug ? state : null
  const restaurant = current?.data ?? null
  const error = current?.error ?? null

  const body = () => {
    if (error === 'not-found') {
      return (
        <EmptyState
          title="Restaurante não encontrado"
          text="Ele pode ter saído do ar ou o link está incorreto."
          action={
            <Link href="/explorar" className="btn-primary">
              Explorar restaurantes
            </Link>
          }
        />
      )
    }
    if (error) {
      return <EmptyState title="Não foi possível carregar" text="Tente novamente em instantes." action={<button onClick={load} className="btn-primary">Tentar de novo</button>} />
    }
    if (!restaurant) return <PageLoader />

    const r = restaurant
    const today = todayIndex()
    const address = formatAddress(r.address)
    const whats = r.whatsapp_number ? whatsappLink(r.whatsapp_number) : null
    const rating = Number(r.average_rating)
    // editar: dono ou admin; avaliar: o back só barra o dono (admin pode avaliar)
    const canManage = !!user && (user.id === r.owner || user.role === 'admin')
    const isOwner = !!user && user.id === r.owner
    const channels = CHANNEL_LABELS.filter(([k]) => r[k]).map(([, label]) => label)
    const tags = [r.address?.neighborhood, joinNames(r.cuisines), priceSymbol(r.price_ranges), joinNames(r.ambients)].filter(Boolean) as string[]
    const mapsUrl = r.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address!.replace('\n', ', '))}` : null

    return (
      <>
        <button onClick={() => router.back()} className="mb-7 inline-flex items-center gap-1.5 text-[13px] text-ink-350 hover:text-ink">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Voltar
        </button>

        <div className="mb-14 grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} className="relative">
            <Cover src={r.cover_image} seed={r.id} alt={r.name} className="aspect-[0.95] rounded-[28px] rounded-tr-[100px]" />
            {r.address && <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-white/50 bg-paper/95 px-4 py-2.5 text-xs text-ink-700 shadow-sm backdrop-blur-md"><MapPin size={14} className="text-rust" aria-hidden />{[r.address.neighborhood, r.address.city].filter(Boolean).join(', ')}</div>}
          </m.div>
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.15 }}>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <OpenBadge open={r.is_open_now} />
              {rating > 0 && (
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <Stars value={rating} size={12} /> {formatRating(rating)} · {r.total_reviews} {r.total_reviews === 1 ? 'avaliação' : 'avaliações'}
                </span>
              )}
            </div>
            <h1 className="mb-5 font-serif text-[clamp(38px,5vw,58px)] leading-[1.07] tracking-[-0.04em]">{r.name}</h1>
            <DetailTelemetry restaurantId={r.id} />
            <div className="mb-4"><CatalogProvenance restaurant={r} links /></div>
            <p className="mb-6 max-w-md text-[15px] leading-relaxed text-ink-600">{r.description}</p>
            <div className="mb-6 flex flex-wrap gap-2">
              {tags.map(t => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              {whats ? (
                <a href={whats} onClick={() => recordDetailAction(r.id, 'contact_click')} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  {r.has_reservation ? 'Reservar pelo WhatsApp' : 'Falar com o restaurante'}
                </a>
              ) : r.phone ? (
                <a href={`tel:${r.phone}`} onClick={() => recordDetailAction(r.id, 'contact_click')} className="btn-primary">
                  Ligar
                </a>
              ) : null}
              <FavoriteButton restaurantId={r.id} variant="full" />
              {canManage && (
                <Link href={`/painel?r=${r.id}`} className="btn-ghost">
                  Editar no painel
                </Link>
              )}
            </div>
          </m.div>
        </div>

        <ActivePromotions restaurant={r} loggedIn={!!user} isOwner={isOwner} />

        <hr className="mb-12 border-line" />

        <section className="mb-14">
          <SectionTitle title="Bom saber antes de ir" />
          <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-paper sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'ENDEREÇO',
                value: address ?? 'Não informado',
                note: mapsUrl ? (
                  <a href={mapsUrl} onClick={() => recordDetailAction(r.id, 'directions_click')} target="_blank" rel="noopener noreferrer" className="underline">
                    Abrir no mapa
                  </a>
                ) : null,
              },
              { label: 'FAIXA DE PREÇO', value: priceSymbol(r.price_ranges) ?? '—', note: priceDetail(r.price_ranges) },
              { label: 'CONTATO', value: r.phone ? formatPhone(r.phone) : '—', note: r.website ? <a href={r.website} target="_blank" rel="noopener noreferrer" className="underline">Site</a> : r.email || null },
              { label: 'ATENDIMENTO', value: channels.length ? channels.join(' · ') : '—', note: null },
            ].map((item, i) => (
              <div key={item.label} className={`border-line px-5 pb-6 pt-5 ${i > 0 ? 'border-t sm:border-t-0' : ''} ${i % 2 === 1 ? 'sm:border-l' : ''} ${i >= 2 ? 'sm:border-t lg:border-t-0' : ''} ${i > 0 ? 'lg:border-l' : ''}`}>
                <p className="mb-3 text-[10px] tracking-[0.1em] text-ink-200">{item.label}</p>
                <p className="whitespace-pre-line text-[15px] leading-normal">{item.value}</p>
                {item.note && <p className="mt-1 text-xs text-ink-300">{item.note}</p>}
              </div>
            ))}
          </div>
        </section>

        {r.items.length > 0 && (
          <section className="mb-14">
            <SectionTitle title="Destaques do cardápio" eyebrow={`02 / ${r.items.length} pratos`} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {r.items.map((item, i) => (
                <div key={item.id} className="card overflow-hidden transition hover:-translate-y-1 hover:border-rust/25">
                  <div className="px-5 pb-5 pt-5">
                    <span className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${i % 2 ? 'bg-sage text-olive' : 'bg-peach text-rust'}`}><Utensils size={18} strokeWidth={1.5} aria-hidden /></span>
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <span className="text-[15px]">{item.name}</span>
                      {formatPrice(item.price) && <span className="whitespace-nowrap text-[13px] font-medium text-rust">{formatPrice(item.price)}</span>}
                    </div>
                    <p className="text-[13px] leading-relaxed text-ink-500">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
            {r.menu_url && (
              <a href={r.menu_url} onClick={() => recordDetailAction(r.id, 'menu_click')} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-rust underline">
                <span className="inline-flex items-center gap-1.5">Ver cardápio completo <ArrowUpRight size={14} aria-hidden /></span>
              </a>
            )}
          </section>
        )}

        {r.items.length === 0 && r.menu_url && <a href={r.menu_url} onClick={() => recordDetailAction(r.id, 'menu_click')} target="_blank" rel="noopener noreferrer" className="btn-ghost mb-10">Consultar cardápio do restaurante <ArrowUpRight size={14} aria-hidden /></a>}
        {r.source_details?.service_notes && <p className="mb-10 text-sm leading-7 text-ink-600">{r.source_details.service_notes}</p>}
        {r.source_details?.branch_addresses && <div className="mb-10 max-w-2xl"><h2 className="mb-3 font-serif text-2xl">Unidades publicadas pela fonte</h2><p className="whitespace-pre-line text-sm leading-7 text-ink-600">{r.source_details.branch_addresses}</p></div>}
        {r.source_details?.phones && r.source_details.phones.split('\n').length > 1 && <p className="mb-10 whitespace-pre-line text-sm leading-7 text-ink-600">Telefones publicados: {r.source_details.phones.split('\n').map(phone => formatPhone(phone)).join('\n')}</p>}

        {r.images.length > 0 && (
          <section className="mb-14">
            <SectionTitle title="Fotos" />
            <PhotoGallery images={r.images} name={r.name} />
          </section>
        )}

        <section className="mb-14">
          <SectionTitle title="Horários" eyebrow="03 / Funcionamento" />
          {r.business_hours.length === 0 ? (
            r.source_details?.opening_hours ? <div className="max-w-xl rounded-2xl border border-line bg-paper p-5"><p className="whitespace-pre-line text-sm leading-7 text-ink-700">{r.source_details.opening_hours}</p><p className="mt-2 text-xs text-muted">Horários publicados pela fonte. Confirme com o restaurante antes de ir.</p></div> : <p className="text-sm text-muted">Horários ainda não informados. Consulte o restaurante antes de ir.</p>
          ) : (
            <div className="max-w-md">
              {DAYS.map((day, i) => {
                const hour = r.business_hours.find(h => h.day_week === i)
                const text = formatIntervals(hour)
                const isToday = i === today
                return (
                  <div key={day} className={`flex justify-between border-b border-line-soft py-2.5 text-[13px] ${isToday ? 'font-medium text-ink' : text === 'Fechado' ? 'text-ink-150' : 'text-ink-600'}`}>
                    <span>
                      {day}
                      {isToday && ' · hoje'}
                    </span>
                    <span>{text}</span>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section>
          <SectionTitle title="Avaliações" eyebrow={`04 / ${r.total_reviews}`} />
          <Reviews restaurant={r} onChange={load} />
        </section>
      </>
    )
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-8">{body()}</main>
      <SiteFooter />
    </div>
  )
}
