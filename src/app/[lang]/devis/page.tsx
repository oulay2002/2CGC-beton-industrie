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
    ? "Devis en ligne : agglos, hourdis, pavés et transport par camion"
    : "Online quote: blocks, floor blocks, pavers and truck transport";
  const description = isFr
    ? "Choisissez vos agglos, hourdis et pavés, vos quantités et votre zone de livraison : le devis affiche le prix catalogue et le transport par camion de 15 t. L’usine confirme le prix et le délai dans sa réponse."
    : "Choose your blocks, floor blocks and pavers, your quantities and delivery zone: the quote shows the catalogue price and the transport per 15 t truck. The plant confirms the price and lead time in its reply.";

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
