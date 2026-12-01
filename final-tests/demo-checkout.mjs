// UI isolada; emissão, assinatura e resgate reais são verificados no backend.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const FRONT = process.env.FRONT_URL || 'http://localhost:3000'
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
let checks = 0
const check = (condition, label) => { assert.ok(condition, label); checks++; console.log(`✓ ${label}`) }
const issuedCode = 'PRO-DEMO-COUPON-ONLY-FOR-THIS-ACCOUNT'
try {
  if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true })
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, permissions: ['clipboard-read', 'clipboard-write'] })
    await context.addInitScript(() => localStorage.setItem('datafood.session', '1'))
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    let enabled = true, issueCalls = 0, redeemCalls = 0, failIssue = true, failRedeem = true
    let user = { id: 1, name: 'Ana', email: 'ana@test.example', cpf: null, phone: '', gender: '', birthday: null,
      avatar_url: '', banner_url: '', role: 'customer', level: 1, allow_info: false, choice_mode: false, is_active: true, created_at: '2026-11-19T12:00:00Z' }
    await page.route('**/api/**', async route => {
      const request = route.request(), path = new URL(request.url()).pathname
      const respond = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })
      if (path === '/api/users/me/') return respond(user)
      if (path === '/api/restaurants/favorites/') return respond({ count: 0, next: null, previous: null, results: [] })
      if (path === '/api/users/premium/demo-checkout/') {
        if (request.method() === 'GET') return respond({ enabled })
        issueCalls++
        assert.deepEqual(request.postDataJSON(), { method: 'card' })
        await new Promise(resolve => setTimeout(resolve, 200))
        if (failIssue) { failIssue = false; return respond({ detail: 'Simulação indisponível. Tente novamente.' }, 503) }
        return respond({ code: issuedCode, simulated: true, expires_at: new Date(Date.now() + 86400000).toISOString() })
      }
      if (path === '/api/users/premium/redeem/') {
        redeemCalls++
        assert.deepEqual(request.postDataJSON(), { code: issuedCode })
        if (failRedeem) { failRedeem = false; return respond({ detail: 'Não foi possível ativar agora.' }, 503) }
        user = { ...user, level: 2 }
        return respond(user)
      }
      throw new Error(`Requisição não prevista: ${path}`)
    })
    await page.goto(`${FRONT}/pro`, { waitUntil: 'domcontentloaded' })
    const simulate = page.getByRole('button', { name: 'Simular pagamento e receber cupom', exact: true })
    await simulate.waitFor()
    check(await page.getByText('Demonstração · sem cobrança', { exact: true }).isVisible(), `${width}px: simulação é identificada`)
    check(await page.locator('input[type="text"], input[type="number"], input[type="password"]').count() === 0, `${width}px: não solicita dados financeiros`)
    check(issueCalls === 0 && redeemCalls === 0, `${width}px: abrir a seção não emite nem ativa cupom`)
    await page.getByRole('radio', { name: 'Cartão fictício', exact: true }).check()
    await simulate.click()
    await page.getByRole('alert').filter({ hasText: 'Simulação indisponível' }).waitFor()
    check(await page.getByRole('radio', { name: 'Cartão fictício', exact: true }).isChecked(), `${width}px: falha preserva a forma escolhida`)
    await simulate.evaluate(button => { button.click(); button.click() })
    await page.getByRole('heading', { name: 'Seu cupom PRO chegou.', exact: true }).waitFor()
    check(issueCalls === 2, `${width}px: duplo clique gera só uma nova emissão`)
    check(redeemCalls === 0 && user.level === 1, `${width}px: receber o cupom ainda não altera o plano`)
    check(await page.getByRole('textbox', { name: 'Cupom PRO da sua conta', exact: true }).inputValue() === issuedCode, `${width}px: mostra o cupom emitido pelo backend`)
    await page.getByRole('button', { name: 'Copiar cupom', exact: true }).click()
    await page.getByRole('button', { name: 'Cupom copiado', exact: true }).waitFor()
    check(await page.evaluate(() => navigator.clipboard.readText()) === issuedCode, `${width}px: copia o cupom`)
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/coupon-${width}.png`, fullPage: true })
    const redeem = page.getByRole('button', { name: 'Ativar meu PRO', exact: true })
    await redeem.click()
    await page.getByRole('alert').filter({ hasText: 'Não foi possível ativar agora.' }).waitFor()
    check(await page.getByRole('textbox', { name: 'Cupom PRO da sua conta', exact: true }).inputValue() === issuedCode, `${width}px: falha de resgate preserva o cupom`)
    await redeem.click()
    await page.getByRole('heading', { name: 'Seu PRO está ativo.', exact: true }).waitFor()
    check(user.level === 2 && user.allow_info === false && user.role === 'customer', `${width}px: ativa somente o plano`)
    check(await page.getByRole('link', { name: 'Minha privacidade', exact: true }).getAttribute('href') === '/perfil?aba=privacidade', `${width}px: orienta consentimento separado`)
    await page.reload()
    await page.getByRole('heading', { name: 'Seu PRO está ativo.', exact: true }).waitFor()
    check(issueCalls === 2, `${width}px: plano ativo não emite outro cupom`)
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px: página cabe na tela`)
    user = { ...user, level: 1 }; enabled = false
    await page.reload()
    await page.getByText(/A demonstração está desativada/).waitFor()
    check(await simulate.isDisabled(), `${width}px: configuração desativada bloqueia emissão`)
    check(errors.length === 0, `${width}px: sem erros JavaScript`)
    await context.close()
  }
  console.log(`${checks} verificações de pagamento simulado passaram.`)
} finally { await browser.close() }
