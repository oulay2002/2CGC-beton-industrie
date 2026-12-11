import type { Metadata } from "next";
import BlocsM2Client from "./BlocsM2Client";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/calculateurs/blocs-m2", {
    fr: {
      title: "Calculateur d’agglos et de pavés au m²",
      description: "Entrez la longueur et la hauteur du mur, ou la surface à paver : le calculateur donne le nombre d’agglos ou de pavés à reporter dans le devis.",
    },
    en: {
      title: "Blocks and pavers per m² calculator",
      description: "Enter the wall length and height, or the surface to pave: the calculator gives the number of blocks or pavers to carry into the quote.",
    },
  });
}

export default async function BlocsM2Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <BlocsM2Client lang={locale} />;
}
