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
      description: "Surface, cadence de votre équipe et effectif : une règle de trois donne la durée de pose. La cadence est la vôtre, l’usine n’en fixe aucune.",
    },
    en: {
      title: "Worksite time estimator",
      description: "Surface, your crew’s pace and headcount: a rule of three gives the laying time. The pace is yours, the plant sets none.",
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
