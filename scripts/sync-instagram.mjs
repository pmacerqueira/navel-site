/**
 * Copia as últimas publicações do Instagram @navel.acores para o site
 * (secção «No Instagram» da Home). Corre-se à mão depois de publicar:
 *
 *   npm run sync:instagram
 *
 * Lê META_PAGE_TOKEN / META_IG_USER_ID de .navel-secrets/navel-secrets.env
 * (nunca entram no site) e grava:
 *   src/data/instagram.json              — permalink, data e texto alternativo
 *   public/images/instagram/<id>.webp    — imagem de capa 480×600
 *
 * Publicações com preços ou prazos desactualizados vão para EXCLUIR.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SECRETS = 'C:/Cursor_Projetos/NAVEL/.navel-secrets/navel-secrets.env'
const MAX = 4
const EXCLUIR = new Set([
  '18097673432160364', // AEG Natal: imagens ainda com «até 15 de dezembro»
])

function secrets() {
  const vals = {}
  for (const ln of readFileSync(SECRETS, 'utf8').split(/\r?\n/)) {
    const i = ln.indexOf('=')
    if (ln.startsWith('META_') && i > 0) vals[ln.slice(0, i).trim()] = ln.slice(i + 1).trim()
  }
  return vals
}

function altText(caption = '') {
  const first = caption.split('\n').find((l) => l.trim()) || 'Publicação NAVEL no Instagram'
  return first.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim().slice(0, 140)
}

const { META_PAGE_TOKEN: token, META_IG_USER_ID: ig } = secrets()
const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp'
const res = await fetch(
  `https://graph.facebook.com/v27.0/${ig}/media?fields=${fields}&limit=12&access_token=${token}`,
)
const body = await res.json()
if (!res.ok) {
  console.error('[instagram] erro da API:', body.error?.message)
  process.exit(1)
}

const posts = body.data.filter((p) => !EXCLUIR.has(p.id)).slice(0, MAX)
const outDir = join(root, 'public', 'images', 'instagram')
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const items = []
for (const p of posts) {
  const src = p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url
  const img = Buffer.from(await (await fetch(src)).arrayBuffer())
  await sharp(img).resize(480, 600, { fit: 'cover' }).webp({ quality: 80 }).toFile(join(outDir, `${p.id}.webp`))
  items.push({
    id: p.id,
    permalink: p.permalink,
    data: p.timestamp.slice(0, 10),
    video: p.media_type === 'VIDEO',
    imagem: `/images/instagram/${p.id}.webp`,
    alt: altText(p.caption),
  })
}

writeFileSync(join(root, 'src', 'data', 'instagram.json'), JSON.stringify(items, null, 2) + '\n')
console.log(`[instagram] ${items.length} publicações sincronizadas`)
