'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Check, CheckCircle } from 'lucide-react'
import { RestaurantPlanComparison } from '@/components/Plans'
import { formatMoney } from '@/lib/format'
import { RESTAURANT_DEMO_NOTICE, RESTAURANT_PLANS, type RestaurantPlan } from '@/lib/plans'
import type { RestaurantCard } from '@/lib/types'

export function RestaurantPlans({ restaurant }: { restaurant?: Pick<RestaurantCard, 'id' | 'name'> }) {
  const params = useSearchParams()
  const router = useRouter()
  const selected = RESTAURANT_PLANS.find(plan => plan.id === params.get('plano'))
  const confirmed = selected && restaurant && params.get('simulacao') === 'confirmada'
  const choose = (plan: RestaurantPlan) => {
    const query = new URLSearchParams(params.toString())
    query.set('aba', 'planos'); query.set('plano', plan.id); query.delete('simulacao')
    router.replace(`/painel?${query.toString()}`, { scroll: false })
  }
  const confirm = () => {
    if (!selected || !restaurant) return
    const query = new URLSearchParams(params.toString())
    query.set('simulacao', 'confirmada')
    router.replace(`/painel?${query.toString()}`, { scroll: false })
  }

  return <>
    <div className="mb-7"><Link href="/planos" className="text-sm text-rust underline underline-offset-4">Ver todos os planos</Link><h1 className="mt-4 font-serif text-3xl tracking-tight sm:text-4xl">Planos do restaurante</h1><p className="mt-3 text-sm leading-7 text-ink-600">{restaurant ? `Compare a proposta para ${restaurant.name}.` : 'Conheça a proposta antes de cadastrar seu estabelecimento.'}</p></div>
    <div className="mb-6 rounded-2xl border border-line-warm bg-sage/40 px-5 py-4 text-sm leading-7 text-ink-600">{RESTAURANT_DEMO_NOTICE}</div>
    <div className="grid gap-5 xl:grid-cols-2">
      {RESTAURANT_PLANS.map(plan => <article key={plan.id} aria-label={`Proposta ${plan.name}`} className={`flex flex-col rounded-2xl border bg-paper p-5 sm:p-6 ${selected?.id === plan.id ? 'border-olive ring-1 ring-olive' : 'border-line-warm'}`}>
        <h2 className="font-serif text-2xl">{plan.name}</h2><p className="mt-3 text-sm leading-7 text-ink-600">{plan.description}</p><p className="mt-5 font-serif text-4xl">{formatMoney(plan.priceInCents / 100)}</p><p className="mt-1 text-xs text-muted">por mês, por restaurante</p>
        <ul className="my-6 space-y-3 text-sm leading-6 text-ink-700">{plan.features.map(feature => <li key={feature} className="flex gap-2.5"><Check size={15} className="mt-1 shrink-0 text-olive" aria-hidden /><span>{feature}</span></li>)}</ul>
        <button type="button" onClick={() => choose(plan)} aria-pressed={selected?.id === plan.id} className={`mt-auto w-full ${selected?.id === plan.id ? 'btn-primary' : 'btn-ghost'}`}>{selected?.id === plan.id ? `${plan.name} selecionado` : `Escolher ${plan.name}`}</button>
      </article>)}
    </div>
    {selected && <section aria-label="Resumo da simulação" className="mt-6 rounded-2xl border border-line-warm bg-paper p-5 sm:p-6">
      {confirmed ? <div role="status" className="flex items-start gap-3"><CheckCircle size={24} className="mt-1 shrink-0 text-olive" aria-hidden /><div><h2 className="font-serif text-2xl">Escolha demonstrada.</h2><p className="mt-2 text-sm leading-7 text-ink-600">{selected.name} para {restaurant?.name}: {formatMoney(selected.priceInCents / 100)} por mês na proposta. Nenhuma cobrança, assinatura ou alteração de cota foi realizada.</p></div></div> : <>
        <h2 className="font-serif text-2xl">Resumo da sua escolha</h2><dl className="mt-5 space-y-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><dt className="text-muted">Plano</dt><dd>{selected.name}</dd></div><div className="flex flex-wrap justify-between gap-2"><dt className="text-muted">Mensalidade proposta</dt><dd>{formatMoney(selected.priceInCents / 100)}</dd></div><div className="flex flex-wrap justify-between gap-2 border-t border-line-warm pt-3"><dt className="font-medium">Total da simulação</dt><dd className="font-medium">R$ 0,00</dd></div></dl>
        {restaurant ? <button type="button" onClick={confirm} className="btn-accent mt-6">Confirmar escolha demonstrativa</button> : <Link href="/painel?aba=novo" className="btn-accent mt-6">Cadastrar meu restaurante</Link>}
      </>}
    </section>}
    <RestaurantPlanComparison />
    <p className="mt-6 text-sm leading-7 text-muted">O plano do estabelecimento é independente do User PRO da sua conta. Resultados mostram interações observadas e resgates declarados; a comparação depende de histórico suficiente.</p>
  </>
}
