import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const FRONT = process.env.FRONT_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
let checks = 0
const check = (value, description) => { assert.ok(value, description); checks++; console.log(`✓ ${description}`) }
const user = { id: 1, name: 'Admin', email: 'admin@test.example', role: 'admin', is_staff: true, level: 2, allow_info: false, is_active: true, avatar_url: '', created_at: '2026-11-28T12:00:00Z' }
const people = [
  { ...user, restaurants_count: 0, can_delete: false },
  { ...user, id: 2, name: 'Ana Silva', email: 'ana@test.example', role: 'owner', is_staff: false, restaurants_count: 1, can_delete: true },
]
const shop = { id: 4, name: 'Cozinha da Ana', slug: 'cozinha-da-ana', owner: people[1], is_demo: false, created_at: user.created_at }
try {
  if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true })
  for (const width of [320, 390, 768, 1024, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    await context.addInitScript(() => localStorage.setItem('datafood.session', '1'))
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    let rows = [...people], shops = [shop], deletes = 0, failDelete = false, failList = false, lastSearch, owner
    await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }))
    await page.route('**/api/**', async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname
      const reply = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
      const paginated = results => ({ count: results.length, results, next: null, previous: null })
      if (path === '/api/users/me/') return reply(user)
      if (path === '/api/restaurants/favorites/') return reply(paginated([]))
      if (path === '/api/management/users/') {
        if (failList) { failList = false; return reply({ detail: 'Falha de teste na listagem.' }, 503) }
        lastSearch = url.searchParams.get('q') || ''
        const matching = rows.filter(row => `${row.name} ${row.email}`.toLowerCase().includes(lastSearch.toLowerCase()))
        if (!lastSearch && matching.length > 1) return reply({ ...paginated(matching), results: url.searchParams.get('page') === '2' ? matching.slice(1) : matching.slice(0, 1), next: url.searchParams.get('page') === '2' ? null : '/api/management/users/?page=2' })
        return reply(paginated(matching))
      }
      if (path === '/api/management/restaurants/') { owner = url.searchParams.get('owner'); return reply(paginated(shops)) }
      if (/^\/api\/management\/(users|restaurants)\/\d+\/$/.test(path) && request.method() === 'DELETE') {
        deletes++
        if (failDelete) { failDelete = false; return reply({ detail: 'Falha de teste na exclusão.' }, 503) }
        if (path.includes('/restaurants/')) shops = []
        else rows = rows.filter(row => row.id === 1)
        return route.fulfill({ status: 204 })
      }
      throw new Error(`API não prevista: ${request.method()} ${path}`)
    })
    await page.goto(`${FRONT}/administracao`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Carregar mais', exact: true }).click()
    await page.getByRole('heading', { name: 'Ana Silva', exact: true }).waitFor()
    check(await page.getByRole('heading', { name: 'Admin', exact: true }).isVisible(), `${width}px: próxima página mantém usuários anteriores`)
    check(await page.getByRole('button', { name: 'Excluir usuário Admin', exact: true }).isDisabled(), `${width}px: administrador não exclui a si mesmo`)
    await page.getByRole('searchbox').fill('Ana')
    await page.getByRole('button', { name: 'Buscar', exact: true }).click()
    await page.waitForURL('**/administracao?q=Ana')
    await page.getByRole('heading', { name: 'Ana Silva', exact: true }).waitFor()
    check(lastSearch === 'Ana', `${width}px: busca usa o filtro da API`)
    const deleteUser = page.getByRole('button', { name: 'Excluir usuário Ana Silva', exact: true })
    await deleteUser.click()
    const dialog = page.getByRole('alertdialog')
    await dialog.waitFor()
    check((await dialog.innerText()).includes('restaurantes deste usuário'), `${width}px: confirmação explica efeito nos restaurantes`)
    check(await page.getByRole('button', { name: 'Cancelar', exact: true }).evaluate(el => el === document.activeElement), `${width}px: confirmação inicia focada em cancelar`)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    check(deletes === 0, `${width}px: cancelamento não envia DELETE`)
    await page.getByRole('button', { name: 'Ver restaurantes (1)', exact: true }).click()
    await page.getByRole('heading', { name: shop.name }).waitFor()
    check(owner === '2', `${width}px: restaurantes filtrados pelo dono`)
    check(await page.getByRole('link', { name: 'Ver restaurante', exact: true }).getAttribute('href') === '/restaurante/cozinha-da-ana', `${width}px: link abre a página pública correta`)
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/admin-${width}.png`, fullPage: true })
    failDelete = true
    await page.getByRole('button', { name: `Excluir restaurante ${shop.name}`, exact: true }).click()
    await dialog.getByRole('button', { name: 'Excluir restaurante', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Falha de teste na exclusão.' }).waitFor()
    check(await page.getByRole('heading', { name: shop.name }).isVisible(), `${width}px: erro mantém restaurante visível para tentar novamente`)
    await page.getByRole('button', { name: `Excluir restaurante ${shop.name}`, exact: true }).click()
    await dialog.getByRole('button', { name: 'Excluir restaurante', exact: true }).click()
    await page.getByRole('heading', { name: 'Nenhum resultado' }).waitFor()
    check((await page.getByRole('status').innerText()).includes('Restaurante excluído'), `${width}px: exclusão confirmada atualiza lista`)
    failList = true
    await page.getByRole('link', { name: 'Usuários', exact: true }).click()
    await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
    await page.getByRole('button', { name: 'Carregar mais', exact: true }).click()
    await page.getByRole('heading', { name: 'Ana Silva', exact: true }).waitFor()
    await deleteUser.click()
    await dialog.getByRole('button', { name: 'Excluir usuário', exact: true }).click()
    await page.getByRole('heading', { name: 'Ana Silva', exact: true }).waitFor({ state: 'hidden' })
    check(deletes === 3, `${width}px: exclusões só ocorrem após confirmar`)
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px: sem overflow horizontal`)
    check(errors.length === 0, `${width}px: sem erros de runtime: ${errors.join(', ')}`)
    await context.close()
  }
  for (const staff of [false, undefined]) {
    const context = await browser.newContext()
    await context.addInitScript(() => localStorage.setItem('datafood.session', '1'))
    const page = await context.newPage()
    let managementCalls = 0
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/management/')) managementCalls++
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(path === '/api/users/me/' ? { ...user, is_staff: staff } : { count: 0, results: [], next: null }) })
    })
    await page.goto(`${FRONT}/administracao`)
    await page.waitForURL('**/chat')
    check(managementCalls === 0, `sem is_staff=${String(staff)}: bloqueia página mesmo com role admin`)
    check(await page.getByRole('link', { name: 'Administração', exact: true }).count() === 0, 'sem link administrativo para conta sem permissão')
    await context.close()
  }
  console.log(`${checks} verificações passaram.`)
} finally { await browser.close() }
