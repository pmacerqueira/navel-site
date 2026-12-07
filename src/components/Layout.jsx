import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'
import Breadcrumbs from './Breadcrumbs'
import CookieConsent from './CookieConsent'
import MessengerButton from './MessengerButton'
import NavelDashboardButton from './NavelDashboardButton'
import TawkWidget from './TawkWidget'
import PageTitle from './PageTitle'
import LangQuerySync from './LangQuerySync'
import Analytics from './Analytics'
import CampaignBanner from './CampaignBanner'

export default function Layout({ children }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const isReservedArea = pathname === '/area-reservada' || pathname === '/admin'

  return (
    <>
      <LangQuerySync />
      <Analytics />
      <PageTitle />
      <CookieConsent />
      <NavelDashboardButton />
      <MessengerButton />
      <TawkWidget />
      <a href="#main-content" className="skip-link">
        {t('a11y.skipToContent')}
      </a>
      <Header />
      <main id="main-content" className={`main-content ${isReservedArea ? 'main-content--reserved' : ''}`} tabIndex={-1}>
        <div className="main-content__inner">
          {!isReservedArea && <CampaignBanner />}
          <Breadcrumbs />
          {children}
        </div>
      </main>
      <Footer />
    </>
  )
}
