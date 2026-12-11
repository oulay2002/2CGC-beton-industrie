import type { Metadata } from "next";
import PartenairesClient from "./PartenairesClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/entreprise/partenaires", {
    fr: {
      title: "Professionnels : ce que l’usine fournit aux entreprises et aux prescripteurs",
      description:
        "Entreprises de BTP, promoteurs, architectes, maçons : devis hors taxes aux prix du catalogue, factures avec TVA 18 %, camion de 15 t, catalogue PDF avec cotes et poids. Règlement par virement, délai confirmé au devis.",
    },
    en: {
      title: "Professionals: what the plant provides to contractors and specifiers",
      description:
        "Contractors, developers, architects, masons: pre-tax quote at catalogue prices, invoices with 18% VAT, 15 t truck, catalogue PDF with dimensions and weights. Payment by transfer, lead time confirmed with the quote.",
    },
  });
}

export default async function PartenairesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <PartenairesClient lang={locale} />;
}
