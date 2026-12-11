"use client";

// Pourquoi nous choisir : six raisons, chacune verifiable ailleurs sur le
// site ou dans le catalogue PDF. La version precedente promettait un
// compactage « robotise », du ciment CPJ 42.5, un pesage electronique et des
// livraisons « dans toutes les regions de Cote d'Ivoire » ; rien de tout cela
// n'etait verifiable. Les chiffres viennent des modules catalogue, livraisons
// et entreprise-info : un prix change ici quand il change partout.

import Link from "next/link";
import type { Locale } from "@/lib/dictionaries";
import { Calculator, Cog, FileText, Gem, LayoutGrid, Phone, Timer, Truck } from "lucide-react";
import { AGGLOS_CATALOGUE, analyserCotes } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE, PRIX_HOURDIS } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE, PRIX_PAVES } from "@/lib/catalogue-paves";
import { LIVRAISONS } from "@/lib/livraisons";
import ENTREPRISE_INFO from "@/lib/entreprise-info";

interface PourquoiNousChoisirClientProps {
  lang: Locale;
}

export default function PourquoiNousChoisirClient({ lang }: PourquoiNousChoisirClientProps) {
  const isEn = lang === "en";
  const n = (v: number) => v.toLocaleString(isEn ? "en-US" : "fr-FR");

  const prixAgglos = AGGLOS_CATALOGUE.map((a) => a.prix);
  const cotes = analyserCotes(AGGLOS_CATALOGUE[0].specs.dimensions);
  const epaisseurs = [...new Set(AGGLOS_CATALOGUE.map((a) => analyserCotes(a.specs.dimensions)?.epaisseurMm ?? 0))]
    .filter(Boolean)
    .sort((a, b) => a - b)
    .map((mm) => mm / 10);
  const proche = LIVRAISONS.find((l) => l.id === "zone_proche");
  const abidjan = LIVRAISONS.find((l) => l.id === "abidjan");
  const anneeRccm = ENTREPRISE_INFO.rccm.match(/\b(20\d\d)\b/)?.[1] ?? "2013";
  const telephone = ENTREPRISE_INFO.telephone1.replace("+225 ", "");

  const raisons = [
    {
      Icone: Cog,
      titre: isEn ? "Pressed and vibrated, not hand-moulded" : "Pressés et vibrés, pas moulés à la main",
      description: isEn
        ? `Every block comes out of the same vibrating press, in the same mould: ${cotes?.longueurMm} × ${cotes?.hauteurMm} mm faces in ${epaisseurs.join(", ")} cm thicknesses.`
        : `Chaque agglo sort de la même presse vibrante, dans le même moule : des faces de ${cotes?.longueurMm} × ${cotes?.hauteurMm} mm, en ${epaisseurs.join(", ")} cm d’épaisseur.`,
      tag: isEn ? "Manufacturing" : "Fabrication",
    },
    {
      Icone: Gem,
      titre: isEn ? "Constant mix, batch after batch" : "Dosage constant, d’une gâchée à l’autre",
      description: isEn
        ? "Cement and aggregates are batched the same way every time, so each block matches the last, delivery after delivery. Dimensions and weights are in the PDF catalogue."
        : "Ciment et agrégats dosés à l’identique à chaque gâchée : des agglos homogènes d’une livraison à l’autre. Cotes et poids dans le catalogue PDF.",
      tag: isEn ? "Manufacturing" : "Fabrication",
    },
    {
      Icone: Timer,
      titre: isEn ? "Dried at the plant before delivery" : "Séchés à l’usine avant la livraison",
      description: isEn
        ? "Blocks cure at the plant, not on your site: the pallets that arrive are ready to lay."
        : "Les blocs sèchent à l’usine, pas sur votre chantier : les palettes qui arrivent sont prêtes à poser.",
      tag: isEn ? "Manufacturing" : "Fabrication",
    },
    {
      Icone: LayoutGrid,
      titre: isEn ? "One catalogue, with every dimension" : "Un catalogue, toutes les cotes",
      description: isEn
        ? `${AGGLOS_CATALOGUE.length} block formats (hollow, solid, double-cell), ${HOURDIS_CATALOGUE.length} floor blocks and ${PAVES_CATALOGUE.length} paver shapes in 6 or 8 cm, each with its dimensions, weight and price.`
        : `${AGGLOS_CATALOGUE.length} formats d’agglos (creux, pleins, double alvéoles), ${HOURDIS_CATALOGUE.length} hourdis et ${PAVES_CATALOGUE.length} formes de pavés en 6 ou 8 cm, chacun avec ses cotes, son poids et son prix.`,
      tag: isEn ? "Range" : "Gamme",
    },
    {
      Icone: Truck,
      titre: isEn ? "15 t truck, unloading included" : "Camion de 15 t, déchargement compris",
      description: isEn
        ? `The crane truck sets the pallets down on site. Transport is priced per truck: free in Daloa and its outskirts, ${n(proche?.tarifParCamion ?? 0)} FCFA to Issia or Vavoua, ${n(abidjan?.tarifParCamion ?? 0)} FCFA to Abidjan. Pickup at the plant is possible.`
        : `Le camion-grue pose les palettes sur le chantier. Le transport se compte par camion : offert à Daloa et sa périphérie, ${n(proche?.tarifParCamion ?? 0)} FCFA vers Issia ou Vavoua, ${n(abidjan?.tarifParCamion ?? 0)} FCFA jusqu’à Abidjan. Retrait à l’usine possible.`,
      tag: isEn ? "Delivery" : "Livraison",
    },
    {
      Icone: FileText,
      titre: isEn ? "Invoices with 18% VAT, delivery slip" : "Factures avec TVA 18 %, bordereau de livraison",
      description: isEn
        ? `Company registered with the Daloa trade register since ${anneeRccm} (RCCM ${ENTREPRISE_INFO.rccm}): invoices carry recoverable 18% VAT, and a delivery slip is handed over at unloading.`
        : `Entreprise inscrite au registre du commerce de Daloa depuis ${anneeRccm} (RCCM ${ENTREPRISE_INFO.rccm}) : factures avec TVA 18 % récupérable, bordereau de livraison remis au déchargement.`,
      tag: isEn ? "Paperwork" : "Papiers",
    },
  ];

  const preuves = [
    {
      critere: isEn ? "Formats" : "Formats",
      fait: isEn
        ? `${AGGLOS_CATALOGUE.length} blocks · ${HOURDIS_CATALOGUE.length} floor blocks · ${PAVES_CATALOGUE.length} paver shapes`
        : `${AGGLOS_CATALOGUE.length} agglos · ${HOURDIS_CATALOGUE.length} hourdis · ${PAVES_CATALOGUE.length} formes de pavés`,
      ou: isEn ? "PDF catalogue" : "Catalogue PDF",
      href: "/catalogue-produits-2cgc.pdf",
    },
    {
      critere: isEn ? "Prices (excl. VAT)" : "Prix (HT)",
      fait: isEn
        ? `Blocks ${n(Math.min(...prixAgglos))}–${n(Math.max(...prixAgglos))} FCFA · floor blocks ${n(PRIX_HOURDIS.min)}–${n(PRIX_HOURDIS.max)} FCFA · pavers ${n(PRIX_PAVES.nonColore)}–${n(PRIX_PAVES.colore)} FCFA/m²`
        : `Agglos ${n(Math.min(...prixAgglos))} à ${n(Math.max(...prixAgglos))} FCFA · hourdis ${n(PRIX_HOURDIS.min)} à ${n(PRIX_HOURDIS.max)} FCFA · pavés ${n(PRIX_PAVES.nonColore)} à ${n(PRIX_PAVES.colore)} FCFA/m²`,
      ou: isEn ? "Online catalogue" : "Catalogue en ligne",
      href: `/${lang}/catalogue`,
    },
    {
      critere: isEn ? "Transport" : "Transport",
      fait: isEn
        ? `Per 15 t truck, by zone: free in Daloa, ${n(proche?.tarifParCamion ?? 0)} to ${n(abidjan?.tarifParCamion ?? 0)} FCFA elsewhere, unloading included`
        : `Par camion de 15 t, selon la zone : offert à Daloa, de ${n(proche?.tarifParCamion ?? 0)} à ${n(abidjan?.tarifParCamion ?? 0)} FCFA ailleurs, déchargement compris`,
      ou: isEn ? "Online quote" : "Devis en ligne",
      href: `/${lang}/devis`,
    },
    {
      critere: isEn ? "Lead time" : "Délai",
      fait: isEn ? "Confirmed by the plant in its reply to your quote, never promised on a web page" : "Confirmé par l’usine dans sa réponse au devis, jamais promis sur une page web",
      ou: isEn ? "Online quote" : "Devis en ligne",
      href: `/${lang}/devis`,
    },
    {
      critere: isEn ? "Legal identity" : "Identité légale",
      fait: `${ENTREPRISE_INFO.raisonSociale} · RCCM ${ENTREPRISE_INFO.rccm} · CC ${ENTREPRISE_INFO.compteContribuable}`,
      ou: isEn ? "Legal notice" : "Mentions légales",
      href: "/cgu",
    },
    {
      critere: isEn ? "The plant" : "L’usine",
      fait: isEn
        ? `${ENTREPRISE_INFO.adresseLigne}, Daloa · Mon–Sat 7am–6pm · ${ENTREPRISE_INFO.telephone1}`
        : `${ENTREPRISE_INFO.adresseLigne}, Daloa · ${ENTREPRISE_INFO.horaires} · ${ENTREPRISE_INFO.telephone1}`,
      ou: isEn ? "Contact" : "Contact",
      href: `/${lang}/contact`,
    },
  ];

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      <section className="bg-brand-gradient text-white pt-10 sm:pt-14 pb-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-[#FFD700]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10">
          <Link
            href={`/${lang}`}
            className="inline-flex min-h-[44px] items-center gap-2 text-[#FFD700] hover:text-yellow-300 text-xs font-bold uppercase tracking-wider mb-4 transition-colors"
          >
            <span aria-hidden="true">←</span> {isEn ? "Back to home" : "Retour à l’accueil"}
          </Link>

          <h1 className="text-balance text-4xl sm:text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
            {isEn ? "Why entrust your sites " : "Pourquoi confier vos chantiers "}
            <span className="text-[#FFD700]">{isEn ? "to 2CGC?" : "à 2CGC ?"}</span>
          </h1>

          <p className="text-pretty text-white/80 text-base sm:text-xl max-w-3xl leading-relaxed">
            {isEn
              ? `Not a promise: formats, prices and transport you can check in the catalogue and the online quote, and a plant you can visit in Daloa, open since ${anneeRccm}.`
              : `Pas de promesse : des formats, des prix et un transport que vous pouvez vérifier dans le catalogue et le devis en ligne, et une usine que vous pouvez visiter à Daloa, en activité depuis ${anneeRccm}.`}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-16 space-y-20">
        <section className="space-y-10" aria-labelledby="raisons-titre">
          <div className="text-center max-w-2xl mx-auto">
            <h2 id="raisons-titre" className="text-balance text-3xl sm:text-4xl font-black text-[#002B5B] tracking-tight">
              {isEn ? "Six reasons, each one checkable" : "Six raisons, chacune vérifiable"}
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {raisons.map((raison) => (
              <article
                key={raison.titre}
                className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-14 h-14 bg-[#002B5B]/10 border border-[#002B5B]/15 group-hover:bg-[#FFD700]/25 group-hover:border-[#FFD700]/50 rounded-2xl flex items-center justify-center transition-all">
                    <raison.Icone className="w-7 h-7 text-[#002B5B]" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-bold text-[#002B5B] bg-[#002B5B]/10 border border-[#002B5B]/15 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {raison.tag}
                  </span>
                </div>
                <h3 className="text-balance text-xl font-black text-[#002B5B] mb-3 leading-snug">{raison.titre}</h3>
                <p className="text-pretty text-[#4B5563] text-sm leading-relaxed">{raison.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-6 sm:p-10 border border-gray-100 shadow-xl overflow-hidden space-y-6" aria-labelledby="preuves-titre">
          <div className="border-b border-gray-100 pb-6">
            <h2 id="preuves-titre" className="text-balance text-2xl sm:text-3xl font-black text-[#002B5B] tracking-tight">
              {isEn ? "What we claim, and where to check it" : "Ce que nous affirmons, et où le vérifier"}
            </h2>
            <p className="text-pretty text-[#4B5563] text-sm mt-2">
              {isEn
                ? "Every line below has a page, a document or a register behind it."
                : "Chaque ligne ci-dessous a une page, un document ou un registre derrière elle."}
            </p>
          </div>

          {/* Sous 768 px, trois colonnes s'ecrasent : la meme matiere en liste. */}
          <ul className="md:hidden divide-y divide-gray-100">
            {preuves.map((p) => (
              <li key={p.critere} className="py-4 space-y-1.5">
                <div className="text-xs font-black uppercase tracking-wider text-[#002B5B]">{p.critere}</div>
                <p className="text-pretty text-sm text-[#1F2937] tabular-nums">{p.fait}</p>
                <Link
                  href={p.href}
                  className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#002B5B] underline decoration-[#FFD700] decoration-2 underline-offset-4 hover:decoration-[#002B5B]"
                >
                  {isEn ? "Check it: " : "Vérifier : "}{p.ou}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-gray-100 text-xs font-black uppercase tracking-wider">
                  <th scope="col" className="py-4 px-4 text-[#4B5563] w-1/5">{isEn ? "Criterion" : "Critère"}</th>
                  <th scope="col" className="py-4 px-4 text-[#002B5B] bg-[#FFD700]/10 rounded-t-xl">{isEn ? "At 2CGC" : "Chez 2CGC"}</th>
                  <th scope="col" className="py-4 px-4 text-[#4B5563] w-1/5">{isEn ? "Check it" : "Où le vérifier"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {preuves.map((p) => (
                  <tr key={p.critere} className="hover:bg-gray-50 transition-colors">
                    <th scope="row" className="py-4 px-4 font-bold text-[#002B5B] align-top">{p.critere}</th>
                    <td className="py-4 px-4 text-[#1F2937] bg-[#FFD700]/5 tabular-nums align-top">{p.fait}</td>
                    <td className="py-4 px-4 align-top">
                      <Link
                        href={p.href}
                        className="inline-flex min-h-[44px] items-center font-bold text-[#002B5B] underline decoration-[#FFD700] decoration-2 underline-offset-4 hover:decoration-[#002B5B]"
                      >
                        {p.ou}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-[#002B5B] rounded-2xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden text-center sm:text-left">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <h2 className="text-balance text-3xl font-black text-white">
                {isEn ? "Ready to price your site?" : "Prêt à chiffrer votre chantier ?"}
              </h2>
              <p className="text-pretty text-white/80 text-sm leading-relaxed">
                {isEn
                  ? `The online quote shows catalogue prices and transport per truck; the plant confirms. Or call ${telephone}.`
                  : `Le devis en ligne affiche les prix catalogue et le transport par camion ; l’usine confirme. Ou appelez le ${telephone}.`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0 w-full sm:w-auto">
              <Link
                href={`/${lang}/devis`}
                className="inline-flex items-center justify-center gap-2 bg-brand-gold text-[#002B5B] px-8 py-4 rounded-2xl font-black text-sm shadow-xl hover:shadow-[#FFD700]/30 hover:-translate-y-0.5 transition-all"
              >
                <Calculator className="w-4 h-4" aria-hidden="true" />{isEn ? "Get my online quote" : "Obtenir mon devis en ligne"}
              </Link>
              <a
                href={`tel:${ENTREPRISE_INFO.telephone1.replace(/\s/g, "")}`}
                className="inline-flex items-center justify-center gap-2 border-2 border-white/30 hover:bg-white/10 text-white px-6 py-4 rounded-2xl font-bold text-sm transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />{isEn ? "Call the plant" : "Appeler l’usine"}
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
