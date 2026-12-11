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
      title: "Partenaires : entreprises du BTP, prescripteurs et fournisseurs",
      description:
        "Les professionnels avec qui l’usine de Daloa travaille : entreprises de construction et promoteurs, architectes et bureaux d’études, fournisseurs de ciment et d’agrégats. Catalogue PDF et devis en ligne.",
    },
    en: {
      title: "Partners: contractors, specifiers and suppliers",
      description:
        "The professionals the Daloa plant works with: construction companies and developers, architects and engineering offices, cement and aggregate suppliers. Catalogue PDF and online quote.",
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
