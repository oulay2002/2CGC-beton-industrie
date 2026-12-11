import type { Metadata } from "next";
import FaqClient from "./FaqClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import JsonLdFaq from "@/components/JsonLdFaq";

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
    ? "Questions fréquentes : livraison, paiement, devis et TVA"
    : "Frequently asked questions: delivery, payment, quotes and VAT";
  const description = isFr
    ? "Les réponses de l’usine de Daloa : zones et tarif du camion de 15 t, délai confirmé avec le devis, paiement, TVA 18 %, retrait à l’usine."
    : "Answers from the Daloa plant: zones and 15 t truck rate, lead time confirmed with the quote, payment, 18% VAT, pickup at the plant.";

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/entreprise/faq`,
      languages: {
        fr: `${siteUrl}/fr/entreprise/faq`,
        en: `${siteUrl}/en/entreprise/faq`,
        "x-default": `${siteUrl}/fr/entreprise/faq`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}/entreprise/faq`,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      locale: isFr ? "fr_CI" : "en_US",
      type: "website",
    },
  };
}

export default async function FAQPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return (
    <>
      <JsonLdFaq lang={locale} />
      <FaqClient lang={locale} />
    </>
  );
}
