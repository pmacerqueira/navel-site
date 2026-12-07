import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { activeCampaigns } from '../data/campanhas'

const DISMISS_KEY = 'navel-faixa-fechada'

/** Faixa no topo de todas as páginas com a campanha em curso. */
export default function CampaignBanner() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) || ''
    } catch {
      return ''
    }
  })
  const c = activeCampaigns()[0]
  if (!c || dismissed === c.slug || pathname === `/campanhas/${c.slug}`) return null

  function close() {
    try {
      sessionStorage.setItem(DISMISS_KEY, c.slug)
    } catch {
      /* ignore */
    }
    setDismissed(c.slug)
  }

  return (
    <div className="campaign-banner" role="region" aria-label={t('campaign.bannerLabel')}>
      <div className="container campaign-banner__inner">
        <Link to={`/campanhas/${c.slug}`} className="campaign-banner__link">
          <span className="campaign-banner__text">{c.faixa}</span>
          <span className="campaign-banner__cta">{c.faixaCta || t('campaign.bannerCta')} →</span>
        </Link>
        <button type="button" className="campaign-banner__close" onClick={close} aria-label={t('campaign.bannerClose')}>
          ×
        </button>
      </div>
    </div>
  )
}
