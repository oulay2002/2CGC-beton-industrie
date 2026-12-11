// src/app/[lang]/zones/page.tsx — L'index des villes livrees depuis Daloa.
//
// Les 21 villes, groupees par tarif du camion : le visiteur lit le prix de sa
// zone avant d'ouvrir la page de sa ville. Les tarifs viennent de livraisons.ts,
// les villes de zones-data.ts, rien n'est ecrit ici.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Phone, Warehouse } from "lucide-react";
import { type Locale, hasLocale } from "@/lib/dictionaries";
import { ZONES, type ZoneData } from "@/lib/zones-data";
import { LIVRAISONS } from "@/lib/livraisons";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";
import Breadcrumb from "@/components/Breadcrumb";
import CarteLivraisonCI from "@/components/CarteLivraisonCI";
import JsonLdBreadcrumb from "@/components/JsonLdBreadcrumb";

interface ZonesPageProps {
  params: Promise<{ lang: string }>;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com";

export async function generateMetadata({ params }: ZonesPageProps): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  const isFr = locale === "fr";

  // Le gabarit du layout ajoute « | 2CGC BTP Daloa ».
  const title = isFr
    ? `${ZONES.length} villes livrées depuis Daloa, au tarif du camion`
    : `${ZONES.length} towns delivered from Daloa, at the truck rate`;
  const description = isFr
    ? "Agglos, hourdis et pavés 2CGC livrés par camion de 15 t depuis l’usine de Daloa : livraison offerte en ville, 65 000 à 380 000 FCFA par camion selon la zone, déchargement compris."
    : "2CGC blocks, floor blocks and pavers delivered by 15 t truck from the Daloa plant: free delivery in town, 65,000 to 380,000 FCFA per truck depending on the zone, unloading included.";

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/zones`,
      languages: {
        fr: `${SITE_URL}/fr/zones`,
        en: `${SITE_URL}/en/zones`,
        "x-default": `${SITE_URL}/fr/zones`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}/zones`,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      locale: isFr ? "fr_CI" : "en_US",
      type: "website",
    },
  };
}

interface Groupe {
  id: string;
  titre: string;
  detail: string;
  villes: ZoneData[];
}

export default async function ZonesPage({ params }: ZonesPageProps) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  const isFr = locale === "fr";
  const t = (fr: string, en: string) => (isFr ? fr : en);
  const fcfa = (n: number) => n.toLocaleString(isFr ? "fr-FR" : "en-US");

  const retrait = LIVRAISONS.find((l) => l.retrait);

  // Un groupe par tarif, dans l'ordre du module, puis les villes hors grille.
  const groupes: Groupe[] = [
    ...LIVRAISONS.filter((l) => !l.retrait).map((l) => ({
      id: l.id,
      titre:
        l.tarifParCamion === 0
          ? t("Livraison offerte", "Free delivery")
          : t(`${fcfa(l.tarifParCamion)} FCFA par camion de 15 t`, `${fcfa(l.tarifParCamion)} FCFA per 15 t truck`),
      // Pour la livraison offerte, le detail du module repete le titre : on nomme la zone.
      detail: l.tarifParCamion === 0 ? (isFr ? l.fr : l.en) : isFr ? l.detailFr : l.detailEn,
      villes: ZONES.filter((z) => z.livraisonId === l.id),
    })),
    {
      id: "sur_devis",
      titre: t("Transport chiffré sur devis", "Transport priced on quote"),
      detail: t("Hors de la grille affichée : l’usine chiffre le camion.", "Outside the published grid: the plant prices the truck."),
      villes: ZONES.filter((z) => z.livraisonId === null),
    },
  ].filter((g) => g.villes.length > 0);

  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: t("Accueil", "Home"), url: `${SITE_URL}/${locale}` },
          { name: t("Zones de livraison", "Delivery zones"), url: `${SITE_URL}/${locale}/zones` },
        ]}
      />

      <main className="min-h-screen bg-[#F5F5F0]">
        <Breadcrumb lang={locale} items={[{ label: t("Zones de livraison", "Delivery zones") }]} />

        {/* Hero : d'ou part le camion, comment se compte le transport */}
        <section className="bg-brand-gradient text-white pt-10 sm:pt-14 pb-16 px-4 relative overflow-hidden">
          <div className="absolute inset-0 grid-pattern opacity-10" />
          <div className="absolute top-10 right-10 w-96 h-96 bg-[#FFD700]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-5xl mx-auto relative z-10">
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black mb-5 tracking-tight leading-tight text-balance">
              {t(
                `${ZONES.length} villes livrées depuis l’usine de Daloa`,
                `${ZONES.length} towns delivered from the Daloa plant`,
              )}
            </h1>
            <p className="text-white/85 text-base sm:text-xl max-w-2xl leading-relaxed mb-8 text-pretty">
              {t(
                "Le camion de 15 t part du Quartier Commerce. Le transport se compte par camion, au tarif de la zone, déchargement sur chantier compris. L’usine confirme le délai avec le devis.",
                "The 15 t truck leaves from the Commerce district. Transport is counted per truck, at the zone rate, unloading on site included. The plant confirms the lead time with the quote.",
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href={`/${locale}/devis`}
                className="inline-flex min-h-[48px] items-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-6 py-3 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none shadow-lg"
              >
                <span>{t("Composer un devis livré", "Build a delivered quote")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href={`tel:${ENTREPRISE_INFO.telephone1.replace(/\s/g, "")}`}
                className="inline-flex min-h-[48px] items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white px-4 py-3 rounded-xl font-semibold text-sm transition-colors motion-reduce:transition-none"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span className="chiffre">{ENTREPRISE_INFO.telephone1}</span>
              </a>
            </div>
          </div>
        </section>

        {/* La carte : la meme que sur l'accueil */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 pt-10" aria-label={t("Carte des villes livrées", "Map of delivered towns")}>
          <CarteLivraisonCI lang={locale} siegeLabel={t("Usine", "Plant")} />
        </section>

        {/* Les villes, par tarif de camion */}
        <section className="max-w-7xl mx-auto px-4 md:px-6 py-12 sm:py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-[#002B5B] text-balance">
              {t("Le tarif du camion, ville par ville", "The truck rate, town by town")}
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] mt-2 text-pretty">
              {t(
                "Le même tarif qu’au devis : il s’ajoute au prix catalogue des produits, hors taxes.",
                "The same rate as in the quote: it is added to the catalogue price of the products, before tax.",
              )}
            </p>
          </div>

          <div className="space-y-12">
            {groupes.map((g) => (
              <section key={g.id} aria-labelledby={`groupe-${g.id}`}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-4 border-b border-[#E2E8F0] pb-3">
                  <h3 id={`groupe-${g.id}`} className={`text-lg sm:text-xl font-black text-[#002B5B] ${/\d/.test(g.titre) ? "chiffre" : ""}`}>
                    {g.titre}
                  </h3>
                  <p className="text-sm text-[#4B5563]">{g.detail}</p>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.villes.map((z) => (
                    <li key={z.slug}>
                      <Link
                        href={`/${locale}/zones/${z.slug}`}
                        className="group flex min-h-[64px] items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[#002B5B]/10 motion-reduce:transition-none"
                      >
                        <span className="min-w-0">
                          <span className="block text-lg font-black text-[#002B5B] leading-tight">{z.name}</span>
                          <span className="block text-xs text-[#4B5563] truncate">{z.region}</span>
                        </span>
                        <span className="chiffre shrink-0 text-sm font-bold text-[#002B5B]">
                          {z.distanceFromDaloa === 0 ? t("usine", "plant") : `${z.distanceFromDaloa} km`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {retrait && (
            <div className="mt-12 flex items-start gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <div className="hidden sm:flex w-10 h-10 shrink-0 rounded-xl bg-[#002B5B]/10 text-[#002B5B] items-center justify-center">
                <Warehouse className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-black text-[#002B5B]">{isFr ? retrait.fr : retrait.en}</h3>
                <p className="text-sm text-[#4B5563] mt-1 text-pretty">
                  {isFr ? retrait.detailFr : retrait.detailEn}{" "}
                  {t(
                    `${ENTREPRISE_INFO.adresseLigne}, Daloa. ${ENTREPRISE_INFO.horaires}.`,
                    `${ENTREPRISE_INFO.adresseLigne}, Daloa. ${ENTREPRISE_INFO.horaires}.`,
                  )}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Appel final */}
        <section className="max-w-5xl mx-auto px-4 pb-16">
          <div className="bg-[#002B5B] rounded-2xl p-8 sm:p-12 text-white shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <h2 className="text-2xl sm:text-4xl font-black text-balance">
                {t("Votre ville n’est pas dans la liste ?", "Your town is not listed?")}
              </h2>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed text-pretty">
                {t(
                  "Décrivez votre chantier dans le formulaire ou appelez l’usine : elle chiffre le camion et confirme le délai.",
                  "Describe your site in the form or call the plant: it prices the truck and confirms the lead time.",
                )}
              </p>
            </div>
            <div className="flex flex-col gap-3 shrink-0 w-full sm:w-auto">
              <Link
                href={`/${locale}/devis`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-8 py-3 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none shadow-lg"
              >
                <span>{t("Composer le devis", "Build the quote")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href={`/${locale}/contact`}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors motion-reduce:transition-none"
              >
                {t("Écrire à l’usine", "Write to the plant")}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
