import type { Metadata } from "next";
import CalculateursClient from "./CalculateursClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/calculateurs", {
    fr: {
      title: "Calculateurs : agglos et pavés au m², temps de chantier",
      description: "Deux outils gratuits : le nombre d’agglos pour un mur ou la surface à paver en m², et la durée de pose d’après la cadence de votre équipe. Les résultats sont indicatifs ; le devis fait foi.",
    },
    en: {
      title: "Calculators: blocks and pavers per m², worksite time",
      description: "Two free tools: the number of blocks for a wall or the surface to pave in m², and the laying time from your crew’s pace. Results are indicative; the quote prevails.",
    },
  });
}

export default async function CalculateursPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <CalculateursClient lang={locale} />;
}
