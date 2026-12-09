/**
 * Pós-build: HTML estático por rota pública (PT, sem ?lng) para melhor rastreio.
 * Usa vite preview + Puppeteer. Requer: npm install (devDependency puppeteer).
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { spawn } from 'child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const dist = join(root, 'dist')
const PORT = process.env.PRERENDER_PORT || '4188'

const ROUTES = [
  '/',
  '/sobre',
  '/produtos',
  '/marcas',
  '/milwaukee',
  '/istobal',
  '/servicos',
  '/catalogos',
  '/contacto',
  '/privacidade',
  '/rgpd',
  '/condicoes-gerais',
  ...publishedCampaignRoutes(),
]

/** /campanhas/<slug> das campanhas com `published: true` em src/data/campanhas.js */
function publishedCampaignRoutes() {
  const src = readFileSync(join(root, 'src', 'data', 'campanhas.js'), 'utf8')
  const routes = []
  for (const m of src.matchAll(/slug:\s*'([^']+)',\s*published:\s*true/g)) {
    routes.push(`/campanhas/${m[1]}`)
  }
  return routes
}

if (!existsSync(dist)) {
  console.error('[prerender] dist/ não existe. Corra vite build primeiro.')
  process.exit(1)
}

const viteJs = join(root, 'node_modules', 'vite', 'bin', 'vite.js')
if (!existsSync(viteJs)) {
  console.error('[prerender] node_modules/vite não encontrado.')
  process.exit(1)
}

const child = spawn(process.execPath, [viteJs, 'preview', '--port', PORT, '--strictPort'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env },
})

function killPreview() {
  try {
    child.kill('SIGTERM')
  } catch {
    /* ignore */
  }
}

async function waitForHttp(ms = 120000) {
  const deadline = Date.now() + ms
  const url = `http://127.0.0.1:${PORT}/`
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      /* servidor ainda a subir */
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error('Timeout à espera do vite preview em ' + url)
}

process.on('SIGINT', () => {
  killPreview()
  process.exit(1)
})

let exitCode = 0
try {
  await waitForHttp()
  const { default: puppeteer } = await import('puppeteer')
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--lang=pt-PT'],
  })
  const page = await browser.newPage()
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(Navigator.prototype, 'language', { get: () => 'pt-PT' })
    Object.defineProperty(Navigator.prototype, 'languages', { get: () => ['pt-PT', 'pt'] })
  })
  await page.setViewport({ width: 1280, height: 900 })

  for (const route of ROUTES) {
    const url = `http://127.0.0.1:${PORT}${route}`
    process.stdout.write(`[prerender] ${url}\n`)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.waitForFunction(
      (expectedRoute) => {
        const m = document.querySelector('main#main-content')
        if (!m) return false
        /* A faixa de campanha e as migalhas aparecem antes da página (lazy) carregar. */
        const page = m.cloneNode(true)
        page.querySelectorAll('.campaign-banner, .breadcrumbs').forEach((el) => el.remove())
        if (page.textContent.trim().length <= 40) return false
        /* react-helmet-async escreve o <head> num efeito, depois do conteúdo. */
        const canon = document.querySelector('link[rel="canonical"][data-rh]')
        if (!canon) return false
        const href = canon.getAttribute('href') || ''
        if (
          expectedRoute !== '/' &&
          (href === 'https://navel.pt/' || href === 'https://navel.pt')
        ) {
          return false
        }
        const desc = document.querySelector('meta[name="description"][data-rh]')
        const content = desc?.getAttribute('content') || ''
        return Boolean(content) && !content.startsWith('seo.')
      },
      { timeout: 90000 },
      route,
    )
    /* O Facebook e o Google lêem o HTML sem voltar a executar JavaScript.
       O index.html traz description, canonical, OG e Twitter da homepage.
       Quando o react-helmet já definiu as da página (data-rh), ficam só essas. */
    await page.evaluate(() => {
      const key = (el) => el.getAttribute('property') || el.getAttribute('name')
      const managed = new Set(
        [...document.head.querySelectorAll('meta[data-rh]')].map(key).filter(Boolean),
      )
      document.head
        .querySelectorAll('meta[property^="og:"]:not([data-rh]), meta[name^="twitter:"]:not([data-rh])')
        .forEach((el) => {
          if (managed.has(key(el))) el.remove()
        })
      if (document.head.querySelector('meta[name="description"][data-rh]')) {
        document.head
          .querySelectorAll('meta[name="description"]:not([data-rh])')
          .forEach((el) => el.remove())
      }
      if (document.head.querySelector('link[rel="canonical"][data-rh]')) {
        document.head
          .querySelectorAll('link[rel="canonical"]:not([data-rh])')
          .forEach((el) => el.remove())
      }
    })
    const seo = await page.evaluate(() => ({
      title: document.title,
      descriptions: [...document.head.querySelectorAll('meta[name="description"]')].map((el) =>
        el.getAttribute('content'),
      ),
      canonicals: [...document.head.querySelectorAll('link[rel="canonical"]')].map((el) =>
        el.getAttribute('href'),
      ),
    }))
    if (seo.descriptions.length !== 1 || seo.canonicals.length !== 1) {
      throw new Error(
        `[prerender] ${route}: esperava 1 description e 1 canonical, veio ${JSON.stringify(seo)}`,
      )
    }
    if (route !== '/' && (seo.canonicals[0] === 'https://navel.pt/' || seo.canonicals[0] === 'https://navel.pt')) {
      throw new Error(`[prerender] ${route}: canonical ainda é o da homepage (${seo.canonicals[0]})`)
    }
    if (seo.descriptions.some((d) => !d || d.startsWith('seo.'))) {
      throw new Error(`[prerender] ${route}: description por resolver (${seo.descriptions[0]})`)
    }
    if (seo.canonicals[0].includes('?')) {
      throw new Error(`[prerender] ${route}: canonical PT não deve levar ?lng (${seo.canonicals[0]})`)
    }
    const html = await page.content()
    if (route === '/') {
      writeFileSync(join(dist, 'index.html'), html)
    } else {
      const dir = join(dist, route.slice(1))
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'index.html'), html)
    }
  }

  await browser.close()
  process.stdout.write(`[prerender] OK (${ROUTES.length} rotas, idioma default PT)\n`)
} catch (err) {
  console.error('[prerender] Falhou:', err.message || err)
  exitCode = 1
} finally {
  killPreview()
}

process.exit(exitCode)
