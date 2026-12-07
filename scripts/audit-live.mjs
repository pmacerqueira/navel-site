/**
 * Auditoria do site publicado: imagens partidas, chaves i18n por traduzir, overflow horizontal,
 * erros de consola e ligações às redes sociais, em desktop e telemóvel.
 * Uso: node scripts/audit-live.mjs [https://navel.pt] [pasta-screenshots]
 */
import puppeteer from 'puppeteer'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const BASE = process.argv[2] || 'https://navel.pt'
const SHOTS = process.argv[3]
const ROUTES = ['/', '/sobre', '/produtos', '/marcas', '/istobal', '/servicos', '/catalogos', '/contacto',
  '/campanhas/aeg-natal', '/milwaukee', '/privacidade', '/rgpd', '/condicoes-gerais']
const VIEWPORTS = [
  { name: 'desktop', width: 1366, height: 900 },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
]

if (SHOTS) mkdirSync(SHOTS, { recursive: true })
const browser = await puppeteer.launch({ headless: true })
let problems = 0
for (const vp of VIEWPORTS) {
  const page = await browser.newPage()
  await page.setViewport(vp)
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('i18nextLng', 'pt')
    localStorage.setItem('navel-cookies-accepted', 'false')
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  for (const route of ROUTES) {
    errors.length = 0
    const res = await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 90000 })
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) }
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 800))
    })
    const r = await page.evaluate(() => {
      const broken = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src'))
      const text = document.body.innerText
      const rawKeys = [...new Set(text.match(/\b(?:home|catalogs|news|nav|footer|hero|campaign|share|auth|cookies|seo|products|brands|services|contact|about)\.[a-z][A-Za-z0-9_]+\b/g) || [])]
      const overflow = document.documentElement.scrollWidth - window.innerWidth
      const social = [...document.querySelectorAll('a[href*="facebook.com"],a[href*="instagram.com"]')].map((a) => a.href)
      const wa = [...document.querySelectorAll('a[href*="wa.me"]')].map((a) => a.href.replace(/\?.*/, ''))
      return { title: document.title, broken, rawKeys, overflow, social: [...new Set(social)], wa: [...new Set(wa)], h1: document.querySelector('h1')?.innerText?.slice(0, 60) }
    })
    const bad = res.status() >= 400 || r.broken.length || r.rawKeys.length || r.overflow > 2 || errors.length
    if (bad) problems++
    console.log(`${bad ? '✗' : '✓'} [${vp.name}] ${route} ${res.status()} | ${r.h1 || '(sem h1)'} | social=${r.social.length} wa=${r.wa.join(',') || '-'}`
      + (r.broken.length ? `\n    imagens partidas: ${r.broken.join(', ')}` : '')
      + (r.rawKeys.length ? `\n    chaves por traduzir: ${r.rawKeys.join(', ')}` : '')
      + (r.overflow > 2 ? `\n    overflow horizontal: ${r.overflow}px` : '')
      + (errors.length ? `\n    erros: ${[...new Set(errors)].slice(0, 3).join(' || ').slice(0, 300)}` : ''))
    if (SHOTS && ['/', '/catalogos', '/campanhas/aeg-natal'].includes(route)) {
      await page.screenshot({ path: join(SHOTS, `${vp.name}${route.replace(/\//g, '_') || '_home'}.png`), fullPage: vp.name === 'mobile' ? false : false })
    }
  }
  await page.close()
}
await browser.close()
console.log(problems ? `\n${problems} página(s) com problemas` : '\nSem problemas')
