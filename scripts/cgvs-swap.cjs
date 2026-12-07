// Uso: node cgvs-swap.cjs out  -> guarda a versão de trabalho do CGVS e põe a de HEAD (como está no site)
//      node cgvs-swap.cjs back -> repõe a versão de trabalho
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')
const bk = path.join(process.env.TEMP, 'navel-cgvs-backup')
const files = ['src/data/cgvs-pt.js', 'scripts/pt-ui-patch-data.mjs', 'public/sitemap.xml', 'src/locales/pt.json']
const head = (f) => execSync(`git show HEAD:${f}`, { encoding: 'utf8', maxBuffer: 1e8 })

if (process.argv[2] === 'out') {
  if (fs.existsSync(bk)) throw new Error('Backup já existe: ' + bk)
  fs.mkdirSync(bk)
  for (const f of files) fs.copyFileSync(f, path.join(bk, f.replace(/\//g, '__')))
  fs.writeFileSync('src/data/cgvs-pt.js', head('src/data/cgvs-pt.js'))
  const cgvsLastmod = /(condicoes-gerais"\/>\s*<lastmod>)([^<]+)(<\/lastmod>)/
  const headDate = head('public/sitemap.xml').match(cgvsLastmod)[2]
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8')
  fs.writeFileSync('public/sitemap.xml', sitemap.replace(cgvsLastmod, `$1${headDate}$3`))
  const cgvsBlock = (s) => s.slice(s.indexOf('  cgvs: {'))
  const work = fs.readFileSync('scripts/pt-ui-patch-data.mjs', 'utf8')
  fs.writeFileSync('scripts/pt-ui-patch-data.mjs', work.replace(cgvsBlock(work), cgvsBlock(head('scripts/pt-ui-patch-data.mjs'))))
  console.log('CGVS de trabalho guardado em', bk)
} else if (process.argv[2] === 'back') {
  for (const f of files) fs.copyFileSync(path.join(bk, f.replace(/\//g, '__')), f)
  fs.rmSync(bk, { recursive: true })
  console.log('CGVS de trabalho reposto')
} else {
  throw new Error('out | back')
}
