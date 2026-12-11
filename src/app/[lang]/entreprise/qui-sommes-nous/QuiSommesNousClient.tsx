"use client";

// Qui sommes-nous : la fiche de l'entreprise, rien que le verifiable.
// Les chiffres viennent des modules (catalogue, livraisons, entreprise-info) ;
// les faits de fabrication sont ceux de la page « pourquoi nous choisir »,
// qui dit ou les verifier. Ni « excellence », ni « agree », ni « flotte ».

import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/dictionaries";
import { ArrowRight, Calculator, Clock, Download, Factory, FileText, Mail, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";
import { AGGLOS_CATALOGUE } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";
import { LIVRAISONS } from "@/lib/livraisons";

interface QuiSommesNousClientProps {
  lang: Locale;
}

const REFERENCES = AGGLOS_CATALOGUE.length + HOURDIS_CATALOGUE.length + PAVES_CATALOGUE.length;
const ZONES_LIVREES = LIVRAISONS.filter((l) => !l.retrait).length;
const ABIDJAN = LIVRAISONS.find((l) => l.id === "abidjan");
const TEL_DG = ENTREPRISE_INFO.telephone1;
const TEL_COMMERCIAL = ENTREPRISE_INFO.telephone2;
const numero = (t: string) => t.replace(/\s/g, "");
const affiche = (t: string) => t.replace("+225 ", "");

export default function QuiSommesNousClient({ lang }: QuiSommesNousClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);
  const fcfa = (n: number) => n.toLocaleString(isEn ? "en-US" : "fr-FR");

  // Ce que l'usine fait, et comment : les memes faits que « pourquoi nous choisir ».
  const faits = [
    {
      Icone: Factory,
      titre: t("Pressés et vibrés à l’usine", "Pressed and vibrated at the plant"),
      description: t(
        `Agglos de 450 × 200 mm en 10, 12, 15 et 20 cm, hourdis et pavés, fabriqués au Quartier Commerce de Daloa puis séchés sur place avant la livraison.`,
        `450 × 200 mm blocks in 10, 12, 15 and 20 cm, floor blocks and pavers, made in the Commerce district of Daloa and dried on site before delivery.`,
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

  // Chaque chiffre renvoie a une piece : le registre, le catalogue, le module livraisons, le joint de 15 mm.
  const chiffres = [
    {
      valeur: "2013",
      label: t("Inscrite au registre de Daloa", "On the Daloa trade register"),
      detail: ENTREPRISE_INFO.rccm,
    },
    {
      valeur: String(REFERENCES),
      label: t("Références au catalogue", "Catalogue references"),
      detail: t(
        `${AGGLOS_CATALOGUE.length} agglos, ${HOURDIS_CATALOGUE.length} hourdis, ${PAVES_CATALOGUE.length} pavés`,
        `${AGGLOS_CATALOGUE.length} blocks, ${HOURDIS_CATALOGUE.length} floor blocks, ${PAVES_CATALOGUE.length} pavers`,
      ),
    },
    {
      valeur: String(ZONES_LIVREES),
      label: t("Zones de livraison", "Delivery zones"),
      detail: t("De Daloa, offerte, jusqu’à Abidjan", "From Daloa, free, as far as Abidjan"),
    },
    {
      valeur: "10",
      label: t("Agglos par m² de mur", "Blocks per m² of wall"),
      detail: t("Format 450 × 200 mm, joint 15 mm", "450 × 200 mm format, 15 mm joint"),
    },
  ];

  const legal = [
    { label: t("Raison sociale", "Company name"), valeur: ENTREPRISE_INFO.raisonSociale },
    { label: t("Forme juridique", "Legal form"), valeur: ENTREPRISE_INFO.formeJuridique },
    { label: t("Capital social", "Share capital"), valeur: ENTREPRISE_INFO.capitalSocial },
    { label: "RCCM", valeur: ENTREPRISE_INFO.rccm },
    { label: t("Compte contribuable", "Tax account"), valeur: ENTREPRISE_INFO.compteContribuable },
    { label: t("Régime fiscal", "Tax regime"), valeur: t("Réel simplifié, Daloa 2", "Simplified real regime, Daloa 2") },
    { label: t("Banque", "Bank"), valeur: ENTREPRISE_INFO.banque },
  ];

  const dirigeants = [
    {
      initiales: "KB",
      nom: ENTREPRISE_INFO.directeurGeneral,
      role: t("Directeur général", "Managing director"),
      description: t(
        "Dirige l’usine et répond aux chantiers qui veulent un prix, un délai ou une visite.",
        "Runs the plant and answers sites that want a price, a lead time or a visit.",
      ),
      tel: TEL_DG,
      sombre: true,
    },
    {
      initiales: "KD",
      nom: ENTREPRISE_INFO.directionCommerciale,
      role: t("Direction commerciale", "Sales management"),
      description: t(
        "Devis, livraisons et suivi des commandes des entreprises et des particuliers.",
        "Quotes, deliveries and order follow-up for companies and private customers.",
      ),
      tel: TEL_COMMERCIAL,
      sombre: false,
    },
  ];

  const messageWhatsApp = encodeURIComponent(
    t("Bonjour 2CGC, je souhaite un devis pour des agglos, hourdis ou pavés.", "Hello 2CGC, I would like a quote for blocks, floor blocks or pavers."),
  );

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      {/* Hero : qui, ou, depuis quand */}
      <section className="bg-brand-gradient text-white pt-10 sm:pt-14 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-[#FFD700]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="h-12 w-auto flex items-center justify-center flex-shrink-0">
              <Image
                src="/logo-2cgc.png"
                alt="Logo 2CGC"
                width={140}
                height={94}
                unoptimized
                className="h-12 w-auto object-contain filter drop-shadow-[0_2px_8px_rgba(255,215,0,0.25)]"
              />
            </div>
            <div>
              <div className="font-bold text-sm text-white">{ENTREPRISE_INFO.raisonSociale}</div>
              <div className="text-xs text-white/70 mt-0.5">
                {ENTREPRISE_INFO.formeJuridique} · RCCM <span className="chiffre">{ENTREPRISE_INFO.rccm}</span>
              </div>
            </div>
          </div>

          <h1 className="text-balance text-3xl sm:text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight">
            {t("Une usine d’agglos, de hourdis et de pavés ", "A block, floor block and paver plant ")}
            <span className="text-[#FFD700]">{t("à Daloa", "in Daloa")}</span>
          </h1>

          <p className="text-white/80 text-base sm:text-xl max-w-3xl leading-relaxed text-pretty">
            {t(
              "Inscrite au registre du commerce de Daloa en 2013, 2CGC fabrique ses produits au Quartier Commerce et les livre par camion de 15 t dans le Haut-Sassandra, le Grand Ouest, et jusqu’à Abidjan et San Pedro.",
              "On the Daloa trade register since 2013, 2CGC makes its products in the Commerce district and delivers them by 15 t truck across Haut-Sassandra, the West, and as far as Abidjan and San Pedro.",
            )}
          </p>
        </div>
      </section>

      {/* Quatre chiffres, chacun avec sa piece */}
      <section className="relative -mt-10 z-20 max-w-6xl mx-auto px-4" aria-label={t("Chiffres clés", "Key figures")}>
        <dl className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-gray-100 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {chiffres.map((c) => (
            <div
              key={c.label}
              className="text-center lg:text-left border-b lg:border-b-0 lg:border-r border-gray-100 pb-4 lg:pb-0 last:border-0 lg:[&:nth-child(2)]:border-b-0 [&:nth-child(3)]:border-b-0"
            >
              <dd className="chiffre text-3xl sm:text-4xl font-black text-[#002B5B] mb-1">{c.valeur}</dd>
              <dt className="text-sm font-bold text-[#002B5B]">{c.label}</dt>
              <dd className="chiffre text-xs text-[#4B5563] mt-0.5">{c.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-16 space-y-16">
        {/* L'usine et la fiche legale */}
        <section className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-[#002B5B] tracking-tight">
              {t("Des matériaux fabriqués à Daloa, livrés sur le chantier", "Materials made in Daloa, delivered to the site")}
            </h2>
            <p className="text-[#374151] leading-relaxed text-base text-pretty">
              {t(
                `L’usine du Quartier Commerce presse et vibre ${AGGLOS_CATALOGUE.length} formats d’agglos, ${HOURDIS_CATALOGUE.length} hourdis français et américains et ${PAVES_CATALOGUE.length} formes de pavés autobloquants, avec un dosage constant d’une gâchée à l’autre, puis les sèche sur place avant de les charger.`,
                `The Commerce district plant presses and vibrates ${AGGLOS_CATALOGUE.length} block formats, ${HOURDIS_CATALOGUE.length} French and American floor blocks and ${PAVES_CATALOGUE.length} interlocking paver shapes, with a constant mix from one batch to the next, then dries them on site before loading.`,
              )}
            </p>
            <p className="text-[#374151] leading-relaxed text-base text-pretty">
              {t(
                `Le camion de 15 t livre ${ZONES_LIVREES} zones, de Daloa (livraison offerte) à Abidjan, déchargement sur chantier compris, au tarif affiché sur chaque page ville et repris dans le devis. L’usine confirme le prix et le délai dans sa réponse.`,
                `The 15 t truck serves ${ZONES_LIVREES} zones, from Daloa (free delivery) to Abidjan, unloading on site included, at the rate shown on each town page and used in the quote. The plant confirms the price and lead time in its reply.`,
              )}
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                href={`/${lang}/catalogue`}
                className="inline-flex min-h-[48px] items-center gap-2 bg-[#002B5B] text-white px-6 py-3 rounded-2xl font-bold text-sm hover:bg-[#FFD700] hover:text-[#002B5B] transition-colors motion-reduce:transition-none shadow-md"
              >
                <span>{t(`Voir les ${REFERENCES} références`, `See the ${REFERENCES} references`)}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href="/catalogue-produits-2cgc.pdf"
                download="Catalogue-2CGC-Produits.pdf"
                className="inline-flex min-h-[48px] items-center gap-2 border-2 border-gray-300 hover:border-[#002B5B] text-[#002B5B] px-6 py-3 rounded-2xl font-bold text-sm transition-colors motion-reduce:transition-none"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t("Catalogue PDF (cotes, poids)", "Catalogue PDF (dimensions, weights)")}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#002B5B] rounded-2xl p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-[#FFD700]/10 rounded-full blur-2xl pointer-events-none" />
            <h3 className="text-xl font-black text-[#FFD700] mb-4">{t("Fiche légale", "Legal details")}</h3>
            <dl className="space-y-3 text-sm">
              {legal.map((l) => (
                <div key={l.label} className="flex justify-between gap-4 border-b border-white/10 pb-2.5 last:border-0">
                  <dt className="text-white/60">{l.label}</dt>
                  <dd className="chiffre font-bold text-white text-right">{l.valeur}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-white/60 mt-4 text-pretty">
              {t("Ces mentions figurent sur chaque facture et proforma.", "These details appear on every invoice and proforma.")}
            </p>
          </div>
        </section>

        {/* Ce que l'usine fait, et comment */}
        <section className="space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-[#002B5B] tracking-tight">
              {t("Ce que l’usine fait, et comment", "What the plant does, and how")}
            </h2>
            <p className="text-[#4B5563] mt-2 text-pretty">
              {t("Quatre faits, chacun vérifiable au catalogue, au devis ou sur la facture.", "Four facts, each verifiable in the catalogue, the quote or the invoice.")}{" "}
              <Link href={`/${lang}/entreprise/pourquoi-nous-choisir`} className="font-bold text-[#002B5B] underline underline-offset-4">
                {t("Le détail, et où le vérifier", "The detail, and where to check it")}
              </Link>
            </p>
          </div>

          <ul className="grid md:grid-cols-2 gap-6">
            {faits.map((f) => (
              <li key={f.titre} className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-[#002B5B]/10 border border-[#002B5B]/15 flex items-center justify-center mb-5">
                  <f.Icone className="w-7 h-7 text-[#002B5B]" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-[#002B5B] mb-2 text-balance">{f.titre}</h3>
                <p className="text-[#374151] text-sm leading-relaxed text-pretty">{f.description}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Qui repond au telephone */}
        <section className="bg-white rounded-2xl p-8 sm:p-12 border border-gray-100 shadow-lg space-y-8">
          <div>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-[#002B5B] tracking-tight">
              {t("Qui vous répond", "Who answers you")}
            </h2>
            <p className="text-[#4B5563] text-sm mt-1">
              {t(`${ENTREPRISE_INFO.horaires}, à l’usine ou par téléphone.`, "Mon–Sat, 7am–6pm, at the plant or by phone.")}
            </p>
          </div>

          <ul className="grid md:grid-cols-2 gap-8">
            {dirigeants.map((d) => (
              <li
                key={d.nom}
                className={
                  d.sombre
                    ? "bg-[#002B5B] rounded-2xl p-8 text-white shadow-xl"
                    : "bg-[#F5F5F0] rounded-2xl p-8 border-2 border-gray-200 text-[#002B5B]"
                }
              >
                <div className="flex items-start gap-5">
                  <div
                    className={`w-16 h-16 rounded-2xl font-black text-2xl flex items-center justify-center flex-shrink-0 ${
                      d.sombre ? "bg-[#FFD700]/20 border border-[#FFD700]/40 text-[#FFD700]" : "bg-[#002B5B]/10 border border-[#002B5B]/20 text-[#002B5B]"
                    }`}
                    aria-hidden="true"
                  >
                    {d.initiales}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black leading-tight">{d.nom}</h3>
                    <div className={`text-xs font-black uppercase tracking-widest mt-1 mb-4 ${d.sombre ? "text-[#FFD700]" : "text-[#4B5563]"}`}>
                      {d.role}
                    </div>
                    <p className={`text-sm leading-relaxed mb-6 text-pretty ${d.sombre ? "text-white/75" : "text-[#374151]"}`}>{d.description}</p>
                    <div className="flex flex-wrap gap-2.5">
                      <a
                        href={`https://wa.me/${numero(d.tel).replace("+", "")}?text=${messageWhatsApp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 bg-[#25D366] hover:bg-[#1FBE5B] text-[#07162B] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors motion-reduce:transition-none"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" /> WhatsApp
                      </a>
                      <a
                        href={`tel:${numero(d.tel)}`}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-colors motion-reduce:transition-none ${
                          d.sombre ? "bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B]" : "bg-[#002B5B] hover:bg-[#003d80] text-white"
                        }`}
                      >
                        <Phone className="w-4 h-4" aria-hidden="true" /> <span className="chiffre">{affiche(d.tel)}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* L'usine : adresse, horaires, devis */}
        <section className="bg-[#002B5B] rounded-2xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h2 className="text-balance text-3xl font-black text-white">
                {t("Venir à l’usine", "Visit the plant")}
              </h2>
              <p className="text-white/75 text-sm leading-relaxed text-pretty">
                {t(
                  "L’usine du Quartier Commerce reçoit les entreprises, les maîtres d’ouvrage et les particuliers du lundi au samedi, pour un devis, une commande ou un retrait avec votre camion.",
                  "The Commerce district plant welcomes companies, project owners and private customers Monday to Saturday, for a quote, an order or a pickup with your own truck.",
                )}
              </p>
              <address className="not-italic pt-2 text-sm text-white/90 space-y-1">
                <div className="flex gap-2 py-2">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>{ENTREPRISE_INFO.adresseLigne}</strong>, {ENTREPRISE_INFO.boitePostale}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="chiffre">
                    <a href={`tel:${numero(TEL_DG)}`} className="inline-flex min-h-[44px] items-center font-bold hover:underline">{TEL_DG}</a> /{" "}
                    <a href={`tel:${numero(TEL_COMMERCIAL)}`} className="inline-flex min-h-[44px] items-center font-bold hover:underline">{TEL_COMMERCIAL}</a>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <a href={`mailto:${ENTREPRISE_INFO.emailOfficiel}`} className="inline-flex min-h-[44px] items-center text-[#FFD700] underline underline-offset-4 break-all">
                    {ENTREPRISE_INFO.emailOfficiel}
                  </a>
                </div>
                <div className="flex gap-2 py-2">
                  <Clock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span className="chiffre">{isEn ? "Mon–Sat: 7am–6pm" : ENTREPRISE_INFO.horaires}</span>
                </div>
              </address>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 space-y-4">
              <div className="text-lg font-bold text-white">{t("Besoin d’un devis ?", "Need a quote?")}</div>
              <p className="text-white/75 text-sm text-pretty">
                {t(
                  "Le formulaire en ligne chiffre vos agglos, hourdis et pavés au prix catalogue, transport compris selon la zone. L’usine confirme le prix et le délai.",
                  "The online form prices your blocks, floor blocks and pavers at the catalogue price, transport included by zone. The plant confirms the price and lead time.",
                )}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  href={`/${lang}/devis`}
                  className="flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] py-3 px-5 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none"
                >
                  <Calculator className="w-4 h-4" aria-hidden="true" />
                  <span>{t("Composer le devis", "Build the quote")}</span>
                </Link>
                <Link
                  href={`/${lang}/contact`}
                  className="flex-1 inline-flex min-h-[48px] items-center justify-center gap-2 border border-white/40 hover:bg-white/10 text-white py-3 px-5 rounded-xl font-bold text-sm transition-colors motion-reduce:transition-none"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{t("Écrire à l’usine", "Write to the plant")}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
