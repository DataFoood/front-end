import type { Metadata } from 'next'
import { PlansCatalog } from '@/components/Plans'
import { SiteFooter, SiteHeader } from '@/components/SiteHeader'

export const metadata: Metadata = { title: 'Planos — DataFood', description: 'User PRO, Restaurante PRO e Restaurante Ultra: conheça a proposta de planos do DataFood.' }

export default function PlansPage() {
  return <div className="flex min-h-dvh flex-col"><SiteHeader /><main className="flex-1"><PlansCatalog /></main><SiteFooter /></div>
}
