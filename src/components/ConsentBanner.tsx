"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';
import { ShieldCheck } from 'lucide-react';
import type { Locale } from '@/lib/dictionaries';
import { CONSENT_OPEN_EVENT, getConsent, openConsentBanner, setConsent } from '@/lib/consent';

interface ConsentBannerProps {
  lang: Locale;
}

export default function ConsentBanner({ lang }: ConsentBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = getConsent();
    const onOpen = () => setVisible(true);
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    let id: number | undefined;
    if (existing === null) {
      // Déclenchement asynchrone après hydratation pour éviter tout décalage SSR
      id = window.setTimeout(() => setVisible(true), 0);
    }
    return () => {
      if (id !== undefined) window.clearTimeout(id);
      window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
    };
  }, []);

  if (!visible) return null;

  const isFr = lang === 'fr';
  const hasPostHog = Boolean(
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST
  );

  const handleChoice = (choice: 'accepted' | 'rejected') => {
    setConsent(choice);
    if (hasPostHog) {
      if (choice === 'accepted') {
        posthog.opt_in_capturing();
      } else {
        posthog.opt_out_capturing();
      }
    }
    setVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-label={isFr ? 'Gestion des cookies et de la mesure d’audience' : 'Cookie and analytics preferences'}
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-5 md:right-auto md:max-w-md z-40 bg-[#002B5B] text-white border border-white/15 rounded-2xl shadow-2xl p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#FFD700]/15 text-[#FFD700] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
          <div>
            <p className="font-bold text-white mb-1">
              {isFr ? 'Respect de votre vie privée' : 'Your privacy matters'}
            </p>
            <p className="text-white/80 text-xs">
              {isFr
                ? "2CGC utilise des cookies techniques indispensables au fonctionnement du site et, avec votre accord, des outils de mesure d'audience anonymisés (PostHog, Google Analytics)."
                : '2CGC uses essential technical cookies and, with your consent, anonymized audience analytics (PostHog, Google Analytics).'}
              {' '}
              <Link
                href={`/${lang}/politique-confidentialite`}
                className="text-[#FFD700] underline hover:text-yellow-300 font-semibold"
              >
                {isFr ? 'En savoir plus' : 'Learn more'}
              </Link>
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleChoice('rejected')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              {isFr ? 'Refuser' : 'Decline'}
            </button>
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className="px-4 py-2 rounded-xl text-xs font-black bg-[#FFD700] hover:bg-yellow-400 text-[#002B5B] transition-colors"
            >
              {isFr ? 'Accepter' : 'Accept'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function ConsentTriggerButton({ lang }: { lang: Locale }) {
  return (
    <button
      type="button"
      onClick={openConsentBanner}
      className="hover:text-[#FFD700] transition-colors cursor-pointer"
    >
      {lang === 'fr' ? 'Gérer mes cookies' : 'Cookie preferences'}
    </button>
  );
}
