import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CANONICAL_ORIGIN } from '../utils/langUrl'
import { trackEvent } from '../utils/analytics'

function withUtm(url, source) {
  const u = new URL(url)
  u.searchParams.set('utm_source', source)
  u.searchParams.set('utm_medium', 'partilha')
  return u.toString()
}

/** Partilhar uma página do site (Facebook, WhatsApp, copiar ligação, partilha nativa). */
export default function ShareButtons({ path, title, className = '' }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const pageUrl = `${CANONICAL_ORIGIN}${path}`
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(withUtm(pageUrl, 'facebook'))}`
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title} — ${withUtm(pageUrl, 'whatsapp')}`)}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(withUtm(pageUrl, 'link'))
      setCopied(true)
      trackEvent('share', { method: 'copy', content_id: path })
      setTimeout(() => setCopied(false), 2500)
    } catch {
      /* clipboard bloqueado */
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url: withUtm(pageUrl, 'nativo') })
      trackEvent('share', { method: 'native', content_id: path })
    } catch {
      /* cancelado */
    }
  }

  return (
    <div className={`share-buttons ${className}`.trim()}>
      <span className="share-buttons__label">{t('share.label')}</span>
      <a
        href={fbHref}
        target="_blank"
        rel="noopener noreferrer"
        className="share-buttons__btn share-buttons__btn--facebook"
        onClick={() => trackEvent('share', { method: 'facebook', content_id: path })}
        aria-label={`${t('share.facebook')} (${t('a11y.opensNewWindow')})`}
      >
        Facebook
      </a>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="share-buttons__btn share-buttons__btn--whatsapp"
        onClick={() => trackEvent('share', { method: 'whatsapp', content_id: path })}
        aria-label={`${t('share.whatsapp')} (${t('a11y.opensNewWindow')})`}
      >
        WhatsApp
      </a>
      <button type="button" className="share-buttons__btn" onClick={copyLink} aria-live="polite">
        {copied ? t('share.copied') : t('share.copy')}
      </button>
      {canNativeShare && (
        <button type="button" className="share-buttons__btn share-buttons__btn--native" onClick={nativeShare}>
          {t('share.more')}
        </button>
      )}
    </div>
  )
}
