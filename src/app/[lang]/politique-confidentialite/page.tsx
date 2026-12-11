import type { Metadata } from 'next';
import { type Locale, hasLocale } from '@/lib/dictionaries';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : 'fr') as Locale;
  const isFr = locale === 'fr';

  return {
    title: isFr
      ? 'Politique de Confidentialité & RGPD'
      : 'Privacy Policy & Data Protection',
    description: isFr
      ? 'Engagement de 2CGC SARL relatif à la protection des données personnelles, la conformité RGPD et la législation ivoirienne (Loi n° 2013-450).'
      : '2CGC SARL commitment regarding personal data protection, GDPR compliance and Ivorian Law No. 2013-450.',
    alternates: {
      canonical: `/${locale}/politique-confidentialite`,
      languages: {
        fr: '/fr/politique-confidentialite',
        en: '/en/politique-confidentialite',
        'x-default': '/fr/politique-confidentialite',
      },
    },
  };
}

export { default } from '@/app/politique-confidentialite/page';
