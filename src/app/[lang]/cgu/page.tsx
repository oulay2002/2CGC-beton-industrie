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
      ? "Conditions Générales d'Utilisation & de Vente (CGU/CGV)"
      : 'Terms of Use & Sale (Terms & Conditions)',
    description: isFr
      ? "Conditions générales d'utilisation de la plateforme 2CGC et conditions générales de vente de préfabriqués béton à Daloa et en Côte d'Ivoire."
      : 'General terms of use for the 2CGC platform and terms of sale for precast concrete products in Daloa and Côte d’Ivoire.',
    alternates: {
      canonical: `/${locale}/cgu`,
      languages: {
        fr: '/fr/cgu',
        en: '/en/cgu',
        'x-default': '/fr/cgu',
      },
    },
  };
}

export { default } from '@/app/cgu/page';
