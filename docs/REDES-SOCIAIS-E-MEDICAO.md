# Redes sociais, campanhas e medição — navel-site

Estado em **11/11/2026**. Liga o site www.navel.pt à Página do Facebook «Navel - Açores, Lda.»
(`navel.acores`, id 1425839627283454) e ao Instagram **@navel.acores** (id 17841434473984989).
Business Manager: 4488692251352087.

O lado das redes (publicações, legendas, mensagem de ausência, scripts de publicação) está em
`../Tools/campanhas/facebook/` — ver `GUIA-PUBLICACOES.md` e `REGISTO-2026-11-11.md`.

## 1. Regras de comunicação (decididas pelo Pedro)

- **Não divulgar o WhatsApp 962 086 712** em lado nenhum. Em vez disso: «Envie-nos uma mensagem aqui
  ou por mensagem privada e esclarecemos». `WHATSAPP_PHONE` continua em `src/constants.js` mas **não é
  usado** em nenhum componente público.
- O botão flutuante do site é o **Messenger** (`MESSENGER_URL = https://m.me/navel.acores`,
  `src/components/MessengerButton.jsx`, classes `.messenger-btn*` em `src/styles/components.css`).
  Substituiu o antigo `WhatsAppButton` (removido).
- O botão «Partilhar por WhatsApp» (`ShareButtons`, `CatalogCardActions`) **mantém-se**: partilha a
  ligação sem número (`https://wa.me/?text=…`).
- Nada é publicado no Facebook/Instagram sem aprovação do Pedro.
- Marca de compressores: preferência **KAESER** (não acrescentar FINI).

## 2. Medição (Meta Pixel + Google Analytics 4)

| Peça | Onde |
|---|---|
| Carregamento condicionado ao consentimento | `src/utils/analytics.js` (`startAnalytics`, `trackPageView`, `trackEvent`) |
| Ligação ao router e cliques (tel, mailto, WhatsApp, Messenger, redes, PDFs) | `src/components/Analytics.jsx` |
| Consentimento (`navel-cookies-accepted` = `'true'` / `'false'`) | `src/utils/consent.js`, `src/components/CookieConsent.jsx` (botões Recusar/Aceitar) |
| IDs | `navel-site/.env` → `VITE_META_PIXEL_ID`, `VITE_GA4_ID` (sem ID, nada carrega) |

- **Meta Pixel:** conjunto de dados «navel.pt», **ID 1445691674402493** (não é segredo). Criado no
  Gestor de Eventos (Business 4488692251352087), CAPI automática desligada. Em produção desde 11/11.
- **GA4:** propriedade «http://www.navel.pt - GA4» (conta 15380409, propriedade 393525000, fluxo
  web 5724233637), **ID de métricas G-J8XVFXYWLE** (`VITE_GA4_ID`). Em produção desde 12/11; visita de
  teste confirmada no relatório em tempo real. Só carrega com consentimento, como o Pixel.
- Eventos: `lead` (formulário), `contact` (telefone/email/WhatsApp/Messenger), `subscribe`
  (newsletter), `view_campaign`, `share`, `social_click`, `catalog_open`. Mapeados para eventos
  padrão Meta (Lead, Contact, Subscribe, ViewContent) e GA4 (generate_lead, contact, sign_up, …).
- **Origem da visita:** `utm_*`, `fbclid` ou referrer ficam em `sessionStorage['navel-origem']` e
  seguem no corpo do pedido de orçamento («Origem da visita: facebook / post / aeg-natal»).
  Ligações com UTM são geradas por `Tools/campanhas/facebook/utm.py`.
- **CSP** (`public/.htaccess`, linha `Content-Security-Policy`): `script-src` e `connect-src`
  incluem `connect.facebook.net`, `www.facebook.com`, `www.googletagmanager.com`,
  `*.google-analytics.com`, `*.analytics.google.com`. Sem isto o Pixel é bloqueado em silêncio.
  O `.htaccess` só se envia com confirmação explícita do Pedro (enviado a 11/11 com OK).

### Como verificar

- Headless Puppeteer **não** regista eventos (o Facebook ignora robôs). Usar Chrome com janela e
  `--disable-blink-features=AutomationControlled`, ou o separador «Testar eventos» do Gestor de Eventos
  num Chrome normal.
- **Firefox** (proteção contra rastreio) bloqueia `connect.facebook.net`: não aparece nada no
  Gestor de Eventos e isso é normal.
- O painel «Visão geral» do Gestor de Eventos demora até 30 min.

## 3. Campanhas com página própria

- Registo: `src/data/campanhas.js` (`published`, `validUntil`, textos PT); artigos e preços em
  `src/data/campanhas/<slug>.json`, gerados por `Tools/campanhas/aeg/natal-2026/site_export.py`
  (exporta só preço com IVA, nunca custos).
- Página: `src/pages/Campanha.jsx` → `/campanhas/<slug>`; depois de `validUntil` mostra
  «campanha terminada». Botões «Pedir este artigo» abrem `/contacto?assunto=…`.
- Faixa no topo: `src/components/CampaignBanner.jsx` (fechável, `sessionStorage['navel-faixa-fechada']`).
- Home e carrossel: `HOME_CAMPAIGNS` / `HERO_SLIDES` com `validUntil`; filtradas em runtime por
  `stillValid` (definida em `src/data/brands.js`, reexportada por `constants.js`).
- Prerender (`scripts/prerender.mjs`): lê os slugs publicados por regex, espera por `h1` (não por
  número de caracteres — a faixa da campanha enganava a espera e a página de Catálogos saiu vazia
  num envio), e remove `og:`/`twitter:` estáticos duplicados quando o Helmet define os da página.
- Campanhas actuais: **Especial Natal AEG** (`aeg-natal`, até 31/12/2026, 26 artigos, oferta da
  rebarbadora WS8-125S com martelos SDS-Max). **Black Friday Milwaukee** preparada nas Tools mas
  **não publicada** (aguarda aprovação e preços do Nelson Soares).

## 4. Instagram na Home

- `npm run sync:instagram` (`scripts/sync-instagram.mjs`) copia as 4 últimas publicações para
  `src/data/instagram.json` + `public/images/instagram/<id>.webp`. Tokens lidos de
  `.navel-secrets`, nunca entram no site. Correr depois de publicar e fazer build + deploy.
- Lista `EXCLUIR`: post AEG `18097673432160364` (imagens ainda dizem «até 15 de dezembro»).

## 5. Newsletter

- Supabase (projecto `kgvbvgwqkqkfccraaehb`), tabela `newsletter_subscribers`
  (`docs/supabase-newsletter.sql`): RLS — anónimos só inserem; só `comercial@navel.pt` lê/apaga.
  E-mail duplicado (23505) conta como sucesso.
- Lista visível em `/admin` com botão para copiar todos os e-mails.

## 6. Catálogos (actualizados a 11/11/2026)

Beta (Action 2026, Worker 2026, C45PRO 2026, Tabela 2026), Bolas Soluções para a Indústria 2026/27,
Milwaukee (Ferramentas elétricas 2026/27, Acessórios, Ferramenta manual, EPI 2026), Telwin
(Revista 2026, Automotive até 31/01/2027), **FACOM 2026** (alojado no nosso servidor, 21 MB, enviado
com `node scripts/cpanel-deploy.mjs --file=public/... --yes`), King Tony (catálogo online oficial).
PDFs da Bolas/Milwaukee ficam ligados ao servidor do fabricante; só as capas seguem no deploy.

## 7. Deploy (lembrete)

1. `node scripts/cgvs-swap.cjs out` — **nunca** publicar a edição 02 das CGVS sem aprovação.
2. `npm run build` (prebuild faz `merge-locales`).
3. `node scripts/cgvs-swap.cjs back`.
4. `npm run deploy:site` (dry-run) → confirmar que não vai `.php` nem `.htaccess` sem OK →
   `npm run deploy:site -- --yes`.
5. `node scripts/audit-live.mjs https://www.navel.pt <pasta-capturas>` — 13 rotas × desktop/telemóvel
   (imagens partidas, chaves i18n, overflow, erros de consola, ligações sociais/WhatsApp).

`scripts/cgvs-swap.cjs` guarda `src/data/cgvs-pt.js`, `pt.json`, `public/sitemap.xml` e o bloco
`cgvs` de `scripts/pt-ui-patch-data.mjs` em `%TEMP%\navel-cgvs-backup`, põe as versões de `HEAD`
(no sitemap troca só o `<lastmod>` de `condicoes-gerais`, desde 12/11) e repõe tudo com `back`.

## 8. Estado do Git

Em 11/11/2026 o trabalho desta fase está **publicado mas não commitado** (o Pedro não pediu commit).
A edição 02 das CGVS também está na árvore de trabalho e **não** deve ir para produção.
