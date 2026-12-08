import type { Metadata } from "next";
import DevisClient from "./DevisClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import JsonLdService from "@/components/JsonLdService";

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
    ? "Demande de devis en ligne | Agglos, hourdis, pavés — 2CGC"
    : "Online quote request | Blocks, floor blocks, pavers — 2CGC";
  const description = isFr
    ? "Choisissez vos agglos, hourdis et pavés, vos quantités et votre lieu de livraison : 2CGC vous répond avec un prix ferme et le transport."
    : "Choose your blocks, floor blocks and pavers, your quantities and delivery place: 2CGC gets back to you with a firm price and transport.";

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/devis`,
      languages: {
        fr: `${siteUrl}/fr/devis`,
        en: `${siteUrl}/en/devis`,
        "x-default": `${siteUrl}/fr/devis`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}/devis`,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      locale: isFr ? "fr_CI" : "en_US",
      type: "website",
    },
  };
}

export default async function DevisPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return (
    <>
      <JsonLdService lang={locale} serviceType="devis" />
      <DevisClient lang={locale} />
    </>
  );
}
