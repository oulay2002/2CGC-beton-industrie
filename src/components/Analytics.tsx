"use client";

import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { trackPageView } from '@/lib/analytics';
import { CONSENT_EVENT, hasAnalyticsConsent } from '@/lib/consent';

function AnalyticsTracker({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!enabled) return;
    const query = searchParams?.toString();
    const url = pathname + (query ? `?${query}` : '');
    trackPageView(url);
  }, [enabled, pathname, searchParams]);

  return null;
}

export default function AnalyticsScripts() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    const sync = () => setConsented(hasAnalyticsConsent());
    const id = window.setTimeout(sync, 0);
    window.addEventListener(CONSENT_EVENT, sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener(CONSENT_EVENT, sync);
    };
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <AnalyticsTracker enabled={consented} />
      </Suspense>

      {/* Script officiel Google Analytics 4 : chargé uniquement après consentement explicite */}
      {gaId && consented && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}', {
                  page_path: window.location.pathname,
                  anonymize_ip: true,
                });
              `,
            }}
          />
        </>
      )}
    </>
  );
}
