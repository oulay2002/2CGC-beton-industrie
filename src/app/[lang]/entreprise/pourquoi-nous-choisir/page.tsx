import type { Metadata } from "next";
import PourquoiNousChoisirClient from "./PourquoiNousChoisirClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/entreprise/pourquoi-nous-choisir", {
    fr: {
      title: "Pourquoi confier vos chantiers à l’usine de Daloa",
      description: "Six raisons vérifiables : presse vibrante et cotes du catalogue, dosage constant, séchage à l’usine, dix formats d’agglos, camion de 15 t au tarif affiché, société au RCCM avec TVA 18 %.",
    },
    en: {
      title: "Why entrust your sites to the Daloa plant",
      description: "Six verifiable reasons: vibrating press and catalogue dimensions, constant mix, plant curing, ten block formats, 15 t truck at the published rate, registered company with 18% VAT.",
    },
  });
}

export default async function PourquoiNousChoisirPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <PourquoiNousChoisirClient lang={locale} />;
}
