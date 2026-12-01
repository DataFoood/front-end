/** Proposta comercial da apresentação; não representa permissões do backend. */
export const USER_PRO_PLAN = {
  id: 'user-pro', name: 'User PRO', priceInCents: 1990,
  description: 'Uma conversa que considera os gostos que você autorizou.',
  features: [
    'Comunicação personalizada com o assistente.',
    'Preferências de cozinha, ambiente e preço nas recomendações.',
    'Seus favoritos como contexto para descobrir outros lugares.',
    'Controle da personalização e dos seus dados no perfil.',
  ],
} as const

export const RESTAURANT_PLANS = [
  {
    id: 'restaurant-pro', name: 'Restaurante PRO', priceInCents: 3990,
    description: 'Para manter suas ofertas presentes na rotina dos clientes.',
    campaignsPerMonth: 30, campaignsPerDay: 1,
    features: [
      'Até 30 campanhas por mês, com até 1 publicação por dia.',
      'Agendamento de campanhas com até 30 dias de antecedência.',
      'E-mail e Telegram para clientes que autorizaram receber.',
      'Compartilhamento manual pelo WhatsApp.',
      'Métricas de visitas, favoritos e contatos em 7 e 30 dias.',
    ],
  },
  {
    id: 'restaurant-ultra', name: 'Restaurante Ultra', priceInCents: 5990,
    description: 'Mais campanhas e dados para entender o que traz as pessoas de volta.',
    campaignsPerMonth: 90, campaignsPerDay: 3,
    features: [
      'Tudo do Restaurante PRO, com até 90 campanhas por mês.',
      'Até 3 publicações por dia para variar suas ofertas.',
      'Histórico de resultados em 7, 30 e 90 dias.',
      'Comparação entre períodos e resultados por campanha.',
      'Cupons e resgates confirmados pelo restaurante.',
      'Exportação dos resultados em CSV.',
    ],
  },
] as const

export const RESTAURANT_COMPARISON = [
  { label: 'Campanhas por mês', pro: 'Até 30', ultra: 'Até 90' },
  { label: 'Publicações por dia', pro: 'Até 1', ultra: 'Até 3' },
  { label: 'Agendamento', pro: 'Até 30 dias antes', ultra: 'Até 30 dias antes' },
  { label: 'E-mail, Telegram e WhatsApp manual', pro: 'Incluídos', ultra: 'Incluídos' },
  { label: 'Períodos dos resultados', pro: '7 e 30 dias', ultra: '7, 30 e 90 dias' },
  { label: 'Comparação e análise por campanha', pro: '—', ultra: 'Incluídas' },
  { label: 'Resgates confirmados e exportação CSV', pro: '—', ultra: 'Incluídos' },
] as const

export const RESTAURANT_DEMO_NOTICE = 'Prévia comercial: a escolha do plano de restaurante é demonstrativa, não gera cobrança e ainda não altera os limites de uso.'

export type RestaurantPlan = typeof RESTAURANT_PLANS[number]
