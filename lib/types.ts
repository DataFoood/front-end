// Tipos espelhando o contrato da API Django (ver API_MAP.md / Swagger no back).

export type Role = 'customer' | 'owner' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  cpf: string | null
  phone: string
  birthday: string | null
  gender: '' | 'M' | 'F' | 'O' | 'N'
  avatar_url: string
  banner_url: string
  role: Role
  level: number
  allow_info: boolean
  choice_mode?: boolean
  is_active: boolean
  is_staff?: boolean
  created_at: string
}

/** login/cadastro no navegador: os tokens ficam em cookie HttpOnly */
export interface AuthResponse {
  user: User
  access_expires_in: number
}

export interface DemoCheckoutCoupon {
  code: string
  expires_at: string
  simulated: true
}

export interface ManagedUser {
  id: number
  name: string
  email: string
  role: Role
  level: number
  is_staff: boolean
  is_active: boolean
  created_at: string
  restaurants_count: number
  can_delete: boolean
}

export interface ManagedRestaurant {
  id: number
  name: string
  slug: string
  owner: { id: number; name: string; email: string } | null
  is_demo: boolean
  cover_image?: string
  created_at: string
}

export interface Lookup {
  id: number
  name: string
}

export interface Taxonomies {
  cuisines: Lookup[]
  ambients: Lookup[]
  service_models: Lookup[]
  target_audiences: Lookup[]
  price_ranges: Lookup[]
  business_models: Lookup[]
  physical_formats: Lookup[]
}

export type TaxonomyKey = keyof Taxonomies

export interface RestaurantAddress {
  id: number
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  zipcode: string
  latitude: string | null
  longitude: string | null
}

export interface RestaurantCard {
  id: number
  name: string
  slug: string
  description: string
  cover_image: string
  average_rating: string
  total_reviews: number
  cuisines: Lookup[]
  ambients: Lookup[]
  price_ranges: Lookup[]
  address: RestaurantAddress | null
  is_open_now: boolean | null
  is_favorited: boolean
  has_delivery: boolean
  has_reservation: boolean
  distance_km?: number | null
  is_demo?: boolean
  sources?: { provider: string; url: string; attribution: string; license: string; fetched_at: string }[]
  active_promotions?: PublicPromotion[]
}

export interface MenuItem {
  id: number
  restaurant: number
  name: string
  description: string
  price: string | null
  position: number
  created_at: string
}

export interface Review {
  id: number
  restaurant: number
  author: number | null
  author_name: string
  title: string
  description: string
  rating: number
  created_at: string
}

export interface RestaurantImage {
  id: number
  url: string
  source_url?: string
  attribution?: string
  license?: string
  created_at: string
}

/** {"almoco": ["11:00:00", "15:00:00"], ...} */
export type MetaInterval = Record<string, [string, string]>

export interface BusinessHour {
  id: number
  restaurant: number
  day_week: number
  meta_interval: MetaInterval
  is_closed: boolean
  created_at: string
}

export const SALES_CHANNELS = [
  'has_dine_in',
  'has_delivery',
  'has_take_out',
  'has_drive_thru',
  'has_reservation',
  'accepts_vale_refeicao',
  'accepts_online_order',
] as const

export type SalesChannel = (typeof SALES_CHANNELS)[number]

export interface Restaurant extends Omit<RestaurantCard, 'has_delivery' | 'has_reservation'>, Record<SalesChannel, boolean> {
  source_details?: { opening_hours?: string; cuisine?: string; service_notes?: string; branch_addresses?: string; phones?: string; links?: string }
  owner: number | null
  cnpj: string | null
  phone: string
  whatsapp_number?: string
  email: string
  website: string
  menu_url: string
  created_at: string
  updated_at: string
  images: RestaurantImage[]
  /** avaliações vêm paginadas de …/reviews/; aqui só se o usuário já avaliou */
  has_reviewed: boolean
  business_hours: BusinessHour[]
  items: MenuItem[]
  service_models: Lookup[]
  target_audiences: Lookup[]
  business_models: Lookup[]
  physical_formats: Lookup[]
}

/** formato de toda listagem da API (DefaultPagination do back) */
export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface SearchResult {
  restaurant: RestaurantCard
  score: number
  match: number | null
}

export interface Favorite {
  id: number
  restaurant: RestaurantCard
  created_at: string
}

export interface Affinity {
  id: number
  name: string
  score: number
  is_manual: boolean
}

export interface Preferences {
  cuisines: Affinity[]
  ambients: Affinity[]
  price_ranges: Affinity[]
}

export interface SearchHistoryEntry {
  id: number
  query: string
  created_at: string
}

export interface RestaurantStats {
  view_count: number
  favorites_total: number
  favorites_window: number
  reviews_total: number
  reviews_window: number
  average_rating: number
  rating_distribution: Record<'1' | '2' | '3' | '4' | '5', number>
  window_days: number
  series: { date: string; favorites: number; reviews: number }[]
  recent_reviews: Review[]
}

export interface Address {
  id: number
  entity_type: 'user' | 'restaurant'
  object_id: number
  label: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  country: string
  zipcode: string
  latitude: string | null
  longitude: string | null
  is_default: boolean
}

export type PromotionStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'expired' | 'partial' | 'failed'
export type DeliveryStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped' | 'unknown'

/** gestão (dono/admin): GET/POST /api/restaurants/<id>/promotions/ */
export interface Promotion {
  id: number
  restaurant: number
  title: string
  message: string
  coupon_code: string
  valid_until: string | null
  send_telegram: boolean
  send_email: boolean
  status: PromotionStatus
  scheduled_for: string | null
  dispatched_at: string | null
  sent_at: string | null
  created_at: string
  updated_at: string
  /** texto pronto (o mesmo do Telegram/e-mail) */
  share_text: string
  /** wa.me/?text=… — o dono escolhe lista de transmissão, grupo ou status */
  whatsapp_url: string
  public_url: string
  stats: Record<DeliveryStatus, number>
}

/** vitrine pública: GET /api/restaurants/<id>/promotions/active/ */
export interface PublicPromotion {
  id: number
  title: string
  message: string
  coupon_code: string
  valid_until: string | null
  sent_at: string | null
}

export interface PromotionAudience {
  favorites: number
  opted_in: number
  telegram: number
  email: number
  telegram_configured: boolean
}

export interface MessagingPreference {
  promotions_opt_in: boolean
  opted_in_at: string | null
  channel_email: boolean
  channel_telegram: boolean
  telegram_linked: boolean
  telegram_linked_at: string | null
}

export interface InfraSuggestion {
  level: 'ok' | 'attention' | 'hire' | 'insufficient'
  calibrated?: boolean
  observed_days?: number
  telemetry?: { requests_24h: number; errors_24h: number; p95_upper_ms: number | null; p95_above_3000: boolean; outbox_overdue: number }
  recommend: boolean
  reasons: string[]
  weekend: { start: string; end: string }
  projected: { messages_peak_day: number; searches_peak_day: number }
  capacity: { messages_per_day: number; searches_per_day: number }
  utilization: number
  weekday_baseline: { messages_per_day: number; searches_per_day: number }
  history_by_weekday: { day_week: number; messages: number; searches: number }[]
  scheduled: { promotions: number; messages: number }
  suggested_window: { start: string; end: string; hours: number }
  estimated_cost: { currency: string; hourly: number; total: number }
  history_weeks: number
}

/** mensagem do chat (formato guardado em /api/chats/<id>/) */
export type ChatMessage =
  | { role: 'user'; text: string }
  | {
      role: 'assistant'
      content: {
        kind: 'results'; results: SearchResult[]; notice?: string; answer?: string
        recommendation_ids?: number[]; count?: number; total_count?: number; limited?: boolean
        filters?: { city?: string | null; text?: string | null; cuisine?: number | null; ambient?: number | null; price_range?: number | null; delivery?: boolean | null; has_promotion?: boolean | null }
        plan?: 'free' | 'premium'; personalized?: boolean
        personalization_note?: string; suggestions?: string[]
      } | { kind: 'error'; message: string; unavailable?: boolean }
    }

/** item da lista lateral: GET /api/chats/ */
export interface ChatSummary {
  id: number
  title: string
  created_at: string
  updated_at: string
}

/** conversa aberta; id null = ainda não salva na conta */
export interface Conversation {
  id: number | null
  title: string
  messages: ChatMessage[]
}
