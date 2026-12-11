// src/lib/consent.ts — Gestion centralisée du consentement analytics (RGPD & Loi CI 2013-450).

export const CONSENT_STORAGE_KEY = '2cgc_cookie_consent';
export const CONSENT_EVENT = '2cgc_consent_updated';
export const CONSENT_OPEN_EVENT = '2cgc_consent_open';

export function openConsentBanner(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

export type ConsentStatus = 'accepted' | 'rejected' | null;

export function getConsent(): ConsentStatus {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'rejected') return val;
    return null;
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return getConsent() === 'accepted';
}

export function setConsent(status: 'accepted' | 'rejected'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: status }));
  } catch {
    // Mode privé ou stockage indisponible
  }
}
