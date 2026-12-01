'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Check, CheckCircle, Copy, CreditCard, QrCode, Sparkles, Ticket } from 'lucide-react'
import { useAuth } from '@/app/context/AuthContext'
import { RequireAuth } from '@/components/RequireAuth'
import { SiteFooter, SiteHeader } from '@/components/SiteHeader'
import { api, errorMessage } from '@/lib/api'
import type { DemoCheckoutCoupon, User } from '@/lib/types'
import { USER_PRO_PLAN } from '@/lib/plans'
import { formatMoney } from '@/lib/format'

function Checkout() {
  const { user, setUser } = useAuth()
  const [method, setMethod] = useState<'pix' | 'card'>('pix')
  const [availability, setAvailability] = useState<{ enabled: boolean; error?: string } | null>(null)
  const [coupon, setCoupon] = useState<DemoCheckoutCoupon | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const lock = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    api<{ enabled: boolean }>('/api/users/premium/demo-checkout/', { signal: controller.signal })
      .then(setAvailability)
      .catch(failure => { if (failure.name !== 'AbortError') setAvailability({ enabled: false, error: errorMessage(failure, 'Não foi possível consultar a demonstração.') }) })
    return () => controller.abort()
  }, [])

  const simulate = async () => {
    if (lock.current || !availability?.enabled) return
    lock.current = true
    setBusy(true); setError('')
    try {
      const issued = await api<DemoCheckoutCoupon>('/api/users/premium/demo-checkout/', { method: 'POST', body: { method } })
      setCoupon(issued)
    } catch (failure) { setError(errorMessage(failure, 'Não foi possível concluir a simulação. Tente novamente.')) }
    finally { lock.current = false; setBusy(false) }
  }
  const redeem = async () => {
    if (lock.current || !coupon) return
    lock.current = true
    setBusy(true); setError('')
    try {
      const updated = await api<User>('/api/users/premium/redeem/', { method: 'POST', body: { code: coupon.code } })
      setUser(updated)
    } catch (failure) { setError(errorMessage(failure, 'Não foi possível ativar o PRO. Seu cupom continua disponível.')) }
    finally { lock.current = false; setBusy(false) }
  }
  const copy = async () => {
    if (!coupon) return
    try { await navigator.clipboard.writeText(coupon.code); setCopied(true) }
    catch { setError('Selecione e copie o cupom no campo abaixo.') }
  }

  return <div className="flex min-h-dvh flex-col">
    <SiteHeader />
    <main className="section-wrap w-full flex-1 py-10 sm:py-16">
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-rust underline underline-offset-4"><Link href="/perfil">Voltar ao perfil</Link><Link href="/planos">Comparar planos</Link></div>
      <div className="mt-9 grid items-start gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <section className="max-w-lg">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-peach px-4 py-2 text-sm text-rust"><Sparkles size={16} aria-hidden /> DataFood PRO</span>
          <h1 className="font-serif text-[clamp(38px,5vw,62px)] leading-[1.08] tracking-tight">Descobertas com o seu gosto.</h1>
          <p className="mt-5 font-serif text-3xl">{formatMoney(USER_PRO_PLAN.priceInCents / 100)} <span className="font-sans text-sm text-muted">por mês, por pessoa</span></p>
          <p className="mt-2 text-xs leading-6 text-muted">Mensalidade proposta para o User PRO. A simulação abaixo continua gratuita.</p>
          <p className="mt-6 text-sm leading-7 text-ink-600">Uma escolha mais pessoal para o próximo encontro à mesa. Com o PRO, seus gostos podem ajudar a ordenar as recomendações.</p>
          <ul className="mt-8 space-y-5 text-sm leading-6 text-ink-700">
            {['Preferências de cozinha, ambiente e preço na descoberta.', 'Favoritos como ponto de partida para novas sugestões.', 'Você controla a personalização na aba Privacidade.'].map(text => <li key={text} className="flex gap-3"><Check size={18} className="mt-0.5 shrink-0 text-olive" aria-hidden /><span>{text}</span></li>)}
          </ul>
          <p className="mt-8 border-t border-line-warm pt-5 text-xs leading-6 text-muted">Seus pedidos na conversa continuam tendo prioridade. A personalização depende da sua autorização e dos dados disponíveis na conta.</p>
        </section>
        <section aria-label="Pagamento de demonstração" className="overflow-hidden rounded-3xl border border-line-warm bg-paper">
          <div className="border-b border-line-warm bg-sage/50 px-6 py-5 sm:px-8"><p className="text-sm font-medium text-olive">Demonstração · sem cobrança</p><p className="mt-1 text-xs leading-6 text-ink-600">Nenhum pagamento real será processado.</p></div>
          <div className="p-6 sm:p-8">
            {user && user.level >= 2 ? <div role="status" className="space-y-5">
              <CheckCircle size={38} className="text-olive" aria-hidden />
              <h2 className="font-serif text-3xl">Seu PRO está ativo.</h2>
              <p className="text-sm leading-7 text-ink-600">O plano já está disponível na sua conta. Para usar seus gostos, autorize a personalização no perfil.</p>
              <div className="flex flex-wrap gap-3"><Link href="/chat" className="btn-accent">Descobrir restaurantes</Link><Link href="/perfil?aba=privacidade" className="btn-ghost">Minha privacidade</Link></div>
            </div> : coupon ? <div className="space-y-5">
              <div role="status"><Ticket size={30} className="mb-4 text-rust" aria-hidden /><h2 className="font-serif text-3xl">Seu cupom PRO chegou.</h2><p className="mt-3 text-sm leading-7 text-ink-600">Pagamento simulado concluído. Ative o plano abaixo ou copie o cupom para resgatar no perfil.</p></div>
              <label htmlFor="issued-pro-coupon" className="block text-sm font-medium">Cupom PRO da sua conta</label>
              <textarea id="issued-pro-coupon" value={coupon.code} readOnly rows={3} className="input w-full resize-none break-all text-sm" />
              <p className="text-xs leading-6 text-muted">Válido por 24 horas, somente para esta conta.</p>
              <div className="flex flex-wrap gap-3"><button type="button" className="btn-accent" disabled={busy} onClick={redeem}>{busy ? 'Ativando…' : 'Ativar meu PRO'}</button><button type="button" className="btn-ghost" onClick={copy}><Copy size={15} aria-hidden />{copied ? 'Cupom copiado' : 'Copiar cupom'}</button></div>
            </div> : <div className="space-y-6">
              <div><h2 className="font-serif text-3xl">Experimente o PRO.</h2><p className="mt-3 text-sm leading-7 text-ink-600">Escolha uma forma de pagamento fictícia. Ao concluir a simulação, você recebe um cupom para ativar o plano.</p></div>
              <fieldset disabled={busy || !availability?.enabled} className="space-y-3"><legend className="mb-3 text-sm font-medium">Forma de pagamento simulada</legend>
                {([{ value: 'pix', label: 'Pix de demonstração', icon: QrCode }, { value: 'card', label: 'Cartão fictício', icon: CreditCard }] as const).map(({ value, label, icon: Icon }) => <label key={value} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${method === value ? 'border-rust bg-peach/40' : 'border-line-warm'}`}><input type="radio" name="demo-payment-method" value={value} checked={method === value} onChange={() => setMethod(value)} className="accent-rust" /><Icon size={20} className="text-rust" aria-hidden />{label}</label>)}
              </fieldset>
              <div className="flex items-center justify-between border-y border-line-warm py-5"><span className="text-sm text-ink-600">Total da demonstração</span><strong className="font-serif text-3xl font-normal">R$ 0,00</strong></div>
              {availability && !availability.enabled && <p role="status" className="text-sm leading-6 text-muted">{availability.error || 'A demonstração está desativada neste momento. Você ainda pode resgatar um cupom no perfil.'}</p>}
              <button type="button" disabled={busy || !availability?.enabled} onClick={simulate} className="btn-accent w-full">{busy ? 'Simulando pagamento…' : availability === null ? 'Consultando disponibilidade…' : 'Simular pagamento e receber cupom'}</button>
              <p className="text-xs leading-6 text-muted">Seu plano só muda quando você resgata o cupom.</p>
            </div>}
            {error && <p role="alert" className="mt-5 text-sm leading-6 text-error">{error}</p>}
          </div>
        </section>
      </div>
    </main><SiteFooter />
  </div>
}

export default function ProPage() {
  return <RequireAuth><Checkout /></RequireAuth>
}
