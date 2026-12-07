/**
 * Liga a medição ao router: page views por rota e cliques de contacto
 * (telefone, e-mail, WhatsApp, Messenger, redes sociais, catálogos PDF).
 */
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { captureOrigin, startAnalytics, trackEvent, trackPageView } from '../utils/analytics'

function classifyLink(href) {
  if (href.startsWith('tel:')) return ['contact', { method: 'phone', value: href.slice(4) }]
  if (href.startsWith('mailto:')) return ['contact', { method: 'email' }]
  if (/wa\.me\/\d/.test(href)) return ['contact', { method: 'whatsapp' }]
  if (/m\.me\//.test(href)) return ['contact', { method: 'messenger' }]
  if (/facebook\.com\/(navel\.acores|sharer)/.test(href)) return ['social_click', { network: 'facebook' }]
  if (/instagram\.com\//.test(href)) return ['social_click', { network: 'instagram' }]
  if (/\.pdf($|\?)/i.test(href)) return ['catalog_open', { file_name: href.split('/').pop() }]
  return null
}

export default function Analytics() {
  const { pathname } = useLocation()
  const activeRef = useRef(false)

  useEffect(() => {
    captureOrigin()
    activeRef.current = startAnalytics()
    const onAccept = () => {
      activeRef.current = startAnalytics()
      if (activeRef.current) trackPageView(window.location.pathname)
    }
    window.addEventListener('navel-cookies-accepted', onAccept)

    const onClick = (e) => {
      const a = e.target.closest?.('a[href]')
      if (!a) return
      const hit = classifyLink(a.getAttribute('href') || '')
      if (hit) trackEvent(hit[0], { ...hit[1], page: window.location.pathname })
    }
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('navel-cookies-accepted', onAccept)
      document.removeEventListener('click', onClick, true)
    }
  }, [])

  useEffect(() => {
    trackPageView(pathname)
  }, [pathname])

  return null
}
