import type { Metadata } from "next";
import CatalogueClient from "./CatalogueClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import JsonLdService from "@/components/JsonLdService";
import { AGGLOS_CATALOGUE } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  const isFr = locale === "fr";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com";

  const title = isFr
    ? "Catalogue : agglos, hourdis et pavés, prix de l’usine de Daloa"
    : "Catalogue: blocks, floor blocks and pavers, Daloa plant prices";
  const description = isFr
    ? `${AGGLOS_CATALOGUE.length} formats d’agglos pleins et creux, ${HOURDIS_CATALOGUE.length} hourdis français et américains, ${PAVES_CATALOGUE.length} formes de pavés autobloquants : cotes, poids et prix hors taxes de l’usine de Daloa, catalogue PDF à télécharger.`
    : `${AGGLOS_CATALOGUE.length} solid and hollow block formats, ${HOURDIS_CATALOGUE.length} French and American floor blocks, ${PAVES_CATALOGUE.length} interlocking paver shapes: dimensions, weights and pre-tax prices from the Daloa plant, catalogue PDF to download.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/catalogue`,
      languages: {
        fr: `${siteUrl}/fr/catalogue`,
        en: `${siteUrl}/en/catalogue`,
        "x-default": `${siteUrl}/fr/catalogue`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}/catalogue`,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      locale: isFr ? "fr_CI" : "en_US",
      type: "website",
    },
  };
}

export default async function CataloguePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return (
    <>
      <JsonLdService lang={locale} serviceType="catalogue" />
      <CatalogueClient lang={locale} />
    </>
  );
}
