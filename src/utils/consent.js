/**
 * Utilitários para consentimento de cookies (RGPD)
 * Valor guardado: 'true' (aceitou estatística/marketing) ou 'false' (recusou).
 */

export const CONSENT_KEY = 'navel-cookies-accepted'

function readConsent() {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

export function hasCookieConsent() {
  return readConsent() === 'true'
}

export function hasConsentDecision() {
  const v = readConsent()
  return v === 'true' || v === 'false'
}
