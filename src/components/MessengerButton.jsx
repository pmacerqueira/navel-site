import { useTranslation } from 'react-i18next'
import { MESSENGER_URL } from '../constants'

export default function MessengerButton() {
  const { t } = useTranslation()
  return (
    <a
      href={MESSENGER_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="messenger-btn"
      aria-label={t('messenger.ariaLabel')}
      title={t('messenger.title')}
    >
      <span className="messenger-btn__tooltip">{t('messenger.title')}</span>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="28" height="28">
        <path d="M12 0C5.24 0 0 4.952 0 11.64c0 3.499 1.434 6.522 3.769 8.61a.96.96 0 0 1 .323.683l.065 2.135a.96.96 0 0 0 1.347.85l2.381-1.053a.96.96 0 0 1 .641-.046A13 13 0 0 0 12 23.28c6.76 0 12-4.952 12-11.64S18.76 0 12 0m7.207 8.954-3.525 5.594a1.8 1.8 0 0 1-2.603.48l-2.804-2.103a.72.72 0 0 0-.867.003l-3.786 2.873c-.505.384-1.166-.222-.828-.758l3.525-5.594a1.8 1.8 0 0 1 2.603-.48l2.804 2.103a.72.72 0 0 0 .867-.003l3.786-2.873c.505-.384 1.166.222.828.758" />
      </svg>
    </a>
  )
}
