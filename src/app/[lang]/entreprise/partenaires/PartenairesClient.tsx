"use client";

// La page « partenaires » ne cite plus de reseau invente (cimenteries
// « agreees », laboratoires, chambre de commerce, remises, livraisons
// prioritaires). Elle dit ce qu'un professionnel obtient de l'usine et ou
// chaque point se verifie : catalogue PDF, devis, FAQ, registre.

import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/dictionaries";
import {
  ArrowRight,
  Building2,
  Calculator,
  Download,
  Factory,
  FileText,
  HardHat,
  Clock,
  Mail,
  Phone,
  Ruler,
  Truck,
} from "lucide-react";
import { AGGLOS_CATALOGUE, AGGLOS_3D, agglosParM2 } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";
import { LIVRAISONS } from "@/lib/livraisons";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";

interface PartenairesClientProps {
  lang: Locale;
}

const REFERENCES = AGGLOS_CATALOGUE.length + HOURDIS_CATALOGUE.length + PAVES_CATALOGUE.length;
const ABIDJAN = LIVRAISONS.find((l) => l.id === "abidjan");
const AGGLOS_M2 = Math.round(agglosParM2(AGGLOS_3D[0]));

export default function PartenairesClient({ lang }: PartenairesClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);
  const fcfa = (n: number) => n.toLocaleString(isEn ? "en-US" : "fr-FR");
  const tel = (s: string) => s.replace(/\s/g, "");

  // Les memes quatre faits que qui-sommes-nous et pourquoi-nous-choisir.
  const faits = [
    {
      Icone: Factory,
      titre: t("Pressés et vibrés à l’usine", "Pressed and vibrated at the plant"),
      description: t(
        "Agglos de 450 × 200 mm en 10, 12, 15 et 20 cm, hourdis et pavés, fabriqués au Quartier Commerce de Daloa puis séchés sur place avant la livraison.",
        "450 × 200 mm blocks in 10, 12, 15 and 20 cm, floor blocks and pavers, made in the Commerce district of Daloa and dried on site before delivery.",
      ),
    },
    {
      Icone: FileText,
      titre: t("Un catalogue, toutes les cotes", "One catalogue, every dimension"),
      description: t(
        `${REFERENCES} références avec leurs cotes, leur poids et leur prix hors taxes, dans le catalogue PDF et sur le site. Le devis en ligne reprend ces prix.`,
        `${REFERENCES} references with their dimensions, weight and pre-tax price, in the catalogue PDF and on the site. The online quote uses these prices.`,
      ),
    },
    {
      Icone: Truck,
      titre: t("Camion de 15 t, déchargement compris", "15 t truck, unloading included"),
      description: t(
        `Livraison offerte à Daloa et sa périphérie, puis un tarif affiché par zone jusqu’à Abidjan (${ABIDJAN ? fcfa(ABIDJAN.tarifParCamion) : ""} FCFA par camion). Retrait possible à l’usine avec votre camion.`,
        `Free delivery in Daloa and its outskirts, then a published rate per zone as far as Abidjan (${ABIDJAN ? fcfa(ABIDJAN.tarifParCamion) : ""} FCFA per truck). Pickup at the plant with your own truck.`,
      ),
    },
    {
      Icone: Calculator,
      titre: t("Factures avec TVA 18 %, bordereau de livraison", "Invoices with 18% VAT, delivery slip"),
      description: t(
        `Société inscrite au registre du commerce (${ENTREPRISE_INFO.rccm}), compte contribuable ${ENTREPRISE_INFO.compteContribuable}. Chaque livraison part avec son bordereau.`,
        `Company on the trade register (${ENTREPRISE_INFO.rccm}), tax account ${ENTREPRISE_INFO.compteContribuable}. Every delivery leaves with its slip.`,
      ),
    },
  ];

  // Trois profils, et pour chacun ce que l'usine fournit vraiment.
  const profils = [
    {
      Icone: HardHat,
      titre: t("Entreprises de BTP et promoteurs", "Contractors and developers"),
      points: [
        t("Devis hors taxes aux prix du catalogue, transport par zone affiché, PDF à joindre au dossier.", "Pre-tax quote at catalogue prices, transport per zone shown, PDF to attach to the file."),
        t("Un espace client pour suivre les commandes et les livraisons, et recommander les mêmes références.", "A client area to follow orders and deliveries, and reorder the same references."),
        t("Factures avec TVA 18 % déductible, bordereau à chaque camion.", "Invoices with deductible 18% VAT, a slip with every truck."),
      ],
      lien: { href: `/${lang}/devis`, label: t("Composer un devis", "Build a quote") },
    },
    {
      Icone: Ruler,
      titre: t("Architectes et bureaux d’études", "Architects and engineering offices"),
      points: [
        t("Le catalogue PDF donne les cotes et le poids de chaque référence pour vos prescriptions et vos descentes de charges.", "The catalogue PDF gives the dimensions and weight of each reference for your specifications and load calculations."),
        t("Nous n’affichons pas de résistance sans rapport d’essai : demandez la fiche de la référence qui vous intéresse.", "We publish no strength figure without a test report: ask for the sheet of the reference you need."),
        t(`Repère de métré : ${AGGLOS_M2} agglos par m² de mur avec un joint de 15 mm, quel que soit le format.`, `Take-off figure: ${AGGLOS_M2} blocks per m² of wall with a 15 mm joint, whatever the format.`),
      ],
      lien: { href: "/catalogue-produits-2cgc.pdf", label: t("Ouvrir le catalogue PDF", "Open the catalogue PDF"), externe: true },
    },
    {
      Icone: Building2,
      titre: t("Maçons, artisans et particuliers", "Masons, tradespeople and homeowners"),
      points: [
        t("Vente à l’unité aux prix du catalogue, pavés au m², sans minimum de commande affiché.", "Sold by the unit at catalogue prices, pavers per m², with no published minimum order."),
        t("Retrait à l’usine de Daloa avec votre véhicule, ou livraison par camion de 15 t.", "Pickup at the Daloa plant with your own vehicle, or delivery by 15 t truck."),
        t("Deux calculateurs pour compter les agglos et la surface à paver avant de commander.", "Two calculators to count blocks and the surface to pave before ordering."),
      ],
      lien: { href: `/${lang}/calculateurs`, label: t("Ouvrir les calculateurs", "Open the calculators") },
    },
  ];

  // Reglement et pieces : ce que la FAQ et le registre disent deja.
  const reglement = [
    {
      titre: t("Règlement", "Payment"),
      detail: t(
        `Virement sur le compte de 2CGC à la ${ENTREPRISE_INFO.banque}, dont le RIB figure sur le catalogue. Les autres modalités, acompte compris, sont fixées avec le devis définitif.`,
        `Bank transfer to the 2CGC account at ${ENTREPRISE_INFO.banque}, whose details are printed in the catalogue. Other terms, including any deposit, are set with the final quote.`,
      ),
    },
    {
      titre: t("Fiscalité", "Tax"),
      detail: t(
        `${ENTREPRISE_INFO.formeJuridique} au régime du Réel Simplifié, ${ENTREPRISE_INFO.centreImpots}. Les factures mentionnent la TVA de 18 %, déductible pour les entreprises assujetties.`,
        `${ENTREPRISE_INFO.formeJuridique} under the simplified tax regime, ${ENTREPRISE_INFO.centreImpots}. Invoices state the 18% VAT, deductible for VAT-registered companies.`,
      ),
    },
    {
      titre: t("Délais", "Lead times"),
      detail: t(
        "Le délai dépend de la destination et du volume : l’usine le confirme dans sa réponse au devis, avec le prix du transport. Rien n’est promis avant.",
        "Lead time depends on destination and volume: the plant confirms it in its reply to the quote, with the transport price. Nothing is promised before.",
      ),
    },
    {
      titre: t("Pièces", "Documents"),
      detail: t(
        `Devis PDF, facture, bordereau de livraison. Identifiants : RCCM ${ENTREPRISE_INFO.rccm}, compte contribuable ${ENTREPRISE_INFO.compteContribuable}.`,
        `Quote PDF, invoice, delivery slip. Identifiers: trade register ${ENTREPRISE_INFO.rccm}, tax account ${ENTREPRISE_INFO.compteContribuable}.`,
      ),
    },
  ];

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
            <div className="text-sm text-white/80">{t("Professionnels du bâtiment", "Building professionals")}</div>
          </div>

          <h1 className="text-balance text-3xl sm:text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
            {t("Travailler avec l’usine de Daloa", "Working with the Daloa plant")}
          </h1>

          <p className="text-white/80 text-base sm:text-xl max-w-3xl leading-relaxed text-pretty">
            {t(
              "Nous ne publions ni la liste de nos clients ni celle de nos fournisseurs. Voici ce qu’une entreprise, un cabinet ou un maçon obtient de 2CGC, et où chaque point se vérifie.",
              "We publish neither our client list nor our supplier list. Here is what a company, a practice or a mason gets from 2CGC, and where each point can be checked.",
            )}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-16 space-y-16">
        <section aria-label={t("Ce que l’usine fournit", "What the plant provides")}>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {faits.map((f) => (
              <li key={f.titre} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-[#002B5B]/10 border border-[#002B5B]/15 flex items-center justify-center mb-4">
                  <f.Icone className="w-6 h-6 text-[#002B5B]" aria-hidden="true" />
                </div>
                <h2 className="text-base font-black text-[#002B5B] leading-snug mb-2 text-balance">{f.titre}</h2>
                <p className="text-sm text-[#374151] leading-relaxed text-pretty">{f.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-8">
          <h2 className="text-2xl sm:text-4xl font-black text-[#002B5B] tracking-tight text-balance">
            {t("Selon votre métier", "By trade")}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {profils.map((p) => (
              <article key={p.titre} className="bg-white rounded-2xl p-7 border border-gray-100 shadow-sm flex flex-col">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#002B5B]/10 border border-[#002B5B]/15 flex items-center justify-center flex-shrink-0">
                    <p.Icone className="w-6 h-6 text-[#002B5B]" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-black text-[#002B5B] leading-tight text-balance">{p.titre}</h3>
                </div>
                <ul className="space-y-3 mb-6 flex-1">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm text-[#374151] leading-relaxed">
                      <span className="text-emerald-700 font-bold" aria-hidden="true">✓</span>
                      <span className="text-pretty">{pt}</span>
                    </li>
                  ))}
                </ul>
                {p.lien.externe ? (
                  <a
                    href={p.lien.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 font-bold text-sm text-[#002B5B] hover:text-[#B8860B] transition-colors motion-reduce:transition-none"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{p.lien.label}</span>
                  </a>
                ) : (
                  <Link
                    href={p.lien.href}
                    className="inline-flex min-h-[44px] items-center gap-2 font-bold text-sm text-[#002B5B] hover:text-[#B8860B] transition-colors motion-reduce:transition-none"
                  >
                    <span>{p.lien.label}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-6 sm:p-10 border border-gray-100 shadow-xl space-y-6">
          <div className="border-b border-gray-100 pb-5">
            <h2 className="text-2xl font-black text-[#002B5B] text-balance">{t("Règlement, fiscalité, pièces", "Payment, tax, documents")}</h2>
            <p className="text-[#4B5563] text-sm mt-1 text-pretty">
              {t("Les mêmes réponses que la FAQ, tirées du registre et du catalogue.", "The same answers as the FAQ, taken from the register and the catalogue.")}
            </p>
          </div>
          <dl className="grid sm:grid-cols-2 gap-5">
            {reglement.map((r) => (
              <div key={r.titre} className="p-5 bg-[#F5F5F0] rounded-2xl border border-[#002B5B]/10">
                <dt className="text-base font-black text-[#002B5B] mb-1.5">{r.titre}</dt>
                <dd className="text-sm text-[#374151] leading-relaxed text-pretty">{r.detail}</dd>
              </div>
            ))}
          </dl>
          <Link
            href={`/${lang}/entreprise/faq`}
            className="inline-flex min-h-[44px] items-center gap-2 font-bold text-sm text-[#002B5B] hover:text-[#B8860B] transition-colors motion-reduce:transition-none"
          >
            <span>{t("Lire la FAQ complète", "Read the full FAQ")}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </section>

        <section className="bg-[#002B5B] rounded-2xl p-8 sm:p-10 text-white shadow-2xl grid lg:grid-cols-[1fr_auto] gap-8 items-start">
          <div className="space-y-5">
            <h2 className="text-2xl font-black text-white text-balance">{t("Un chantier à chiffrer ?", "A site to price?")}</h2>
            <p className="text-white/75 text-sm max-w-xl text-pretty">
              {t(
                "La direction commerciale répond au téléphone et sur WhatsApp aux heures d’ouverture de l’usine. Le devis en ligne donne le prix catalogue et le transport ; l’usine confirme le prix et le délai.",
                "The sales office answers by phone and WhatsApp during plant opening hours. The online quote gives the catalogue price and transport; the plant confirms the price and lead time.",
              )}
            </p>
            <address className="not-italic grid sm:grid-cols-2 gap-x-8 gap-y-1 text-sm text-white/90">
              <div>
                <div className="font-bold text-white">{ENTREPRISE_INFO.directionCommerciale}</div>
                <div className="text-white/70">{t("Direction commerciale", "Sales office")}</div>
                <a href={`tel:${tel(ENTREPRISE_INFO.telephone2)}`} className="chiffre inline-flex min-h-[44px] items-center gap-2 hover:text-[#FFD700]">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {ENTREPRISE_INFO.telephone2}
                </a>
              </div>
              <div>
                <div className="font-bold text-white">{ENTREPRISE_INFO.directeurGeneral}</div>
                <div className="text-white/70">{t("Directeur général", "Managing director")}</div>
                <a href={`tel:${tel(ENTREPRISE_INFO.telephone1)}`} className="chiffre inline-flex min-h-[44px] items-center gap-2 hover:text-[#FFD700]">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {ENTREPRISE_INFO.telephone1}
                </a>
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center gap-x-6">
                <a href={`mailto:${ENTREPRISE_INFO.emailOfficiel}`} className="inline-flex min-h-[44px] items-center gap-2 hover:text-[#FFD700] break-all">
                  <Mail className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  {ENTREPRISE_INFO.emailOfficiel}
                </a>
                <span className="inline-flex min-h-[44px] items-center gap-2 text-white/70">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  {ENTREPRISE_INFO.horaires}
                </span>
              </div>
            </address>
          </div>
          <div className="flex flex-col gap-3 w-full lg:w-64">
            <Link
              href={`/${lang}/devis`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-6 py-3.5 rounded-2xl font-black text-sm shadow-xl transition-colors motion-reduce:transition-none"
            >
              <span>{t("Composer le devis", "Build the quote")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/${lang}/inscription`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 border-2 border-white/30 hover:border-[#FFD700] text-white px-6 py-3.5 rounded-2xl font-bold text-sm transition-colors motion-reduce:transition-none"
            >
              {t("Créer un compte client", "Create a client account")}
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
