"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/dictionaries";
import posthog from "posthog-js";
import { AGGLOS_3D, agglosParM2 } from "@/lib/catalogue-agglos";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";
import ApercuMurChantier from "@/components/ApercuMurChantier";

interface BlocsM2ClientProps {
  lang: Locale;
}

/**
 * Combien d'unites couvrent un metre carre.
 *
 * Les agglos ne portent plus de chiffre ecrit a la main. Il valait 12,5 pour
 * tous les formats, soit 1 / (0,40 x 0,20) : le compte d'un bloc de 40 cm,
 * quand le catalogue en vend de 45. Un client qui suivait ce calculateur
 * commandait un quart d'agglos de trop. Le ratio se deduit maintenant des
 * cotes du catalogue et du joint de 15 mm, et suit donc le catalogue.
 *
 * Les paves se vendent au metre carre (prix du catalogue au m2) : le
 * calculateur rend donc des m2, pas un nombre de paves. L'ancien « 50 par
 * m2 » n'avait pas de source et ne servait a rien au devis.
 */
const PRODUITS_CONFIG = [
  ...AGGLOS_3D.filter((a) => ['1', '2', '3', '4', '6'].includes(a.id)).map((a) => ({
    id: a.id,
    nomFr: `${a.nom} (${a.usage})`,
    nomEn: `${a.nomEn} (${a.usageEn})`,
    ratio: Math.round(agglosParM2(a) * 10) / 10,
    mode: "mur" as const,
    teinteBloc: a.teinte.avant,
    teinteOmbre: a.teinte.cote,
    poidsKg: a.poidsKg,
  })),
  // Une entree par forme de pave ; le devis recoit la variante non coloree,
  // le visiteur y choisit le coloris.
  ...PAVES_CATALOGUE.map((f) => {
    const variante = f.variantes.find((v) => v.coloris === "Non coloré") ?? f.variantes[0];
    return {
      id: variante.id,
      nomFr: `${f.nom} (${f.dimensions.replace(/mm$/, " mm").replace(/x/g, " × ")})`,
      nomEn: `${f.nomEn} (${f.dimensions.replace(/mm$/, " mm").replace(/x/g, " × ")})`,
      ratio: 1,
      mode: "paves" as const,
      teinteBloc: "#b8bdc2",
      teinteOmbre: "#8c939a",
      poidsKg: null as number | null,
    };
  }),
];

export default function BlocsM2Client({ lang }: BlocsM2ClientProps) {
  const isEn = lang === "en";

  const [longueur, setLongueur] = useState("10");
  const [hauteur, setHauteur] = useState("2.5");
  const [produitId, setProduitId] = useState(PRODUITS_CONFIG[0].id);
  const [margeCasse, setMargeCasse] = useState(5); // 5% par défaut

  const produitActif = useMemo(
    () => PRODUITS_CONFIG.find((p) => p.id === produitId) ?? PRODUITS_CONFIG[0],
    [produitId],
  );

  const estPavage = produitActif.mode === "paves";
  const unite = estPavage ? "m²" : isEn ? "units" : "unités";

  const resultat = useMemo(() => {
    const L = parseFloat(longueur) || 0;
    const H = parseFloat(hauteur) || 0;
    const surface = L * H;

    const ratio = produitActif.ratio;

    const blocsNets = surface * ratio;
    const marge = blocsNets * (margeCasse / 100);
    const blocsTotaux = Math.ceil(blocsNets + marge);
    const poidsTotalKg = produitActif.poidsKg ? blocsTotaux * produitActif.poidsKg : null;
    const camions15t = poidsTotalKg !== null && poidsTotalKg > 0 ? Math.max(1, Math.ceil(poidsTotalKg / 15000)) : null;

    return {
      L,
      H,
      surface: surface.toLocaleString(isEn ? "en-US" : "fr-FR", { maximumFractionDigits: 2 }),
      blocsNets: Math.ceil(blocsNets),
      marge: Math.ceil(marge),
      blocsTotaux,
      poidsTotalKg,
      camions15t,
    };
  }, [longueur, hauteur, produitActif, margeCasse, isEn]);

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      {/* Header Premium */}
      <section className="relative bg-brand-gradient text-white pt-10 sm:pt-14 pb-16 px-4 overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none" />
        <div className="max-w-4xl mx-auto relative z-10">
          <Link
            href={`/${lang}/calculateurs`}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#FFD700] hover:text-amber-300 transition-colors mb-2 group"
          >
            <span className="group-hover:-translate-x-1 transition-transform">←</span>
            {isEn ? "Back to calculators hub" : "Retour au pôle calculateurs"}
          </Link>

          <div className="flex items-center gap-3.5 mb-4">
            <div className="h-12 w-auto flex items-center justify-center flex-shrink-0 opacity-90 hover:opacity-100 transition-opacity">
              <Image
                src="/logo-2cgc.png"
                alt="Logo 2CGC"
                width={140}
                height={94}
                unoptimized
                className="h-12 w-auto object-contain filter drop-shadow-[0_2px_8px_rgba(255,215,0,0.25)]"
              />
            </div>
            <div className="text-sm text-white/80">{isEn ? "2CGC calculator" : "Calculateur 2CGC"}</div>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4">
            {isEn ? "Blocks and pavers per m²" : "Agglos et pavés au m²"}
          </h1>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl font-light leading-relaxed">
            {isEn
              ? "The number of blocks for a wall, from the catalogue dimensions and a 15 mm joint, or the surface to pave in m², the unit the catalogue sells pavers in. Add a margin for cuts and breakage, then carry the figure into the quote."
              : "Le nombre d’agglos pour un mur, d’après les cotes du catalogue et un joint de 15 mm, ou la surface à paver en m², l’unité à laquelle le catalogue vend les pavés. Ajoutez une marge pour les découpes et la casse, puis reportez le chiffre dans le devis."}
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Visualiseur temps réel du mur / dallage */}
        <ApercuMurChantier
          lang={lang}
          longueurM={resultat.L}
          hauteurM={resultat.H}
          mode={produitActif.mode}
          teinteBloc={produitActif.teinteBloc}
          teinteOmbre={produitActif.teinteOmbre}
          margePct={margeCasse}
          blocsNets={resultat.blocsNets}
          blocsMarge={resultat.marge}
          poidsTotalKg={resultat.poidsTotalKg}
          camions15t={resultat.camions15t}
        />

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Formulaire */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
              <span className="w-8 h-8 rounded-full bg-brand-navy/10 text-brand-navy font-bold flex items-center justify-center text-sm">
                1
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                {isEn ? "Surface Parameters" : "Paramètres de la surface"}
              </h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {isEn ? "Length (in meters)" : "Longueur (en mètres)"}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={longueur}
                  onChange={(e) => setLongueur(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-800 focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10 focus:outline-none min-h-[44px]"
                  placeholder={isEn ? "E.g. 10" : "Ex: 10"}
                />
                <input
                  type="range"
                  min="1"
                  max="50"
                  step="0.5"
                  aria-label={isEn ? "Adjust length" : "Ajuster la longueur"}
                  value={Math.min(50, Math.max(1, resultat.L))}
                  onChange={(e) => setLongueur(e.target.value)}
                  className="mt-1 w-full min-h-[44px] accent-[#002B5B] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {estPavage ? (isEn ? "Width (in meters)" : "Largeur (en mètres)") : isEn ? "Height (in meters)" : "Hauteur (en mètres)"}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={hauteur}
                  onChange={(e) => setHauteur(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-800 focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10 focus:outline-none min-h-[44px]"
                  placeholder={isEn ? "E.g. 2.5" : "Ex: 2.5"}
                />
                <input
                  type="range"
                  min="0.5"
                  max="12"
                  step="0.1"
                  aria-label={isEn ? "Adjust height" : "Ajuster la hauteur"}
                  value={Math.min(12, Math.max(0.5, resultat.H))}
                  onChange={(e) => setHauteur(e.target.value)}
                  className="mt-1 w-full min-h-[44px] accent-[#002B5B] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {isEn ? "Product type" : "Type de produit"}
                </label>
                <select
                  value={produitId}
                  onChange={(e) => setProduitId(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-800 focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10 focus:outline-none bg-white min-h-[44px]"
                >
                  {PRODUITS_CONFIG.map((p) => (
                    <option key={p.id} value={p.id}>
                      {isEn ? p.nomEn : p.nomFr}
                      {p.mode === "mur" ? ` (${p.ratio} ${isEn ? "per m²" : "par m²"})` : isEn ? " (sold per m²)" : " (vendu au m²)"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  {isEn ? "Breakage margin (%)" : "Marge de casse (%)"}
                </label>
                <select
                  value={margeCasse}
                  onChange={(e) => setMargeCasse(parseInt(e.target.value))}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-800 focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10 focus:outline-none bg-white min-h-[44px]"
                >
                  <option value={0}>{isEn ? "0% (exact quantity)" : "0 % (quantité exacte)"}</option>
                  <option value={5}>
                    {isEn ? "5% (cuts and usual breakage)" : "5 % (découpes et casse courantes)"}
                  </option>
                  <option value={10}>
                    {isEn ? "10% (many cuts)" : "10 % (découpes nombreuses)"}
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Résultat - Haute Visibilité & Contraste Parfait */}
          <div className="lg:col-span-5 bg-[#002B5B] text-white rounded-2xl p-6 md:p-8 shadow-2xl border-2 border-[#002B5B] flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/20">
                <span className="w-8 h-8 rounded-full bg-[#FFD700] text-[#002B5B] font-bold flex items-center justify-center text-sm shadow">
                  2
                </span>
                <h2 className="text-xl font-bold text-white tracking-wide">
                  {isEn ? "Estimate" : "Estimation"}
                </h2>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center py-2.5 border-b border-white/15 text-sm">
                  <span className="text-gray-200">
                    {isEn ? "Calculated surface:" : "Surface calculée :"}
                  </span>
                  <span className="font-bold text-white text-base">{resultat.surface} m²</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-white/15 text-sm">
                  <span className="text-gray-200">
                    {estPavage ? (isEn ? "Surface to pave:" : "Surface à paver :") : isEn ? "Blocks, no margin:" : "Agglos, sans marge :"}
                  </span>
                  <span className="chiffre font-bold text-white text-base">
                    {resultat.blocsNets} {unite}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-white/15 text-sm">
                  <span className="text-gray-200">
                    {isEn ? `Margin (${margeCasse}%):` : `Marge (${margeCasse} %) :`}
                  </span>
                  <span className="chiffre font-bold text-[#FFD700] text-base">
                    +{resultat.marge} {unite}
                  </span>
                </div>

                {/* Encart Total Mis en Valeur */}
                <div className="pt-6 pb-5 px-4 text-center bg-[#001D3D] rounded-2xl border border-white/20 my-5 shadow-inner">
                  <div className="text-xs font-bold text-[#FFD700] uppercase tracking-widest mb-1">
                    {isEn ? "To order" : "À commander"}
                  </div>
                  <div className="chiffre text-5xl md:text-6xl font-black text-[#FFD700] tracking-tight my-1">
                    {resultat.blocsTotaux}
                  </div>
                  <div className="text-xs text-gray-300 font-medium">
                    {estPavage ? (isEn ? "m² of pavers, colour chosen in the quote" : "m² de pavés, coloris au choix dans le devis") : isEn ? "blocks" : "agglos"}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {resultat.blocsTotaux > 0 ? (
                <Link
                  href={`/${lang}/devis?produit=${produitId}&quantite=${resultat.blocsTotaux}`}
                  onClick={() => {
                    if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
                      posthog.capture("calculator_quote_started", {
                        calculator: "blocks_m2",
                        product_id: produitId,
                        recommended_quantity: resultat.blocsTotaux,
                        breakage_margin_percent: margeCasse,
                      });
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-3 bg-[#FFD700] hover:bg-yellow-400 text-[#002B5B] text-center py-4 px-6 rounded-xl font-extrabold text-base shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[50px] cursor-pointer"
                >
                  <span>{isEn ? "Carry into the quote" : "Reporter dans le devis"}</span>
                  <span className="text-lg">→</span>
                </Link>
              ) : (
                <div className="w-full py-4 px-6 rounded-xl bg-white/10 text-gray-300 text-center font-semibold text-sm border border-white/20">
                  {isEn ? "Enter a length and height on the left" : "Saisissez une longueur et une hauteur ci-contre"}
                </div>
              )}
              <p className="text-center text-xs text-gray-300 font-normal text-pretty">
                {isEn
                  ? "The quote shows the catalogue price and the transport per 15 t truck; the plant confirms it."
                  : "Le devis affiche le prix catalogue et le transport par camion de 15 t ; l’usine le confirme."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
