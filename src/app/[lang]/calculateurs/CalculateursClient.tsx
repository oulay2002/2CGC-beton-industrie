"use client";

// Le hub des calculateurs : deux outils, decrits pour ce qu'ils font.
// Le tableau de ratios se calcule depuis le catalogue (cotes + joint de
// 15 mm) ; les « cadences constatees » et les ratios de paves ecrits a la
// main ont disparu, faute de source.

import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/dictionaries";
import { ArrowRight, Blocks, Timer } from "lucide-react";
import { AGGLOS_3D, agglosParM2, JOINT_MM } from "@/lib/catalogue-agglos";
import { PAVES_CATALOGUE, PRIX_PAVES } from "@/lib/catalogue-paves";

interface CalculateursClientProps {
  lang: Locale;
}

export default function CalculateursClient({ lang }: CalculateursClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);
  const fcfa = (n: number) => n.toLocaleString(isEn ? "en-US" : "fr-FR");

  const calculateurs = [
    {
      id: "blocs-m2",
      titre: t("Agglos et pavés au m²", "Blocks and pavers per m²"),
      description: t(
        "Longueur et hauteur du mur : le nombre d’agglos d’après les cotes du catalogue et un joint de 15 mm. Longueur et largeur à paver : la surface en m², l’unité de vente des pavés.",
        "Wall length and height: the number of blocks from the catalogue dimensions and a 15 mm joint. Length and width to pave: the surface in m², the unit pavers are sold in.",
      ),
      Icone: Blocks,
      points: [
        t("Cinq formats d’agglos et quatre formes de pavés du catalogue", "Five block formats and four paver shapes from the catalogue"),
        t("Marge pour découpes et casse : 0, 5 ou 10 %", "Margin for cuts and breakage: 0, 5 or 10%"),
        t("Poids et nombre de camions de 15 t pour les agglos", "Weight and number of 15 t trucks for blocks"),
        t("Le résultat se reporte dans le devis en un clic", "The result carries into the quote in one click"),
      ],
      lien: `/${lang}/calculateurs/blocs-m2`,
    },
    {
      id: "temps-chantier",
      titre: t("Temps de chantier", "Worksite time"),
      description: t(
        "Surface, cadence de votre équipe et effectif : une règle de trois donne la durée de pose en jours et en heures de main-d’œuvre.",
        "Surface, your crew’s pace and headcount: a rule of three gives the laying time in days and labour hours.",
      ),
      Icone: Timer,
      points: [
        t("La cadence est la vôtre, l’usine n’en fixe aucune", "The pace is yours, the plant sets none"),
        t("Effectif et heures par jour réglables", "Adjustable headcount and hours per day"),
        t("Hors séchage, intempéries et approvisionnement", "Excluding curing, weather and supply"),
        t("Renvoie vers le compte d’agglos et le devis", "Links to the block count and the quote"),
      ],
      lien: `/${lang}/calculateurs/temps-chantier`,
    },
  ];

  // Toutes les faces d'agglo du catalogue font 450 x 200 mm : un seul
  // ratio, calcule, vaut pour tous les formats.
  const ratioAgglos = Math.round(agglosParM2(AGGLOS_3D[0]) * 10) / 10;
  const epaisseurs = Array.from(new Set(AGGLOS_3D.map((a) => a.epaisseurCm))).sort((x, y) => y - x);
  const surfaces = [10, 25, 50, 100];

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      <section className="bg-brand-gradient text-white pt-10 sm:pt-14 pb-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-[#FFD700]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex items-center gap-3.5 mb-6">
            <Image
              src="/logo-2cgc.png"
              alt="Logo 2CGC"
              width={140}
              height={94}
              unoptimized
              className="h-12 w-auto object-contain filter drop-shadow-[0_2px_8px_rgba(255,215,0,0.25)]"
            />
            <div className="text-sm text-white/80">{t("Outils gratuits, sans compte", "Free tools, no account")}</div>
          </div>

          <h1 className="text-balance text-3xl sm:text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
            {t("Compter avant de commander", "Count before you order")}
          </h1>

          <p className="text-white/80 text-base sm:text-xl max-w-3xl leading-relaxed text-pretty">
            {t(
              "Deux calculateurs qui font l’arithmétique à partir des cotes du catalogue et de vos propres chiffres. Les résultats sont indicatifs ; le devis, confirmé par l’usine, fait foi.",
              "Two calculators that do the arithmetic from the catalogue dimensions and your own figures. Results are indicative; the quote, confirmed by the plant, prevails.",
            )}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-16 space-y-16">
        <section className="grid md:grid-cols-2 gap-8" aria-label={t("Les deux calculateurs", "The two calculators")}>
          {calculateurs.map((calc) => (
            <article
              key={calc.id}
              className="bg-white rounded-2xl p-8 sm:p-10 border border-gray-100 shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="w-16 h-16 rounded-2xl bg-[#002B5B]/10 border border-[#002B5B]/15 flex items-center justify-center mb-6">
                  <calc.Icone className="w-8 h-8 text-[#002B5B]" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-black text-[#002B5B] mb-3 text-balance">{calc.titre}</h2>
                <p className="text-[#374151] text-sm leading-relaxed mb-6 text-pretty">{calc.description}</p>
                <ul className="space-y-2.5 mb-8">
                  {calc.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-[#374151]">
                      <span className="text-emerald-700 font-bold" aria-hidden="true">✓</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={calc.lien}
                className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#002B5B] hover:bg-[#FFD700] text-white hover:text-[#002B5B] py-4 rounded-2xl font-black text-sm transition-colors motion-reduce:transition-none shadow-md"
              >
                <span>{t("Ouvrir le calculateur", "Open the calculator")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </section>

        {/* Le ratio, calcule depuis le catalogue */}
        <section className="bg-white rounded-2xl p-6 sm:p-10 border border-gray-100 shadow-xl space-y-6">
          <div className="border-b border-gray-100 pb-5">
            <h2 className="text-2xl font-black text-[#002B5B] text-balance">{t("Combien d’agglos dans un m² de mur ?", "How many blocks in a m² of wall?")}</h2>
            <p className="text-[#4B5563] text-sm mt-1 text-pretty">
              {t(
                `Tous les agglos du catalogue ont une face de ${AGGLOS_3D[0].longueurMm} × ${AGGLOS_3D[0].hauteurMm} mm, en ${epaisseurs.join(", ")} cm d’épaisseur. Avec un joint de ${JOINT_MM} mm, le compte est le même pour tous les formats.`,
                `Every block in the catalogue has a ${AGGLOS_3D[0].longueurMm} × ${AGGLOS_3D[0].hauteurMm} mm face, in ${epaisseurs.join(", ")} cm thicknesses. With a ${JOINT_MM} mm joint, the count is the same for every format.`,
              )}
            </p>
          </div>

          <div className="grid lg:grid-cols-[auto_1fr] gap-6 items-start">
            <div className="p-6 bg-[#F5F5F0] rounded-2xl border border-[#002B5B]/15 lg:min-w-[240px]">
              <div className="chiffre text-5xl font-black text-[#002B5B]">{ratioAgglos.toLocaleString(isEn ? "en-US" : "fr-FR")}</div>
              <div className="text-sm font-bold text-[#002B5B] mt-1">{t("agglos par m², sans marge", "blocks per m², no margin")}</div>
              <div className="chiffre text-xs text-[#4B5563] mt-3">
                1 / (({AGGLOS_3D[0].longueurMm} + {JOINT_MM}) × ({AGGLOS_3D[0].hauteurMm} + {JOINT_MM}) mm)
              </div>
            </div>

            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3" aria-label={t("Repères par surface", "Quick figures by surface")}>
              {surfaces.map((m2) => (
                <li key={m2} className="p-4 bg-white rounded-2xl border border-[#002B5B]/15">
                  <div className="chiffre text-sm font-bold text-[#4B5563]">{m2} m²</div>
                  <div className="chiffre text-2xl font-black text-[#002B5B] my-1">{Math.ceil(m2 * ratioAgglos).toLocaleString(isEn ? "en-US" : "fr-FR")}</div>
                  <div className="text-xs text-[#4B5563]">{t("agglos", "blocks")}</div>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-sm text-[#374151] text-pretty border-t border-gray-100 pt-5">
            {t(
              `Les pavés se vendent au m² (${fcfa(PRIX_PAVES.nonColore)} à ${fcfa(PRIX_PAVES.colore)} FCFA HT selon le coloris), en quatre formes : ${PAVES_CATALOGUE.map((f) => f.nom).join(", ")}. Il n’y a pas de ratio à connaître, la surface suffit.`,
              `Pavers are sold per m² (${fcfa(PRIX_PAVES.nonColore)} to ${fcfa(PRIX_PAVES.colore)} FCFA before tax depending on colour), in four shapes: ${PAVES_CATALOGUE.map((f) => f.nom).join(", ")}. There is no ratio to know, the surface is enough.`,
            )}
          </p>
        </section>

        <section className="bg-[#002B5B] rounded-2xl p-8 sm:p-10 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-black text-white mb-2 text-balance">{t("Vous connaissez déjà vos quantités ?", "Already know your quantities?")}</h2>
            <p className="text-white/75 text-sm max-w-lg text-pretty">
              {t(
                "Le devis en ligne affiche le prix catalogue et le transport par camion de 15 t ; l’usine confirme le prix et le délai.",
                "The online quote shows the catalogue price and the transport per 15 t truck; the plant confirms the price and lead time.",
              )}
            </p>
          </div>
          <Link
            href={`/${lang}/devis`}
            className="flex-shrink-0 inline-flex min-h-[48px] items-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-8 py-4 rounded-2xl font-black text-sm shadow-xl transition-colors motion-reduce:transition-none"
          >
            <span>{t("Composer le devis", "Build the quote")}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
}
