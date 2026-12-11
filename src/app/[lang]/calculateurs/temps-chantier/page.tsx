import type { Metadata } from "next";
import TempsChantierClient from "./TempsChantierClient";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { metadonneesPage } from "@/lib/metadonnees-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return metadonneesPage(locale, "/calculateurs/temps-chantier", {
    fr: {
      title: "Estimateur de temps de chantier",
      description: "Estimation indicative du temps de pose à partir de la surface et de l’équipe, sur une base de 8 h par jour. Le planning réel dépend du chantier.",
    },
    en: {
      title: "Worksite time estimator",
      description: "Indicative estimate of laying time from the surface and the crew, on an 8-hour day basis. The actual schedule depends on the site.",
    },
  });
}

export default async function TempsChantierPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  return <TempsChantierClient lang={locale} />;
}
