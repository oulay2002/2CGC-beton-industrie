import type { Metadata } from "next";
import QuiSommesNousClient from "./QuiSommesNousClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/entreprise/qui-sommes-nous", {
    fr: {
      title: "Qui sommes-nous : l’usine de préfabriqués béton de Daloa",
      description: `${ENTREPRISE_INFO.raisonSociale}, ${ENTREPRISE_INFO.rccm} : usine d’agglos, hourdis et pavés au Quartier Commerce de Daloa, livraison par camion de 15 t dans le Grand Ouest et jusqu’à Abidjan.`,
    },
    en: {
      title: "About us: the Daloa precast concrete plant",
      description: `${ENTREPRISE_INFO.raisonSociale}, ${ENTREPRISE_INFO.rccm}: block, floor block and paver plant in the Commerce district of Daloa, 15 t truck delivery across the West and as far as Abidjan.`,
    },
  });
}

export default async function QuiSommesNousPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <QuiSommesNousClient lang={locale} />;
}
