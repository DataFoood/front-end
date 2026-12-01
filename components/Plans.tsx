import Link from 'next/link'
import { Check, Heart, Megaphone, TrendingUp } from 'lucide-react'
import { formatMoney } from '@/lib/format'
import { RESTAURANT_COMPARISON, RESTAURANT_DEMO_NOTICE, RESTAURANT_PLANS, USER_PRO_PLAN } from '@/lib/plans'

export function RestaurantPlanComparison() {
  return <section aria-label="Comparação dos planos de restaurante" className="mt-12">
    <h2 className="font-serif text-2xl sm:text-3xl">O que muda para o seu restaurante.</h2>
    <div className="mt-6 overflow-hidden rounded-2xl border border-line-warm bg-paper">
      <div className="grid grid-cols-2 gap-3 border-b border-line-warm bg-sage/40 px-4 py-4 text-center text-sm font-medium sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6"><span className="hidden text-left sm:block">Na proposta mensal</span><span>PRO</span><span>Ultra</span></div>
      <dl className="divide-y divide-line-warm">{RESTAURANT_COMPARISON.map(row => <div key={row.label} className="grid grid-cols-2 gap-x-3 gap-y-3 px-4 py-4 text-sm sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6"><dt className="col-span-2 font-medium text-ink-700 sm:col-span-1">{row.label}</dt><dd className="text-center text-ink-600"><span className="sr-only">PRO: </span>{row.pro}</dd><dd className="text-center text-olive"><span className="sr-only">Ultra: </span>{row.ultra}</dd></div>)}</dl>
    </div>
    <p className="mt-4 max-w-3xl text-xs leading-6 text-muted">Campanha é uma oferta publicada ou agendada. Usar mais de um canal na mesma campanha não multiplica essa contagem. O envio depende da autorização do cliente e mantém o limite de frequência por pessoa.</p>
  </section>
}

export function PlansCatalog() {
  return <>
    <section className="section-wrap pb-12 pt-12 sm:pb-16 sm:pt-20">
      <div className="max-w-3xl"><h1 className="font-serif text-[clamp(40px,5vw,64px)] leading-[1.08] tracking-tight">Planos para bons encontros.</h1><p className="mt-6 max-w-xl text-base leading-8 text-ink-600">Para quem quer descobrir com mais personalidade e para quem quer receber mais pessoas à mesa.</p></div>
      <p className="mt-7 inline-block rounded-full border border-line-warm bg-paper px-4 py-2 text-xs text-ink-600">Valores mensais da proposta de lançamento</p>
      <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
        <article aria-label="Plano User PRO" className="flex flex-col rounded-3xl border border-rust/25 bg-peach/30 p-6 sm:p-8">
          <Heart size={24} className="mb-7 text-rust" aria-hidden /><p className="text-sm text-rust">Para você</p><h2 className="mt-2 font-serif text-3xl">{USER_PRO_PLAN.name}</h2>
          <p className="mt-4 min-h-14 text-sm leading-7 text-ink-600">{USER_PRO_PLAN.description}</p><p className="mt-6 font-serif text-4xl tracking-tight">{formatMoney(USER_PRO_PLAN.priceInCents / 100)}</p><p className="mt-1 text-xs text-muted">por mês, por pessoa</p>
          <ul className="mb-8 mt-7 space-y-4 text-sm leading-6 text-ink-700">{USER_PRO_PLAN.features.map(feature => <li key={feature} className="flex gap-2.5"><Check size={16} className="mt-1 shrink-0 text-rust" aria-hidden /><span>{feature}</span></li>)}</ul>
          <Link href="/pro" className="btn-accent mt-auto w-full">Simular User PRO</Link><p className="mt-3 text-xs leading-5 text-muted">A simulação gratuita gera um cupom para ativar o PRO na sua conta.</p>
        </article>
        {RESTAURANT_PLANS.map((plan, index) => <article key={plan.id} aria-label={`Plano ${plan.name}`} className={`flex flex-col rounded-3xl border p-6 sm:p-8 ${index === 1 ? 'border-olive bg-olive text-white' : 'border-line-warm bg-paper'}`}>
          {index === 1 ? <TrendingUp size={24} className="mb-7 text-butter" aria-hidden /> : <Megaphone size={24} className="mb-7 text-olive" aria-hidden />}<p className={`text-sm ${index === 1 ? 'text-butter' : 'text-olive'}`}>Para o seu restaurante</p><h2 className="mt-2 font-serif text-3xl">{plan.name}</h2>
          <p className={`mt-4 min-h-14 text-sm leading-7 ${index === 1 ? 'text-white/80' : 'text-ink-600'}`}>{plan.description}</p><p className="mt-6 font-serif text-4xl tracking-tight">{formatMoney(plan.priceInCents / 100)}</p><p className={`mt-1 text-xs ${index === 1 ? 'text-white/70' : 'text-muted'}`}>por mês, por restaurante</p>
          <ul className={`mb-8 mt-7 space-y-4 text-sm leading-6 ${index === 1 ? 'text-white/90' : 'text-ink-700'}`}>{plan.features.map(feature => <li key={feature} className="flex gap-2.5"><Check size={16} className={`mt-1 shrink-0 ${index === 1 ? 'text-butter' : 'text-olive'}`} aria-hidden /><span>{feature}</span></li>)}</ul>
          <Link href={`/painel?aba=planos&plano=${plan.id}`} className={`mt-auto w-full ${index === 1 ? 'btn bg-butter text-ink hover:bg-white' : 'btn-primary'}`}>Simular {plan.name}</Link><p className={`mt-3 text-xs leading-5 ${index === 1 ? 'text-white/70' : 'text-muted'}`}>Escolha demonstrativa no painel, sem cobrança.</p>
        </article>)}
      </div>
      <p className="mt-6 max-w-4xl text-sm leading-7 text-ink-600">{RESTAURANT_DEMO_NOTICE} O User PRO é da pessoa e os planos de restaurante são independentes, contratados por estabelecimento.</p>
      <RestaurantPlanComparison />
    </section>
    <section className="border-y border-line-warm bg-sage/40 py-10"><div className="section-wrap grid gap-5 sm:grid-cols-[1fr_1.4fr]"><h2 className="font-serif text-3xl">O básico continua gratuito.</h2><p className="max-w-2xl text-sm leading-7 text-ink-600">Você pode explorar restaurantes e conversar sobre o que procura. O estabelecimento pode manter sua página com fotos, cardápio e horários. Os planos pagos são a proposta para personalização, campanhas e acompanhamento de resultados.</p></div></section>
    <section className="section-wrap py-12 sm:py-16"><h2 className="mb-7 font-serif text-3xl">Antes de escolher.</h2><div className="max-w-3xl divide-y divide-line-warm">
      {[
        ['O Ultra inclui o Restaurante PRO?', 'Sim. O Ultra mantém os canais e o agendamento do PRO, amplia o volume de campanhas e acrescenta análise por campanha, comparação de períodos, resgates confirmados e exportação CSV.'],
        ['Por que as campanhas não são ilimitadas?', 'A proposta limita publicações para preservar a qualidade das ofertas e o custo de envio. Cada cliente mantém seu limite de frequência e decide se quer receber mensagens.'],
        ['A personalização exige autorização?', 'Sim. O User PRO considera somente o contexto permitido na própria conta. Você pode ajustar ou desligar a personalização na aba Privacidade.'],
        ['A simulação cobra algum valor?', 'Não. O User PRO usa um cupom de demonstração. A escolha dos planos de restaurante serve para apresentar a proposta comercial; não cria assinatura nem altera cotas.'],
      ].map(([question, answer]) => <details key={question} className="py-5"><summary className="cursor-pointer text-sm font-medium leading-6 text-ink">{question}</summary><p className="mt-3 pr-4 text-sm leading-7 text-ink-600">{answer}</p></details>)}
    </div></section>
  </>
}
