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
      description: "Deux outils gratuits : le nombre d’agglos ou de pavés pour une surface, et une estimation du temps de pose. Les résultats sont indicatifs ; le devis fait foi.",
    },
    en: {
      title: "Calculators: blocks and pavers per m², worksite time",
      description: "Two free tools: the number of blocks or pavers for a surface, and an estimate of laying time. Results are indicative; the quote prevails.",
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
