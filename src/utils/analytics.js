/**
 * Medição de audiência (Meta Pixel + Google Analytics 4), só após consentimento.
 * IDs em .env: VITE_META_PIXEL_ID e VITE_GA4_ID. Sem IDs, nada é carregado.
 *
 * Também guarda a origem da visita (utm_* ou referrer de redes sociais) em
 * sessionStorage, para juntar ao pedido de orçamento — fica no dispositivo e
 * só é enviada se o visitante submeter o formulário.
 */
import { hasCookieConsent } from './consent'

const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || ''
const GA4_ID = import.meta.env.VITE_GA4_ID || ''
const ORIGIN_KEY = 'navel-origem'

let started = false

function loadPixel() {
  if (!PIXEL_ID || window.fbq) return
  const fbq = function (...args) {
    fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args)
  }
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  window.fbq = fbq
  window._fbq = fbq
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)
  window.fbq('init', PIXEL_ID)
}

function loadGa4() {
  if (!GA4_ID || window.gtag) return
  window.dataLayer = window.dataLayer || []
  window.gtag = function () {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', GA4_ID, { send_page_view: false, anonymize_ip: true })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`
  document.head.appendChild(s)
}

/** Carrega os scripts se houver consentimento; devolve true se a medição está activa. */
export function startAnalytics() {
  if (started) return true
  if (typeof window === 'undefined' || !hasCookieConsent()) return false
  if (!PIXEL_ID && !GA4_ID) return false
  started = true
  loadPixel()
  loadGa4()
  return true
}

export function trackPageView(path) {
  if (!started) return
  window.fbq?.('track', 'PageView')
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  })
}

const META_STANDARD = {
  lead: 'Lead',
  contact: 'Contact',
  subscribe: 'Subscribe',
  view_campaign: 'ViewContent',
}
const GA4_NAMES = {
  lead: 'generate_lead',
  contact: 'contact',
  subscribe: 'sign_up',
  view_campaign: 'view_promotion',
  share: 'share',
  social_click: 'select_content',
  catalog_open: 'file_download',
}

/** Eventos da NAVEL: lead, contact, subscribe, view_campaign, share, social_click, catalog_open. */
export function trackEvent(name, params = {}) {
  if (!started) return
  const meta = META_STANDARD[name]
  if (meta) window.fbq?.('track', meta, params)
  else window.fbq?.('trackCustom', name, params)
  window.gtag?.('event', GA4_NAMES[name] || name, params)
}

const SOCIAL_REFERRERS = [
  ['facebook', /(^|\.)facebook\.com$|(^|\.)fb\.com$|^l\.facebook\.com$|^m\.facebook\.com$/],
  ['instagram', /(^|\.)instagram\.com$/],
  ['google', /(^|\.)google\./],
]

/** Primeira origem conhecida na sessão (utm_* > referrer). */
export function captureOrigin() {
  if (typeof window === 'undefined') return
  try {
    if (sessionStorage.getItem(ORIGIN_KEY)) return
    const q = new URLSearchParams(window.location.search)
    const parts = []
    if (q.get('utm_source')) {
      parts.push(q.get('utm_source'))
      if (q.get('utm_medium')) parts.push(q.get('utm_medium'))
      if (q.get('utm_campaign')) parts.push(q.get('utm_campaign'))
    } else if (q.get('fbclid')) {
      parts.push('facebook/instagram (anúncio ou publicação)')
    } else if (document.referrer) {
      const host = new URL(document.referrer).hostname
      if (host !== window.location.hostname) {
        const hit = SOCIAL_REFERRERS.find(([, re]) => re.test(host))
        parts.push(hit ? hit[0] : host)
      }
    }
    if (parts.length) sessionStorage.setItem(ORIGIN_KEY, parts.join(' / '))
  } catch {
    /* sessionStorage indisponível */
  }
}

export function getOrigin() {
  try {
    return sessionStorage.getItem(ORIGIN_KEY) || ''
  } catch {
    return ''
  }
}
