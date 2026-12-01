// Proposta comercial e escolha demonstrativa; não altera cotas nem assinatura.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const FRONT = process.env.FRONT_URL || 'http://localhost:3000'
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
let checks = 0
const check = (condition, label) => { assert.ok(condition, label); checks++; console.log(`✓ ${label}`) }
const card = (id, name) => ({ id, name, slug: `plan-test-${id}`, description: '', cover_image: '',
  average_rating: '0', total_reviews: 0, cuisines: [], ambients: [], price_ranges: [], address: null,
  is_open_now: null, is_favorited: false, has_delivery: false, has_reservation: false, sources: [],
  items: [], images: [], business_hours: [], reviews: [], owner: 1, menu_url: '', website: '', phone: '', email: '' })
try {
  if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true })
  for (const width of [320, 390, 768, 1024, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 950 } })
    const page = await context.newPage()
    const errors = [], writes = []
    page.on('pageerror', error => errors.push(error.message))
    const empty = { count: 0, results: [], next: null, previous: null }
    await page.route('**/api/**', route => {
      if (route.request().method() !== 'GET') writes.push(route.request().url())
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(empty) })
    })
    await page.goto(`${FRONT}/planos`, { waitUntil: 'networkidle' })
    for (const [name, price] of [['User PRO', '19,90'], ['Restaurante PRO', '39,90'], ['Restaurante Ultra', '59,90']]) {
      const article = page.getByRole('article', { name: `Plano ${name}`, exact: true })
      check(await article.getByText(new RegExp(`R\\$\\s*${price}`)).isVisible(), `${width}px: preço correto de ${name}`)
    }
    check(await page.getByRole('article', { name: 'Plano Restaurante PRO', exact: true }).getByText(/Até 30 campanhas por mês/).isVisible(), `${width}px: PRO tem cota mensal clara`)
    check(await page.getByRole('article', { name: 'Plano Restaurante Ultra', exact: true }).getByText(/até 90 campanhas por mês/).isVisible(), `${width}px: Ultra amplia a cota`)
    check(await page.getByText(/Prévia comercial:/).isVisible(), `${width}px: não anuncia contratação real`)
    const faq = page.locator('details').filter({ hasText: 'A simulação cobra algum valor?' })
    await faq.locator('summary').focus(); await page.keyboard.press('Enter')
    check(await faq.locator('p').isVisible(), `${width}px: FAQ funciona por teclado`)
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px: página pública sem overflow`)
    await page.evaluate(() => scrollTo(0, 0))
    if (width < 1024) {
      await page.getByRole('button', { name: 'Abrir menu', exact: true }).click()
      check(await page.getByRole('navigation', { name: 'Principal (mobile)', exact: true }).getByRole('link', { name: 'Planos', exact: true }).isVisible(), `${width}px: planos acessíveis no menu mobile`)
      await page.keyboard.press('Escape')
    } else check(await page.getByRole('navigation', { name: 'Principal', exact: true }).getByRole('link', { name: 'Planos', exact: true }).isVisible(), `${width}px: planos acessíveis no menu desktop`)
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/plans-public-${width}.png`, fullPage: true, animations: 'disabled' })
    const ultraLink = page.getByRole('article', { name: 'Plano Restaurante Ultra', exact: true }).getByRole('link', { name: 'Simular Restaurante Ultra', exact: true })
    await ultraLink.click()
    await page.waitForURL(url => url.pathname === '/login')
    check(new URL(page.url()).searchParams.get('next').includes('plano=restaurant-ultra'), `${width}px: visitante preserva o plano ao entrar`)
    check(writes.length === 0, `${width}px: visita e escolha não disparam cobrança`)
    check(errors.length === 0, `${width}px: sem erros JavaScript na página pública`)
    await context.close()

    const ownerContext = await browser.newContext({ viewport: { width, height: 950 } })
    await ownerContext.addInitScript(() => localStorage.setItem('datafood.session', '1'))
    const owner = await ownerContext.newPage()
    const ownerErrors = [], ownerWrites = []
    owner.on('pageerror', error => ownerErrors.push(error.message))
    let mine = [card(1, 'Mesa da Praça'), card(2, 'Bistrô do Mercado')]
    await owner.route('**/api/**', route => {
      const req = route.request(), path = new URL(req.url()).pathname
      if (req.method() !== 'GET') ownerWrites.push(path)
      const respond = value => route.fulfill({ contentType: 'application/json', body: JSON.stringify(value) })
      if (path === '/api/users/me/') return respond({ id: 1, name: 'Ana', email: 'ana@test.example', role: 'owner', level: 1,
        allow_info: false, is_staff: false, is_active: true, avatar_url: '', created_at: '2026-12-01T12:00:00Z' })
      if (path === '/api/restaurants/favorites/') return respond(empty)
      if (path === '/api/restaurants/mine/') return respond({ ...empty, count: mine.length, results: mine })
      const id = path.match(/^\/api\/restaurants\/(\d+)\/$/)
      if (id) return respond(card(Number(id[1]), Number(id[1]) === 1 ? 'Mesa da Praça' : 'Bistrô do Mercado'))
      throw new Error(`Requisição não prevista: ${path}`)
    })
    await owner.goto(`${FRONT}/painel?aba=planos&r=1`, { waitUntil: 'networkidle' })
    await owner.getByRole('heading', { name: 'Planos do restaurante', exact: true }).waitFor()
    check(await owner.getByText('Compare a proposta para Mesa da Praça.', { exact: true }).isVisible(), `${width}px: painel identifica o estabelecimento`)
    await owner.getByRole('button', { name: 'Escolher Restaurante PRO', exact: true }).click()
    await owner.waitForURL(url => url.searchParams.get('plano') === 'restaurant-pro')
    check(await owner.getByRole('region', { name: 'Resumo da simulação' }).getByText(/39,90/).isVisible(), `${width}px: resumo usa o preço do PRO`)
    await owner.getByRole('button', { name: 'Confirmar escolha demonstrativa', exact: true }).click()
    await owner.getByRole('heading', { name: 'Escolha demonstrada.', exact: true }).waitFor()
    check(await owner.getByRole('status').getByText(/Nenhuma cobrança, assinatura ou alteração de cota/).isVisible(), `${width}px: confirma somente a demonstração`)
    await owner.reload()
    await owner.getByRole('heading', { name: 'Escolha demonstrada.', exact: true }).waitFor()
    check(true, `${width}px: recarregar preserva a apresentação pela URL`)
    await owner.locator('aside').getByRole('button', { name: 'Bistrô do Mercado', exact: true }).click()
    await owner.waitForURL(url => url.searchParams.get('r') === '2' && !url.searchParams.has('plano'))
    check(await owner.getByRole('region', { name: 'Resumo da simulação' }).count() === 0, `${width}px: trocar restaurante limpa a escolha anterior`)
    await owner.getByRole('button', { name: 'Escolher Restaurante Ultra', exact: true }).click()
    await owner.waitForURL(url => url.searchParams.get('plano') === 'restaurant-ultra')
    check(await owner.getByRole('region', { name: 'Resumo da simulação' }).getByText(/59,90/).isVisible(), `${width}px: Ultra tem resumo independente`)
    check(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px: painel sem overflow`)
    if (process.env.SCREENSHOT_DIR) {
      await owner.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0) })
      await owner.screenshot({ path: `${process.env.SCREENSHOT_DIR}/plans-dashboard-${width}.png`, fullPage: true, animations: 'disabled' })
    }
    mine = []
    await owner.goto(`${FRONT}/painel?aba=planos`, { waitUntil: 'networkidle' })
    await owner.getByRole('heading', { name: 'Planos do restaurante', exact: true }).waitFor()
    check(new URL(owner.url()).searchParams.get('aba') === 'planos', `${width}px: conta sem restaurante consegue consultar os planos`)
    await owner.getByRole('button', { name: 'Escolher Restaurante PRO', exact: true }).click()
    await owner.getByRole('link', { name: 'Cadastrar meu restaurante', exact: true }).waitFor()
    check(await owner.getByRole('button', { name: 'Confirmar escolha demonstrativa', exact: true }).count() === 0, `${width}px: sem restaurante orienta cadastro`)
    check(ownerWrites.length === 0, `${width}px: nenhuma escolha altera plano, cotas ou perfil via API`)
    check(ownerErrors.length === 0, `${width}px: painel sem erros JavaScript`)
    await ownerContext.close()
  }
  console.log(`${checks} verificações de planos passaram.`)
} finally { await browser.close() }
