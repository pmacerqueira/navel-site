import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getCampaign, isCampaignActive, isCampaignUpcoming } from '../data/campanhas'
import ShareButtons from '../components/ShareButtons'
import SocialLinks from '../components/SocialLinks'
import { assetUrl } from '../utils/assetUrl'
import { trackEvent } from '../utils/analytics'

function quoteLink(subject) {
  return `/contacto?assunto=${encodeURIComponent(subject)}`
}

export default function Campanha() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const c = getCampaign(slug)
  const active = c && isCampaignActive(c)

  useEffect(() => {
    if (active) trackEvent('view_campaign', { content_name: c.titulo, content_category: c.marca })
  }, [active, c])

  if (!active) {
    return (
      <section className="section page-hero">
        <div className="container container--narrow">
          <h1>{c ? c.titulo : t('campaign.notFoundTitle')}</h1>
          <p className="text-muted page-hero__lead">
            {c && isCampaignUpcoming(c) ? `${c.prazo}. ${t('campaign.upcoming')}` : t('campaign.ended')}
          </p>
          <div className="campaign-ended__actions">
            <Link to="/catalogos" className="btn btn--primary">{t('campaign.seeCatalogs')}</Link>
            <Link to="/contacto" className="btn btn--outline">{t('nav.requestQuote')}</Link>
          </div>
        </div>
      </section>
    )
  }

  const path = `/campanhas/${c.slug}`

  return (
    <>
      <section className="section campaign-hero">
        <div className="container campaign-hero__inner">
          <div className="campaign-hero__content">
            <p className="campaign-hero__kicker">
              {t('campaign.kicker')} · {c.prazo}
            </p>
            <h1 className="campaign-hero__title">{c.titulo}</h1>
            <p className="campaign-hero__lead text-muted">{c.lead}</p>
            {c.oferta && (
              <p className="campaign-hero__offer">
                <span aria-hidden="true">🎁</span> {c.oferta}
              </p>
            )}
            <div className="campaign-hero__actions">
              <Link
                to={quoteLink(c.assunto)}
                className="btn btn--primary"
                onClick={() => trackEvent('lead', { step: 'cta', content_name: c.titulo })}
              >
                {t('campaign.askQuote')}
              </Link>
              <a href="tel:+351296630123" className="btn btn--outline">
                {t('campaign.call')} 296 630 123
              </a>
            </div>
            <ShareButtons path={path} title={c.titulo} className="campaign-hero__share" />
          </div>
          <picture className="campaign-hero__cover">
            {c.capaWebp && <source srcSet={assetUrl(c.capaWebp)} type="image/webp" />}
            <img src={assetUrl(c.capa)} alt={c.titulo} width="540" height="540" decoding="async" fetchpriority="high" />
          </picture>
        </div>
      </section>

      {c.grupos.map((g) => (
        <section key={g.titulo} className="section campaign-group" aria-labelledby={`grp-${g.kicker}`}>
          <div className="container">
            <p className="campaign-group__kicker">{g.kicker}</p>
            <h2 id={`grp-${g.kicker}`} className="campaign-group__title">{g.titulo}</h2>
            <ul className="campaign-grid">
              {g.itens.map((it) => (
                <li key={it.modelo} className="card campaign-product">
                  {it.novidade && <span className="campaign-product__badge">{t('campaign.new')}</span>}
                  <div className="campaign-product__img">
                    {it.imagem && (
                      <img src={assetUrl(it.imagem)} alt={`AEG ${it.modelo}`} width="300" height="300" loading="lazy" decoding="async" />
                    )}
                  </div>
                  <div className="campaign-product__body">
                    <h3 className="campaign-product__model">{it.modelo}</h3>
                    <p className="campaign-product__desc text-muted">{it.descricao}</p>
                    <p className="campaign-product__price">
                      {it.preco}
                      <span className="campaign-product__vat">{t('campaign.vatIncluded')}</span>
                    </p>
                    <Link
                      to={quoteLink(`${c.assunto} — ${it.modelo}`)}
                      className="btn btn--outline btn--sm campaign-product__cta"
                      onClick={() => trackEvent('lead', { step: 'produto', content_name: it.modelo })}
                    >
                      {t('campaign.askThis')}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      <section className="section campaign-more">
        <div className="container container--narrow campaign-more__box">
          {c.restantes > 0 && (
            <h2 className="campaign-more__title">{t('campaign.moreItems', { count: c.restantes })}</h2>
          )}
          <p className="text-muted">{c.maisTexto || t('campaign.moreText')}</p>
          <div className="campaign-hero__actions campaign-more__actions">
            {c.grupos.length > 0 && (
              <Link to={quoteLink(`${c.assunto} — lista completa`)} className="btn btn--primary">
                {t('campaign.askList')}
              </Link>
            )}
            <a href="tel:+351296630123" className="btn btn--outline">Pico d'Água Park · 296 630 123</a>
            <a href="tel:+351296205293" className="btn btn--outline">Ponta Delgada · 296 205 293</a>
          </div>
          <div className="campaign-more__follow">
            <p className="text-muted">{t('campaign.followUs')}</p>
            <SocialLinks showLabels className="social-links--brand" />
          </div>
          <p className="campaign-more__terms text-muted">{c.termos}</p>
        </div>
      </section>
    </>
  )
}
