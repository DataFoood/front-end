import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const FRONT = process.env.FRONT_URL || 'http://localhost:3000'
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
let checks = 0
const check = (value, message) => { assert.ok(value, message); checks++; console.log(`✓ ${message}`) }
try {
  if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true })
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/api/**', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ count: 0, results: [], next: null, previous: null }) }))
    await page.goto(`${FRONT}/`, { waitUntil: 'networkidle' })
    const opening = page.locator('#momentos a').first().locator('..')
    const before = await opening.evaluate(element => getComputedStyle(element).clipPath)
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.querySelector('#momentos').offsetTop) })
    await page.waitForFunction(() => {
      const element = document.querySelector('#momentos a')?.parentElement
      return element && getComputedStyle(element).clipPath.startsWith('inset(0%')
    })
    check(before !== await opening.evaluate(element => getComputedStyle(element).clipPath), `${width}px: fotos se abrem conforme a rolagem`)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForFunction(() => document.querySelector('#momentos a')?.parentElement && getComputedStyle(document.querySelector('#momentos a').parentElement).clipPath.includes('12%'))
    check(true, `${width}px: efeito acompanha a volta da rolagem`)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#momentos a').parentElement).clipPath === 'none')
    check(await opening.evaluate(element => getComputedStyle(element).clipPath) === 'none', `${width}px: redução de movimento preserva as fotos abertas`)
    await page.goto(`${FRONT}/explorar`, { waitUntil: 'networkidle' })
    const footer = await page.getByRole('contentinfo').boundingBox()
    check(footer.y + footer.height >= 899, `${width}px: rodapé da exploração vazia chega ao fim da janela`)
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px: página curta não transborda horizontalmente`)
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/footer-${width}.png`, fullPage: true })
    check(errors.length === 0, `${width}px: home e exploração sem erros de execução`)
    await context.close()
  }
  console.log(`${checks} verificações de home e rodapé passaram.`)
} finally { await browser.close() }
