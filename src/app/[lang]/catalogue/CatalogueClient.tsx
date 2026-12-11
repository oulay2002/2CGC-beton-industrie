"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { Locale } from "@/lib/dictionaries";
import { AGGLOS_CATALOGUE, AGGLOS_3D, agglosParM2 } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";
import { ArrowRight, Check, Download, Eye, Scale } from "lucide-react";
import {
  BarreComparateur,
  ModalApercuProduit,
  ModalComparateur,
  type FicheProduitCatalogue,
} from "@/components/CatalogueInspecteur";

// ─── Données produits ─────────────────────────────────────────────────────────

type Filtre = "tous" | "agglos" | "hourdis" | "paves";
const FILTRES: Filtre[] = ["tous", "agglos", "hourdis", "paves"];
const TAUX_TVA = 0.18;

// Les dix agglos vivent dans `catalogue-agglos` : le hero les montre en
// volume, le devis les reprend, et deux listes qui doivent concorder
// finissent par diverger.
const AGGLOS = AGGLOS_CATALOGUE;

// Combien d'agglos pour un metre carre de mur, joints compris : la premiere
// question du particulier, deduite des cotes relevees plutot que recopiee.
const PAR_M2 = new Map(AGGLOS_3D.map((f) => [f.id, Math.round(agglosParM2(f))]));

const TELEPHONE = ENTREPRISE_INFO.telephone1;
const TELEPHONE_LIEN = "tel:" + TELEPHONE.replace(/[^0-9+]/g, "");
const WHATSAPP_LIEN = "https://wa.me/" + TELEPHONE.replace(/[^0-9]/g, "");

// Hourdis et paves viennent du meme catalogue PDF que les agglos : quatre
// hourdis chiffres piece par piece, quatre formes de paves avec leurs deux
// prix au m2. Le coloris du pave se choisit dans la demande de devis.
const HOURDIS = HOURDIS_CATALOGUE;
const PAVES = PAVES_CATALOGUE;

// Le nombre de references de chaque onglet, affiche a cote de son nom.
const COMPTES: Record<Filtre, number | null> = {
  tous: null,
  agglos: AGGLOS.length,
  hourdis: HOURDIS.length,
  paves: PAVES.length,
};

const NOMS_EN: Record<string, string> = {
  "Agglo 20 Plein": "Solid block 20",
  "Agglo 20 Creux": "Hollow block 20",
  "Agglo 15 Plein": "Solid block 15",
  "Agglo 15 Creux": "Hollow block 15",
  "Agglo 12 Plein": "Solid block 12",
  "Agglo 12 Creux": "Hollow block 12",
  "Agglo 10 Creux": "Hollow block 10",
  "Agglo 12 Double Alvéoles": "Double-cell block 12",
  "Agglo 15 Double Alvéoles": "Double-cell block 15",
  "Agglo 20 Double Alvéoles": "Double-cell block 20",
};

const DESCRIPTIONS_EN: Record<string, string> = {
  "1": "Solid block for load-bearing walls and foundations.",
  "2": "Hollow block for partitions and elevation walls.",
  "3": "Solid block for reinforced intermediate walls.",
  "4": "Hollow block for partitions and elevations.",
  "5": "Thin solid block for partition walls.",
  "6": "Thin hollow block for partitions.",
  "7": "Very thin hollow block for partition linings.",
  "25": "Double-cell hollow block, thin format for partitions.",
  "26": "Double-cell hollow block for elevation walls.",
  "27": "Double-cell hollow block, load-bearing format.",
};

/** "450x200x200mm" -> "45 × 20 × 20 cm", comme sur la page devis ; « 24,5 » en francais. */
function formaterCotes(dimensions: string, isFr: boolean): string {
  const m = dimensions.match(/([0-9]+)x([0-9]+)x([0-9]+)/);
  if (!m) return dimensions;
  const cm = (v: string) => (Number(v) / 10).toLocaleString(isFr ? "fr-FR" : "en-GB");
  return `${cm(m[1])} × ${cm(m[2])} × ${cm(m[3])} cm`;
}

// Le filtre vit dans l'URL : un retour depuis le devis, un lien du pied de
// page ou un partage WhatsApp retombent sur la bonne famille. Lu ici, dans
// un enfant sous Suspense, pour que le reste de la page se rende cote serveur.
function LecteurFiltre({ onFiltre }: { onFiltre: (f: Filtre) => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const cat = searchParams.get("cat");
    if (cat && cat !== "tous" && FILTRES.includes(cat as Filtre)) onFiltre(cat as Filtre);
  }, [searchParams, onFiltre]);
  return null;
}

// ─── Composant client ─────────────────────────────────────────────────────────

export default function CatalogueClient({ lang }: { lang: Locale }) {
  const isFr = lang === "fr";
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [apercu, setApercu] = useState<FicheProduitCatalogue | null>(null);
  const [comparateur, setComparateur] = useState<FicheProduitCatalogue[]>([]);
  const [comparateurOuvert, setComparateurOuvert] = useState(false);
  const grilleRef = useRef<HTMLDivElement>(null);

  const basculerComparateur = useCallback((fiche: FicheProduitCatalogue) => {
    setComparateur((prev) => {
      if (prev.some((p) => p.id === fiche.id)) {
        return prev.filter((p) => p.id !== fiche.id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, fiche];
    });
  }, []);

  const agglosVisibles = filtre === "tous" || filtre === "agglos" ? AGGLOS : [];
  const hourdisVisibles = filtre === "tous" || filtre === "hourdis" ? HOURDIS : [];
  const pavesVisibles = filtre === "tous" || filtre === "paves" ? PAVES : [];

  const changerFiltre = useCallback((f: Filtre) => {
    setFiltre(f);
    const url = new URL(window.location.href);
    if (f === "tous") url.searchParams.delete("cat");
    else url.searchParams.set("cat", f);
    window.history.replaceState(window.history.state, "", url);
    // Si le haut de la grille est deja passe sous la barre, on y revient :
    // sinon le visiteur reste au milieu d'une liste qui n'existe plus.
    const grille = grilleRef.current;
    if (grille && grille.getBoundingClientRect().top < 0) {
      grille.scrollIntoView({ block: "start" });
    }
  }, []);

  const formaterPrix = (n: number) => n.toLocaleString(isFr ? "fr-FR" : "en-US");

  const t = {
    titre: isFr ? "Catalogue 2CGC" : "2CGC catalogue",
    desc: isFr
      ? `${AGGLOS.length} agglos, ${HOURDIS.length} hourdis et ${PAVES.length} formes de pavés : cotes, poids et prix hors taxes relevés au catalogue de l'usine de Daloa.`
      : `${AGGLOS.length} concrete blocks, ${HOURDIS.length} floor blocks and ${PAVES.length} paver shapes: dimensions, weights and prices before tax, from the Daloa plant catalogue.`,
    categories: isFr ? "Catégorie" : "Category",
    filtres: {
      tous: isFr ? "Tout" : "All",
      agglos: isFr ? "Agglos" : "Blocks",
      hourdis: isFr ? "Hourdis" : "Floor blocks",
      paves: isFr ? "Pavés" : "Pavers",
    } satisfies Record<Filtre, string>,
    etat: {
      tous: isFr
        ? `${AGGLOS.length} agglos · ${HOURDIS.length} hourdis · ${PAVES.length} formes de pavés`
        : `${AGGLOS.length} blocks · ${HOURDIS.length} floor blocks · ${PAVES.length} paver shapes`,
      agglos: isFr ? `${AGGLOS.length} agglos mesurés à l'usine` : `${AGGLOS.length} blocks measured at the plant`,
      hourdis: isFr ? `${HOURDIS.length} hourdis, cotes et prix du catalogue` : `${HOURDIS.length} floor blocks, catalogue dimensions and prices`,
      paves: isFr ? `${PAVES.length} formes de pavés, prix au m² coloré ou non coloré` : `${PAVES.length} paver shapes, price per m² coloured or uncoloured`,
    } satisfies Record<Filtre, string>,
    dims: isFr ? "Cotes" : "Dimensions",
    poids: isFr ? "Poids" : "Weight",
    parM2: isFr ? "Par m² de mur" : "Per m² of wall",
    calculer: isFr ? "Calculer mon mur" : "Size my wall",
    question: isFr ? "Une question sur un format ou une livraison ?" : "A question about a format or a delivery?",
    appeler: isFr ? "Appelez le" : "Call",
    ecrire: isFr ? "écrivez sur WhatsApp" : "write on WhatsApp",
    htUnite: isFr ? "FCFA HT / unité" : "CFA before tax / unit",
    ttc: isFr ? "FCFA TTC (TVA 18 %)" : "CFA incl. 18% VAT",
    htM2: isFr ? "FCFA HT / m²" : "CFA before tax / m²",
    colore: isFr ? "coloré" : "coloured",
    nonColore: isFr ? "non coloré" : "uncoloured",
    ttcPaves: isFr ? "TTC :" : "Incl. VAT:",
    ttcSuffixe: isFr ? "FCFA (TVA 18 %)" : "CFA (18% VAT)",
    cta: isFr ? "Demander un devis" : "Request a quote",
    ctaTitle: isFr ? "Besoin d'un devis ?" : "Need a quote?",
    ctaDesc: isFr
      ? "Demandez un devis en ligne : estimation aux prix catalogue, transport compris selon votre zone, confirmation par 2CGC."
      : "Request a quote online: estimate at catalogue prices, delivery included for your area, confirmed by 2CGC.",
    pdf: isFr ? "Catalogue PDF (2 Mo)" : "PDF catalogue (2 MB)",
  };

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      <Suspense fallback={null}>
        <LecteurFiltre onFiltre={setFiltre} />
      </Suspense>

      {/* Hero : le titre, une phrase vraie, et tout de suite les produits */}
      <section className="bg-brand-gradient text-white pt-24 pb-10 px-4 relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="max-w-6xl mx-auto relative z-10">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight mb-3">{t.titre}</h1>
          <p className="text-white/75 text-sm sm:text-base max-w-xl leading-relaxed [text-wrap:pretty]">{t.desc}</p>
        </div>
      </section>

      {/* Filtres par famille */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-[61px] z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div
            role="group"
            aria-label={t.categories}
            className="flex items-center gap-1.5 py-2 overflow-x-auto scrollbar-none"
          >
            {FILTRES.map((f) => {
              const actif = filtre === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => changerFiltre(f)}
                  className={`flex-shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors duration-200 ${
                    actif
                      ? "bg-[#002B5B] text-white shadow-md"
                      : "text-[#4B5563] hover:text-[#002B5B] hover:bg-gray-100"
                  }`}
                >
                  <span>{t.filtres[f]}</span>
                  {COMPTES[f] !== null && (
                    <span
                      className={`chiffre text-xs px-1.5 py-0.5 rounded-full ${
                        actif ? "bg-[#FFD700] text-[#002B5B]" : "bg-[#002B5B]/10 text-[#002B5B]"
                      }`}
                    >
                      {COMPTES[f]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grille de produits */}
      <section className="py-8 px-4">
        <div ref={grilleRef} id="produits" className="max-w-6xl mx-auto scroll-mt-[124px]">
          <p
            aria-live="polite"
            className="text-xs text-[#4B5563] mb-6 uppercase tracking-wider font-semibold [text-wrap:pretty]"
          >
            {t.etat[filtre]}
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" data-reveal-groupe>
            {agglosVisibles.map((produit) => {
              const nom = isFr ? produit.nom : NOMS_EN[produit.nom] ?? produit.nom;
              const description = isFr ? produit.description : DESCRIPTIONS_EN[produit.id] ?? produit.description;
              const poidsNum = Number.parseFloat(produit.specs.poids.replace(",", "."));
              const fiche: FicheProduitCatalogue = {
                id: produit.id,
                famille: "agglos",
                nom,
                description,
                image: produit.image,
                cotes: formaterCotes(produit.specs.dimensions, isFr),
                poidsKg: Number.isFinite(poidsNum) ? poidsNum : null,
                parM2: PAR_M2.get(produit.id) ?? null,
                prixHT: produit.prix,
                unite: "unité",
                devisHref: `/${lang}/devis?produit=${encodeURIComponent(produit.id)}`,
              };
              const dansComparateur = comparateur.some((p) => p.id === fiche.id);
              return (
                <article
                  key={produit.id}
                  data-reveal
                  className="card-hover bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col group"
                >
                  <div className="relative h-44 bg-slate-50">
                    <Image
                      src={produit.image}
                      alt={nom}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                      onClick={() => setApercu(fiche)}
                    />
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setApercu(fiche)}
                        title={isFr ? "Aperçu & simulateur" : "Quick preview & estimator"}
                        aria-label={`${isFr ? "Aperçu & simulateur" : "Quick preview"} : ${nom}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-[#002B5B] shadow-sm transition-colors hover:border-[#002B5B] hover:bg-[#002B5B] hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => basculerComparateur(fiche)}
                        aria-pressed={dansComparateur}
                        title={isFr ? "Comparer" : "Compare"}
                        aria-label={`${isFr ? "Comparer" : "Compare"} : ${nom}`}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm transition-colors ${
                          dansComparateur
                            ? "border-[#FFD700] bg-[#FFD700] text-[#002B5B]"
                            : "border-slate-200 bg-white/95 text-[#002B5B] hover:border-[#002B5B]"
                        }`}
                      >
                        {dansComparateur ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <h2 className="font-black text-[#002B5B] text-base mb-1">{nom}</h2>
                    <p className="text-[#4B5563] text-sm mb-3 leading-relaxed flex-1 [text-wrap:pretty]">{description}</p>

                    <dl className="bg-[#F5F5F0] rounded-xl p-3 mb-3 text-xs space-y-1 chiffre">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#4B5563]">{t.dims}</dt>
                        <dd className="font-bold text-[#002B5B]">{formaterCotes(produit.specs.dimensions, isFr)}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#4B5563]">{t.poids}</dt>
                        <dd className="font-bold text-[#002B5B]">{produit.specs.poids}</dd>
                      </div>
                      {PAR_M2.has(produit.id) && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#4B5563]">{t.parM2}</dt>
                          <dd className="font-bold text-[#002B5B]">≈ {PAR_M2.get(produit.id)}</dd>
                        </div>
                      )}
                    </dl>
                    <Link
                      href={`/${lang}/calculateurs/blocs-m2`}
                      className="self-start inline-flex items-center min-h-[44px] -mt-2 mb-1 text-xs font-bold text-[#002B5B] underline underline-offset-4 decoration-[#002B5B]/40 hover:decoration-[#002B5B]"
                    >
                      {t.calculer}
                    </Link>

                    <div className="mb-3 pt-2 border-t border-slate-100">
                      <div className="flex items-baseline gap-1.5">
                        <span className="chiffre text-xl font-black text-[#002B5B]">{formaterPrix(produit.prix)}</span>
                        <span className="text-xs text-[#4B5563]">{t.htUnite}</span>
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        <span className="chiffre font-semibold text-[#002B5B]">
                          {formaterPrix(Math.round(produit.prix * (1 + TAUX_TVA)))}
                        </span>{" "}
                        {t.ttc}
                      </div>
                    </div>

                    <Link
                      href={`/${lang}/devis?produit=${encodeURIComponent(produit.id)}`}
                      aria-label={`${t.cta} : ${nom}`}
                      className="w-full min-h-[44px] bg-[#002B5B] hover:bg-[#003D80] text-white rounded-xl font-black text-xs uppercase tracking-wider transition-colors duration-200 inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{t.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}

            {hourdisVisibles.map((h) => {
              const nom = isFr ? h.nom : h.nomEn;
              const fiche: FicheProduitCatalogue = {
                id: h.id,
                famille: "hourdis",
                nom,
                description: isFr ? h.description : h.descriptionEn,
                image: h.image,
                cotes: formaterCotes(h.dimensions, isFr),
                poidsKg: h.poidsKg,
                parM2: null,
                prixHT: h.prix,
                unite: "unité",
                devisHref: `/${lang}/devis?produit=${encodeURIComponent(h.id)}`,
              };
              const dansComparateur = comparateur.some((p) => p.id === fiche.id);
              return (
                <article
                  key={h.id}
                  data-reveal
                  className="card-hover bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col group"
                >
                  <div className="relative h-44 bg-slate-50">
                    <Image
                      src={h.image}
                      alt={nom}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                      onClick={() => setApercu(fiche)}
                    />
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setApercu(fiche)}
                        title={isFr ? "Aperçu & simulateur" : "Quick preview & estimator"}
                        aria-label={`${isFr ? "Aperçu & simulateur" : "Quick preview"} : ${nom}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-[#002B5B] shadow-sm transition-colors hover:border-[#002B5B] hover:bg-[#002B5B] hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => basculerComparateur(fiche)}
                        aria-pressed={dansComparateur}
                        title={isFr ? "Comparer" : "Compare"}
                        aria-label={`${isFr ? "Comparer" : "Compare"} : ${nom}`}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm transition-colors ${
                          dansComparateur
                            ? "border-[#FFD700] bg-[#FFD700] text-[#002B5B]"
                            : "border-slate-200 bg-white/95 text-[#002B5B] hover:border-[#002B5B]"
                        }`}
                      >
                        {dansComparateur ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <h2 className="font-black text-[#002B5B] text-base mb-1">{nom}</h2>
                    <p className="text-[#4B5563] text-sm mb-3 leading-relaxed flex-1 [text-wrap:pretty]">
                      {isFr ? h.description : h.descriptionEn}
                    </p>

                    <dl className="bg-[#F5F5F0] rounded-xl p-3 mb-3 text-xs space-y-1 chiffre">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#4B5563]">{t.dims}</dt>
                        <dd className="font-bold text-[#002B5B]">{formaterCotes(h.dimensions, isFr)}</dd>
                      </div>
                      {h.poidsKg !== null && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#4B5563]">{t.poids}</dt>
                          <dd className="font-bold text-[#002B5B]">{h.poidsKg} kg</dd>
                        </div>
                      )}
                    </dl>

                    <div className="mb-3 pt-2 border-t border-slate-100">
                      <div className="flex items-baseline gap-1.5">
                        <span className="chiffre text-xl font-black text-[#002B5B]">{formaterPrix(h.prix)}</span>
                        <span className="text-xs text-[#4B5563]">{t.htUnite}</span>
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        <span className="chiffre font-semibold text-[#002B5B]">
                          {formaterPrix(Math.round(h.prix * (1 + TAUX_TVA)))}
                        </span>{" "}
                        {t.ttc}
                      </div>
                    </div>

                    <Link
                      href={`/${lang}/devis?produit=${encodeURIComponent(h.id)}`}
                      aria-label={`${t.cta} : ${nom}`}
                      className="w-full min-h-[44px] bg-[#002B5B] hover:bg-[#003D80] text-white rounded-xl font-black text-xs uppercase tracking-wider transition-colors duration-200 inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{t.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}

            {pavesVisibles.map((forme) => {
              const nom = isFr ? forme.nom : forme.nomEn;
              const fiche: FicheProduitCatalogue = {
                id: `pave-${forme.id}`,
                famille: "paves",
                nom,
                description: isFr ? forme.description : forme.descriptionEn,
                image: forme.image,
                cotes: formaterCotes(forme.dimensions, isFr),
                poidsKg: null,
                parM2: null,
                prixHT: forme.prixColore,
                prixHTAlt: forme.prixNonColore,
                unite: "m²",
                devisHref: `/${lang}/devis?categorie=paves`,
              };
              const dansComparateur = comparateur.some((p) => p.id === fiche.id);
              return (
                <article
                  key={forme.id}
                  data-reveal
                  className="card-hover bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col group"
                >
                  <div className="relative h-44 bg-slate-50 overflow-hidden">
                    <Image
                      src={forme.image}
                      alt={nom}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                      onClick={() => setApercu(fiche)}
                    />
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setApercu(fiche)}
                        title={isFr ? "Aperçu & simulateur" : "Quick preview & estimator"}
                        aria-label={`${isFr ? "Aperçu & simulateur" : "Quick preview"} : ${nom}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-[#002B5B] shadow-sm transition-colors hover:border-[#002B5B] hover:bg-[#002B5B] hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => basculerComparateur(fiche)}
                        aria-pressed={dansComparateur}
                        title={isFr ? "Comparer" : "Compare"}
                        aria-label={`${isFr ? "Comparer" : "Compare"} : ${nom}`}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm transition-colors ${
                          dansComparateur
                            ? "border-[#FFD700] bg-[#FFD700] text-[#002B5B]"
                            : "border-slate-200 bg-white/95 text-[#002B5B] hover:border-[#002B5B]"
                        }`}
                      >
                        {dansComparateur ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <h2 className="font-black text-[#002B5B] text-base mb-1">{nom}</h2>
                    <p className="text-[#4B5563] text-sm mb-3 leading-relaxed flex-1 [text-wrap:pretty]">
                      {isFr ? forme.description : forme.descriptionEn}
                    </p>

                    <dl className="bg-[#F5F5F0] rounded-xl p-3 mb-3 text-xs space-y-1 chiffre">
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#4B5563]">{t.dims}</dt>
                        <dd className="font-bold text-[#002B5B]">{formaterCotes(forme.dimensions, isFr)}</dd>
                      </div>
                    </dl>

                    <div className="mb-3 pt-2 border-t border-slate-100">
                      <div className="flex items-baseline gap-1.5">
                        <span className="chiffre text-xl font-black text-[#002B5B]">{formaterPrix(forme.prixColore)}</span>
                        <span className="text-xs text-[#4B5563]">{t.htM2} · {t.colore}</span>
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        <span className="chiffre font-semibold text-[#002B5B]">{formaterPrix(forme.prixNonColore)}</span>{" "}
                        {t.htM2} · {t.nonColore}
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        {t.ttcPaves}{" "}
                        <span className="chiffre font-semibold text-[#002B5B]">
                          {formaterPrix(Math.round(forme.prixColore * (1 + TAUX_TVA)))}
                        </span>{" "}
                        /{" "}
                        <span className="chiffre font-semibold text-[#002B5B]">
                          {formaterPrix(Math.round(forme.prixNonColore * (1 + TAUX_TVA)))}
                        </span>{" "}
                        {t.ttcSuffixe}
                      </div>
                    </div>

                    <Link
                      href={`/${lang}/devis?categorie=paves`}
                      aria-label={`${t.cta} : ${nom}`}
                      className="w-full min-h-[44px] bg-[#002B5B] hover:bg-[#003D80] text-white rounded-xl font-black text-xs uppercase tracking-wider transition-colors duration-200 inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{t.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-10 text-sm text-[#4B5563] leading-relaxed [text-wrap:pretty]">
            {t.question} {t.appeler}{" "}
            <a href={TELEPHONE_LIEN} className="chiffre font-semibold text-[#002B5B] underline underline-offset-4 whitespace-nowrap">
              {TELEPHONE}
            </a>{" "}
            {isFr ? "ou" : "or"}{" "}
            <a href={WHATSAPP_LIEN} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#002B5B] underline underline-offset-4">
              {t.ecrire}
            </a>
            .
          </p>
        </div>
      </section>

      {/* Appel final : le devis, et le PDF pour ceux qui impriment */}
      <section className="py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="bg-brand-gradient rounded-2xl p-10 text-white text-center relative overflow-hidden shadow-2xl border border-white/10">
            <div className="absolute inset-0 grid-pattern opacity-10" />
            <div className="relative z-10">
              <h2 className="text-2xl md:text-3xl font-black mb-3 tracking-tight">{t.ctaTitle}</h2>
              <p className="text-white/75 mb-7 text-sm max-w-lg mx-auto leading-relaxed">{t.ctaDesc}</p>
              <Link
                href={`/${lang}/devis`}
                className="inline-flex items-center gap-2 bg-brand-gold text-[#002B5B] px-8 min-h-[48px] rounded-2xl font-black text-xs uppercase tracking-wider hover:shadow-xl hover:shadow-[#FFD700]/30 transition-shadow duration-300"
              >
                <span>{t.cta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <div className="mt-6">
                <a
                  href="/catalogue-produits-2cgc.pdf"
                  download="Catalogue-2CGC-Produits.pdf"
                  className="inline-flex items-center gap-1.5 text-white/75 hover:text-white text-xs underline underline-offset-4 min-h-[44px]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.pdf}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      {apercu && (
        <ModalApercuProduit produit={apercu} lang={lang} onClose={() => setApercu(null)} />
      )}

      <BarreComparateur
        selection={comparateur}
        lang={lang}
        onRetirer={(id) => setComparateur((prev) => prev.filter((p) => p.id !== id))}
        onVider={() => {
          setComparateur([]);
          setComparateurOuvert(false);
        }}
        onOuvrir={() => setComparateurOuvert(true)}
      />

      {comparateurOuvert && comparateur.length >= 2 && (
        <ModalComparateur
          selection={comparateur}
          lang={lang}
          onClose={() => setComparateurOuvert(false)}
        />
      )}
    </main>
  );
}
