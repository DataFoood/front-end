import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const FRONT = process.env.FRONT_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
let checks = 0
const check = (value, message) => { assert.ok(value, message); checks++; console.log(`✓ ${message}`) }
try {
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    await context.addInitScript(() => localStorage.setItem('datafood.session', '1'))
    const page = await context.newPage(), errors = []
    page.on('pageerror', error => errors.push(error.message))
    const images = []
    let cover = '', website = '', withoutPhoto = false
    const restaurant = () => ({ id: 42, name: 'Restaurante sem dono', slug: 'sem-dono', owner: null, cnpj: null,
      description: 'Cozinha caseira', phone: '', email: '', website, menu_url: '', whatsapp_number: '', cover_image: cover || images[0]?.url || '',
      images, address: null, business_hours: [], items: [], cuisines: [], ambients: [], price_ranges: [], service_models: [],
      target_audiences: [], business_models: [], physical_formats: [], sources: [], average_rating: '0', total_reviews: 0, has_reviewed: false })
    await page.route('**/api/**', async route => {
      const req = route.request(), url = new URL(req.url()), path = url.pathname
      const send = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
      if (path === '/api/users/me/') return send({ id: 1, name: 'Admin', email: 'admin@test.example', role: 'admin', is_staff: true, level: 1, allow_info: false, is_active: true, avatar_url: '' })
      if (path === '/api/restaurants/favorites/') return send({ results: [], count: 0, next: null })
      if (path === '/api/restaurants/taxonomies/') return send(Object.fromEntries(['cuisines','ambients','price_ranges','service_models','target_audiences','business_models','physical_formats'].map(key => [key, []])))
      if (path === '/api/restaurants/42/') {
        if (req.method() === 'PATCH') { const body = req.postDataJSON(); if ('cover_image' in body) cover = body.cover_image; if ('website' in body) website = body.website }
        return send(restaurant())
      }
      if (path === '/api/restaurants/42/images/' && req.method() === 'POST') { images.push({ id: images.length + 1, url: req.postDataJSON().url }); return send(images.at(-1), 201) }
      const image = path.match(/^\/api\/restaurants\/42\/images\/(\d+)\/$/)
      if (image && req.method() === 'DELETE') { const index = images.findIndex(i => i.id === Number(image[1])); if (cover === images[index]?.url) cover = ''; images.splice(index, 1); return route.fulfill({ status: 204 }) }
      if (path === '/api/management/restaurants/') { withoutPhoto = url.searchParams.get('without_photo') === 'true'; return send({ results: withoutPhoto && images.length ? [] : [{ ...restaurant(), is_demo: false }], count: withoutPhoto && images.length ? 0 : 1, next: null }) }
      throw new Error(`API inesperada: ${req.method()} ${path}`)
    })
    await page.goto(`${FRONT}/administracao?aba=restaurantes`)
    await page.getByRole('link', { name: 'Editar cadastro e fotos', exact: true }).click()
    await page.getByRole('heading', { name: 'Restaurante sem dono', exact: true }).waitFor()
    const input = page.getByRole('textbox', { name: 'URL da foto', exact: true })
    await input.fill(`${FRONT}/images/fresh-pasta.webp`)
    await page.getByRole('button', { name: 'Adicionar foto', exact: true }).click()
    await page.getByText('Capa atual', { exact: true }).waitFor()
    check(images.length === 1, `${width}px: admin adiciona foto em restaurante sem dono`)
    await input.fill(`${FRONT}/images/coffee-moment.webp`)
    await page.getByRole('button', { name: 'Adicionar foto', exact: true }).click()
    await page.getByRole('button', { name: 'Usar como capa', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('main img')?.getAttribute('src')?.includes('coffee-moment'))
    check(cover.endsWith('coffee-moment.webp'), `${width}px: troca de capa persiste pela API`)
    await page.getByRole('link', { name: 'Informações', exact: true }).click()
    await page.getByLabel('Site', { exact: true }).fill('https://example.org')
    await page.getByRole('button', { name: 'Salvar informações', exact: true }).click()
    await page.getByText('Informações salvas.', { exact: true }).waitFor()
    check(website === 'https://example.org', `${width}px: admin completa informações do cadastro`)
    check(await page.getByRole('button', { name: 'Remover restaurante', exact: true }).count() === 0, `${width}px: edição mantém exclusão na gestão com sua confirmação própria`)
    await page.getByRole('link', { name: 'Voltar aos restaurantes', exact: true }).click()
    await page.getByLabel('Somente sem foto', { exact: true }).click()
    await page.getByRole('heading', { name: 'Nenhum resultado', exact: true }).waitFor()
    check(withoutPhoto, `${width}px: filtro de fotos ausentes usa o backend`)
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px: gestão sem overflow`)
    check(errors.length === 0, `${width}px: sem erros de runtime: ${errors.join(', ')}`)
    await context.close()
  }
  console.log(`${checks} verificações passaram.`)
} finally { await browser.close() }
