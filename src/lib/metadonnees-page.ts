// src/lib/metadonnees-page.ts — Les metadonnees d'une page du site, en une ligne.
//
// Le gabarit du layout ajoute « | 2CGC BTP Daloa » a chaque titre : un titre
// de page ne nomme donc jamais l'entreprise, sinon elle apparait deux fois.
import type { Metadata } from "next";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com";

export interface TextesPage {
  title: string;
  description: string;
}

/**
 * @param locale  fr ou en
 * @param chemin  chemin sans la langue, ex. "/calculateurs/blocs-m2"
 */
export function metadonneesPage(
  locale: "fr" | "en",
  chemin: string,
  textes: { fr: TextesPage; en: TextesPage },
): Metadata {
  const { title, description } = textes[locale];
  const url = `${SITE_URL}/${locale}${chemin}`;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        fr: `${SITE_URL}/fr${chemin}`,
        en: `${SITE_URL}/en${chemin}`,
        "x-default": `${SITE_URL}/fr${chemin}`,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      locale: locale === "fr" ? "fr_CI" : "en_US",
      type: "website",
    },
  };
}
