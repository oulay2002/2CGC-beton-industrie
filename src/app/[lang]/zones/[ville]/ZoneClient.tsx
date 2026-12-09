"use client";

import Link from "next/link";
import {
  MapPin,
  Truck,
  Clock,
  ArrowRight,
  Phone,
  MessageCircle,
  Compass,
  ExternalLink,
  Mail,
} from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { type ZoneData, ZONES, livraisonDeZone, phraseTransport } from "@/lib/zones-data";
import { LIVRAISONS } from "@/lib/livraisons";
import { AGGLOS_CATALOGUE } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE, PRIX_HOURDIS } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE, PRIX_PAVES } from "@/lib/catalogue-paves";
import Breadcrumb from "@/components/Breadcrumb";

interface ZoneClientProps {
  zone: ZoneData;
  lang: Locale;
}

const TELEPHONE = "07 07 62 17 99";
const TELEPHONE_LIEN = "tel:+2250707621799";
const WHATSAPP = "2250707621799";

const PRIX_AGGLOS = {
  min: Math.min(...AGGLOS_CATALOGUE.map((a) => a.prix)),
  max: Math.max(...AGGLOS_CATALOGUE.map((a) => a.prix)),
};

export default function ZoneClient({ zone, lang }: ZoneClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);
  const fcfa = (n: number) => n.toLocaleString(isEn ? "en-US" : "fr-FR");

  const livraison = livraisonDeZone(zone);
  const siege = zone.distanceFromDaloa === 0;
  const offert = livraison !== null && livraison.tarifParCamion === 0;
  const surDevis = livraison === null;
  const transport = phraseTransport(zone);

  // Le devis s'ouvre avec la zone de la ville deja cochee.
  const lienDevis = (categorie?: string) => {
    const p = new URLSearchParams();
    if (categorie) p.set("categorie", categorie);
    if (livraison) p.set("livraison", livraison.id);
    const q = p.toString();
    return `/${lang}/devis${q ? `?${q}` : ""}`;
  };

  const messageWhatsApp = `Bonjour 2CGC, je souhaite un devis pour des agglos, hourdis ou pavés livrés à ${zone.name}.`;

  // Les trois familles du catalogue, avec leurs vraies photos et leurs vrais prix.
  const familles = [
    {
      id: "agglos",
      nom: t("Agglos", "Blocks"),
      detail: t(
        `${AGGLOS_CATALOGUE.length} références : pleins, creux et double alvéoles, du 10 au 20.`,
        `${AGGLOS_CATALOGUE.length} references: solid, hollow and double-cavity, 10 to 20 cm.`,
      ),
      prix: { min: PRIX_AGGLOS.min, max: PRIX_AGGLOS.max },
      unite: t("l’unité", "each"),
      image: AGGLOS_CATALOGUE[0].image,
      alt: AGGLOS_CATALOGUE[0].nom,
    },
    {
      id: "hourdis",
      nom: t("Hourdis", "Floor blocks"),
      detail: t(
        `${HOURDIS_CATALOGUE.length} références : français et américains, de 12 à 20 cm d’épaisseur.`,
        `${HOURDIS_CATALOGUE.length} references: French and American, 12 to 20 cm thick.`,
      ),
      prix: { min: PRIX_HOURDIS.min, max: PRIX_HOURDIS.max },
      unite: t("l’unité", "each"),
      image: HOURDIS_CATALOGUE[0].image,
      alt: isEn ? HOURDIS_CATALOGUE[0].nomEn : HOURDIS_CATALOGUE[0].nom,
    },
    {
      id: "paves",
      nom: t("Pavés", "Pavers"),
      detail: t(
        `${PAVES_CATALOGUE.length} formes autobloquantes, colorées ou non, en 6 et 8 cm.`,
        `${PAVES_CATALOGUE.length} interlocking shapes, coloured or plain, 6 and 8 cm.`,
      ),
      prix: { min: PRIX_PAVES.nonColore, max: PRIX_PAVES.colore },
      unite: t("le m²", "per m²"),
      image: PAVES_CATALOGUE[0].image,
      alt: isEn ? PAVES_CATALOGUE[0].nomEn : PAVES_CATALOGUE[0].nom,
    },
  ];

  // Les autres villes, groupees par tarif de camion : le visiteur voit d'un
  // coup d'oeil ce que coute la ville voisine.
  const groupes = [
    ...LIVRAISONS.filter((l) => !l.retrait).map((l) => ({
      id: l.id,
      titre:
        l.tarifParCamion === 0
          ? t("Livraison offerte", "Free delivery")
          : t(`${fcfa(l.tarifParCamion)} FCFA par camion`, `${fcfa(l.tarifParCamion)} FCFA per truck`),
      villes: ZONES.filter((z) => z.livraisonId === l.id && z.slug !== zone.slug),
    })),
    {
      id: "sur_devis",
      titre: t("Transport sur devis", "Transport on quote"),
      villes: ZONES.filter((z) => z.livraisonId === null && z.slug !== zone.slug),
    },
  ].filter((g) => g.villes.length > 0);

  const carteUrl = `https://www.openstreetmap.org/?mlat=${zone.lat}&mlon=${zone.lng}#map=12/${zone.lat}/${zone.lng}`;

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      <Breadcrumb
        lang={lang}
        items={[
          { label: t("Zones de livraison", "Delivery zones"), href: `/${lang}#zones` },
          { label: zone.name },
        ]}
      />

      {/* Hero : la ville, la distance, le prix du camion */}
      <section className="bg-brand-gradient text-white pt-10 sm:pt-14 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-[#FFD700]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto relative z-10">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black mb-5 tracking-tight leading-tight text-balance">
            {zone.heroTitle[lang]}
          </h1>

          <p className="text-white/85 text-base sm:text-xl max-w-2xl leading-relaxed mb-8">
            <span className="font-bold text-[#FFD700]">{zone.region}</span>
            <span className="text-white/50"> · </span>
            {siege ? (
              t("Usine du Quartier Commerce", "Plant in the Commerce district")
            ) : (
              <>
                <span className="chiffre">{zone.distanceFromDaloa} km</span>
                {t(" de l’usine de Daloa", " from the Daloa plant")}
              </>
            )}
            <span className="text-white/50"> · </span>
            {transport[lang]}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href={lienDevis()}
              className="inline-flex min-h-[48px] items-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-6 py-3 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none shadow-lg"
            >
              <span>{t(`Devis livré à ${zone.name}`, `Quote delivered to ${zone.name}`)}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <a
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(messageWhatsApp)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 bg-[#25D366] hover:bg-[#1FBE5B] text-[#07162B] px-5 py-3 rounded-xl font-bold text-sm transition-colors motion-reduce:transition-none shadow-md"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href={TELEPHONE_LIEN}
              className="inline-flex min-h-[48px] items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white px-4 py-3 rounded-xl font-semibold text-sm transition-colors motion-reduce:transition-none"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span className="chiffre">{TELEPHONE}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Distance, transport, delai : trois faits, pas un de plus */}
      <section className="max-w-5xl mx-auto px-4 -mt-10 relative z-20" aria-label={t("Livraison en bref", "Delivery at a glance")}>
        <dl className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="bg-white rounded-2xl p-3 sm:p-5 shadow-lg border border-gray-100 flex flex-col justify-between gap-3">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-[#002B5B]/10 text-[#002B5B] items-center justify-center">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <dd className={`text-lg sm:text-2xl font-black text-[#002B5B] leading-tight ${siege ? "" : "chiffre"}`}>
                {siege ? t("Usine", "Plant") : `${zone.distanceFromDaloa} km`}
              </dd>
              <dt className="text-xs text-[#4B5563] font-medium mt-1">
                {siege ? t("Quartier Commerce, Daloa", "Commerce district, Daloa") : t("depuis l’usine de Daloa", "from the Daloa plant")}
              </dt>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3 sm:p-5 shadow-lg border border-gray-100 flex flex-col justify-between gap-3">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-[#002B5B]/10 text-[#002B5B] items-center justify-center">
              <Truck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <dd className={`text-lg sm:text-2xl font-black text-[#002B5B] leading-tight ${livraison && !offert ? "chiffre" : ""}`}>
                {surDevis
                  ? t("Sur devis", "On quote")
                  : offert
                    ? t("Offert", "Free")
                    : fcfa(livraison.tarifParCamion)}
              </dd>
              <dt className="text-xs text-[#4B5563] font-medium mt-1">
                {surDevis
                  ? t("Transport chiffré par l’usine", "Transport priced by the plant")
                  : offert
                    ? t("Livraison en ville et périphérie", "Delivery in town and outskirts")
                    : t("FCFA par camion de 15 t", "FCFA per 15 t truck")}
              </dt>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3 sm:p-5 shadow-lg border border-gray-100 flex flex-col justify-between gap-3">
            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-[#002B5B]/10 text-[#002B5B] items-center justify-center">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <dd className="text-lg sm:text-2xl font-black text-[#002B5B] leading-tight">
                {t("Au devis", "On quote")}
              </dd>
              <dt className="text-xs text-[#4B5563] font-medium mt-1">
                {t("Délai confirmé par l’usine", "Lead time confirmed by the plant")}
              </dt>
            </div>
          </div>
        </dl>
      </section>

      {/* Ce que l'usine livre ici, et comment */}
      <section className="max-w-5xl mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-black text-[#002B5B] leading-tight text-balance">
              {siege
                ? t("L’usine, la livraison offerte et le retrait", "The plant, free delivery and pickup")
                : t(`Livrer un chantier à ${zone.name}`, `Supplying a site in ${zone.name}`)}
            </h2>
            <p className="text-[#374151] text-sm sm:text-base leading-relaxed text-pretty">
              {zone.localContent[lang]}
            </p>
            <Link
              href={`/${lang}/catalogue`}
              className="inline-flex min-h-[44px] items-center gap-2 text-[#002B5B] font-bold text-sm hover:underline underline-offset-4"
            >
              <span>{t("Voir le catalogue et les prix", "See the catalogue and prices")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Carte OpenStreetMap : la seule origine de cadre que la CSP autorise.
              Hors tabulation (tabIndex -1) : le clavier ne s'y enferme plus, et
              le lien dessous ouvre la meme carte en pleine page. */}
          <div>
            <div className="rounded-2xl overflow-hidden border border-gray-200 h-64 sm:h-80 bg-gray-100">
              <iframe
                title={t(`Carte de ${zone.name}`, `Map of ${zone.name}`)}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                tabIndex={-1}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${(zone.lng - 0.12).toFixed(4)}%2C${(zone.lat - 0.08).toFixed(4)}%2C${(zone.lng + 0.12).toFixed(4)}%2C${(zone.lat + 0.08).toFixed(4)}&layer=mapnik&marker=${zone.lat}%2C${zone.lng}`}
              />
            </div>
            <a
              href={carteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 mt-1 text-sm font-medium text-[#4B5563] hover:text-[#002B5B]"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>{t(`${zone.name} sur OpenStreetMap`, `${zone.name} on OpenStreetMap`)}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Les trois familles du catalogue, prix et photos de l'usine */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-black text-[#002B5B] text-balance">
            {t(`Ce que l’usine livre à ${zone.name}`, `What the plant delivers to ${zone.name}`)}
          </h2>
          <p className="text-sm text-[#4B5563] mt-2">
            {t(
              "Prix hors taxes relevés au catalogue de l’usine. Le devis ajoute le transport par camion de 15 t.",
              "Prices before tax from the plant’s catalogue. The quote adds transport per 15 t truck.",
            )}
          </p>
        </div>

        <ul className="grid sm:grid-cols-3 gap-4">
          {familles.map((f) => (
            <li
              key={f.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#EEF1F5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={f.image}
                  alt={f.alt}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex flex-col flex-1 gap-2">
                <h3 className="font-black text-lg text-[#002B5B]">{f.nom}</h3>
                <p className="text-sm text-[#4B5563] leading-relaxed">{f.detail}</p>
                <p className="text-sm text-[#002B5B] mt-auto pt-2">
                  <span className="chiffre font-bold">
                    {fcfa(f.prix.min)} – {fcfa(f.prix.max)} FCFA
                  </span>{" "}
                  <span className="text-[#4B5563]">{f.unite}</span>
                </p>
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  <Link
                    href={lienDevis(f.id)}
                    className="inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-[#002B5B] hover:underline underline-offset-4"
                  >
                    <span>{t("Composer le devis", "Build the quote")}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/${lang}/catalogue?cat=${f.id}`}
                    className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#4B5563] hover:text-[#002B5B]"
                  >
                    {t("Catalogue", "Catalogue")}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Les autres villes, groupees par prix du camion */}
      <section className="bg-white border-y border-gray-200 py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-black text-[#002B5B] text-balance">
            {t("Les autres villes livrées depuis Daloa", "Other towns delivered from Daloa")}
          </h2>
          <p className="text-sm text-[#4B5563] mt-1 mb-8 text-pretty">
            {t(
              "Du Haut-Sassandra au Grand Ouest, et jusqu’à Abidjan et San Pedro. Le transport se compte par camion de 15 t.",
              "From Haut-Sassandra to the Far West, and on to Abidjan and San Pedro. Transport is counted per 15 t truck.",
            )}
          </p>

          <div className="space-y-6">
            {groupes.map((g) => (
              <div key={g.id}>
                <h3 className="chiffre text-xs font-bold uppercase tracking-wider text-[#4B5563] mb-2">{g.titre}</h3>
                <ul className="flex flex-wrap gap-2">
                  {g.villes.map((z) => (
                    <li key={z.slug}>
                      <Link
                        href={`/${lang}/zones/${z.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-2 px-3.5 rounded-xl border border-gray-200 text-sm font-bold text-[#002B5B] hover:border-[#002B5B]/40 hover:bg-[#002B5B]/5 transition-colors motion-reduce:transition-none"
                      >
                        <span>{z.name}</span>
                        <span className="chiffre text-xs font-medium text-[#4B5563]">
                          {z.distanceFromDaloa === 0 ? t("usine", "plant") : `${z.distanceFromDaloa} km`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Appel final : le prix du camion, dit une fois de plus, puis le devis */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <div className="bg-[#002B5B] rounded-2xl p-8 sm:p-12 text-white shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-black text-balance">
              {t(`Votre devis pour ${zone.name}`, `Your quote for ${zone.name}`)}
            </h2>
            <p className="text-white/80 text-sm sm:text-base leading-relaxed text-pretty">
              {siege
                ? t(
                    "Livraison offerte à Daloa et dans sa périphérie, déchargement sur chantier compris, ou retrait à l’usine du Quartier Commerce avec votre propre camion. L’usine confirme le délai dans sa réponse.",
                    "Free delivery in Daloa and its outskirts, unloading on site included, or pickup at the Commerce district plant with your own truck. The plant confirms the lead time in its reply.",
                  )
                : surDevis
                  ? t(
                      `${zone.name} est hors de la grille de transport affichée. Décrivez votre chantier dans le formulaire ou appelez le ${TELEPHONE} : l’usine chiffre le camion et confirme le délai.`,
                      `${zone.name} is outside the published transport grid. Describe your site in the form or call ${TELEPHONE}: the plant prices the truck and confirms the lead time.`,
                    )
                  : (
                    <>
                      {t("Le transport vers ", "Transport to ")}
                      {zone.name}
                      {t(" est de ", " is ")}
                      <span className="chiffre font-bold text-white">{fcfa(livraison.tarifParCamion)} FCFA</span>
                      {t(
                        " par camion de 15 t, déchargement sur chantier compris. L’outil de devis compte les camions ; l’usine confirme le délai dans sa réponse.",
                        " per 15 t truck, unloading on site included. The quote tool counts the trucks; the plant confirms the lead time in its reply.",
                      )}
                    </>
                  )}
            </p>
          </div>

          <div className="flex flex-col gap-3 flex-shrink-0 w-full sm:w-auto">
            <Link
              href={lienDevis()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] px-8 py-3 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none shadow-lg"
            >
              <span>{t("Composer le devis", "Build the quote")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/${lang}/contact`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors motion-reduce:transition-none"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>{t("Écrire à l’usine", "Write to the plant")}</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
