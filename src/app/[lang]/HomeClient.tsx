"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { ArrowRight, Check, Download, FileSpreadsheet, MessageCircle, Phone } from "lucide-react";
import { AGGLOS_CATALOGUE } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE, PRIX_HOURDIS } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE, PRIX_PAVES } from "@/lib/catalogue-paves";
import { ZONES } from "@/lib/zones-data";
import ENTREPRISE_INFO from "@/lib/entreprise-info";
import DefileFormats from "@/components/DefileFormats";
import Inclinable from "@/components/Inclinable";
import CarteLivraisonCI from "@/components/CarteLivraisonCI";

// ─── Types ────────────────────────────────────────────────────────────────────

interface HomePageProps {
  lang: Locale;
  dict: Dictionary["home"];
}

// ─── Donnees de la page ───────────────────────────────────────────────────────

// La cour de l'usine, sous le voile de nuit. `hero-bg.jpg` est une image de
// synthese (choix de l'utilisateur, 9 dec 2026) : la photo reelle du lieu,
// `produits/photos-site/bloc-10.jpg`, ne montrait qu'un agglo au sol.
const PHOTO_COUR = "/images/hero-bg.jpg";

const TEL_LIEN = `tel:${ENTREPRISE_INFO.telephone1.replace(/\s/g, "")}`;
const WHATSAPP_LIEN =
  "https://wa.me/2250707621799?text=Bonjour%202CGC%2C%20je%20souhaite%20obtenir%20un%20devis";

// Trois familles, trois photos du catalogue, et pour chacune ce que le
// catalogue sait : les formats et le prix d'entree, lus dans les modules
// pour qu'un prix change ici en meme temps qu'au catalogue et au devis.
const PRODUITS_VISUELS = [
  {
    cat: "agglos",
    src: "/images/produits-detoures/agglo-27.webp",
    cadre: "detoure" as const,
    spec: "10 · 12 · 15 · 20 cm",
    prixMin: Math.min(...AGGLOS_CATALOGUE.map((a) => a.prix)),
  },
  {
    cat: "hourdis",
    src: "/images/produits/page_1_img_15.jpeg",
    cadre: "fond-blanc" as const,
    spec: "12 · 15 · 16 · 20 cm",
    prixMin: PRIX_HOURDIS.min,
  },
  {
    cat: "paves",
    src: "/images/produits/page_3_img_3.jpeg",
    cadre: "plein" as const,
    spec: "Z-7 · Z-13 · Z-14 · Z-6-s",
    prixMin: PRIX_PAVES.nonColore,
  },
];

// ─── Composant client ─────────────────────────────────────────────────────────

export default function HomeClient({ lang, dict }: HomePageProps) {
  const heroRef = useRef<HTMLElement>(null);
  const heroFondRef = useRef<HTMLDivElement>(null);

  // Projecteur de chantier or au pointeur + parallaxe douce au défilement dans le hero.
  useEffect(() => {
    const hero = heroRef.current;
    const fond = heroFondRef.current;
    if (!hero || !fond) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const majParallaxe = () => {
      raf = 0;
      const y = Math.min(window.scrollY, hero.offsetHeight);
      fond.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) scale(1.06)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(majParallaxe);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty("--mx", `${x.toFixed(1)}%`);
      hero.style.setProperty("--my", `${y.toFixed(1)}%`);
    };

    majParallaxe();
    window.addEventListener("scroll", onScroll, { passive: true });
    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      hero.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const ENGAGEMENTS_HREFS = [
    `/${lang}/entreprise/pourquoi-nous-choisir`,
    `/${lang}/catalogue`,
    `/${lang}/devis`,
  ];
  const OUTILS_HREFS = [`/${lang}/calculateurs/blocs-m2`, `/${lang}/calculateurs/temps-chantier`];

  return (
    // Pas d'`overflow-x-hidden` ici : un ancetre qui coupe le debordement
    // devient le conteneur de defilement des elements colles, et la section
    // du mur ne collerait plus. Le html et le body coupent deja en largeur.
    <main className="min-h-screen bg-[#F5F5F0]">
      {/* ========== HERO : LA COUR, A L'HEURE BLEUE ========== */}
      <section
        ref={heroRef}
        className="grain hero-projecteur relative flex min-h-[92svh] items-center overflow-hidden bg-[#07162B] px-4 pb-16 pt-28 text-white md:px-6 md:pb-24 md:pt-32"
      >
        <div
          ref={heroFondRef}
          className="hero-fond absolute inset-0 will-change-transform"
          aria-hidden="true"
        >
          {/* Image reelle plutot que fond CSS : prechargee, servie en WebP a la largeur de l'ecran. */}
          <Image
            src={PHOTO_COUR}
            alt=""
            fill
            preload
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: "center 62%" }}
          />
        </div>
        {/* Le voile de nuit : opaque en haut, la cour reparait vers le bas. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#07162B_0%,rgba(7,22,43,0.88)_45%,rgba(7,22,43,0.6)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07162B]/90 via-[#07162B]/45 to-transparent" />
        {/* Lumière or douce de projecteur de chantier suivant le curseur */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-80 transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(620px circle at var(--mx, 68%) var(--my, 38%), rgba(255, 215, 0, 0.13), transparent 65%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="max-w-3xl">
            <h1 className="text-balance text-4xl font-black leading-[1.04] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              {dict.heroH1Line1}
              <span className="mt-1 block text-[#FFD700]">{dict.heroH1Line2}</span>
            </h1>

            <p className="mt-5 text-lg font-semibold text-white/85 sm:text-xl md:text-2xl">
              {dict.heroH1Line3}
            </p>

            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base md:text-lg">
              {dict.heroDesc}
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={`/${lang}/devis`}
                className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-brand-gold px-6 py-3.5 text-sm font-black text-[#002B5B] transition-shadow duration-300 hover:shadow-2xl hover:shadow-[#FFD700]/40 sm:text-base"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" />
                <span>{dict.heroCTA1}</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href={`/${lang}/catalogue`}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-white/25 px-5 py-3.5 text-sm font-bold text-white transition-colors duration-300 hover:border-white/60 hover:bg-white/10 sm:text-base"
              >
                <span>{dict.heroCTA2}</span>
              </Link>
            </div>

            {/* La reassurance : ce que l'on peut tenir, et le telephone. */}
            <p className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
              <span>{dict.heroReassurance}</span>
              <a
                href={TEL_LIEN}
                className="inline-flex min-h-[44px] items-center gap-2 font-mono font-bold text-white transition-colors hover:text-[#FFD700]"
              >
                <Phone className="h-4 w-4 text-[#FFD700]" />
                <span className="tabulaire">{ENTREPRISE_INFO.telephone1}</span>
              </a>
            </p>
          </div>
        </div>

        <a href="#nos-formats" className="indice-defiler hidden lg:flex">
          {dict.heroScrollLabel}
        </a>
      </section>

      {/* ========== LES FORMATS, EN VOLUME ========== */}
      <DefileFormats lang={lang} labels={dict.formats} />

      {/* ========== BANDEAU DE RÉASSURANCE FACTUELLE & CHIFFRÉE ========== */}
      <section
        aria-label={lang === "en" ? "2CGC key figures" : "Repères 2CGC"}
        className="border-y border-white/10 bg-[#001D3D] px-4 py-8 text-white md:px-6"
      >
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-6 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
          <div className="lg:px-6 first:lg:pl-0">
            <dt className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
              {lang === "en" ? "Established" : "Immatriculée"}
            </dt>
            <dd className="mt-1 font-mono text-2xl font-black text-[#FFD700] sm:text-3xl">
              {lang === "en" ? "Since 2013" : "Depuis 2013"}
            </dd>
            <dd className="mt-1 text-xs text-white/65">RCCM CI DAL 2013 B. 20779</dd>
          </div>
          <div className="lg:px-6">
            <dt className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
              {lang === "en" ? "Catalogue" : "Gamme usine"}
            </dt>
            <dd className="mt-1 font-mono text-2xl font-black text-[#FFD700] sm:text-3xl">
              {AGGLOS_CATALOGUE.length + HOURDIS_CATALOGUE.length + PAVES_CATALOGUE.length}{" "}
              {lang === "en" ? "refs" : "références"}
            </dd>
            <dd className="mt-1 text-xs text-white/65">
              {AGGLOS_CATALOGUE.length} {lang === "en" ? "blocks" : "agglos"} · {HOURDIS_CATALOGUE.length} hourdis ·{" "}
              {PAVES_CATALOGUE.length} {lang === "en" ? "pavers" : "pavés"}
            </dd>
          </div>
          <div className="lg:px-6">
            <dt className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
              {lang === "en" ? "Coverage" : "Réseau routier"}
            </dt>
            <dd className="mt-1 font-mono text-2xl font-black text-[#FFD700] sm:text-3xl">
              {ZONES.length} {lang === "en" ? "cities" : "villes"}
            </dd>
            <dd className="mt-1 text-xs text-white/65">
              {lang === "en" ? "Served across Côte d'Ivoire" : "Desservies en Côte d'Ivoire"}
            </dd>
          </div>
          <div className="lg:px-6">
            <dt className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
              {lang === "en" ? "Logistics" : "Livraison"}
            </dt>
            <dd className="mt-1 font-mono text-2xl font-black text-[#FFD700] sm:text-3xl">
              {lang === "en" ? "15 t truck" : "Camion 15 t"}
            </dd>
            <dd className="mt-1 text-xs text-white/65">
              {lang === "en" ? "Site unloading or Daloa pickup" : "Chantier ou retrait usine Daloa"}
            </dd>
          </div>
        </dl>
      </section>

      {/* ========== POURQUOI 2CGC : TROIS RAISONS QUE L'ON PEUT TENIR ========== */}
      <section className="bg-[#F5F5F0] px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto max-w-7xl">
          <h2
            className="max-w-3xl text-balance text-3xl font-black tracking-tight text-[#002B5B] sm:text-4xl md:text-5xl"
            data-reveal="titre"
          >
            {dict.engagementsTitle}
          </h2>

          <dl
            className="mt-12 grid gap-10 border-t border-[#002B5B]/15 pt-10 md:grid-cols-3 md:gap-8"
            data-reveal-groupe
          >
            {dict.engagements.map((item, i) => (
              <div key={i} data-reveal className="flex flex-col">
                <dt className="text-xl font-black text-[#002B5B]">{item.title}</dt>
                <dd className="mt-3 flex-1 text-sm leading-relaxed text-[#4B5563] sm:text-base">
                  {item.desc}
                </dd>
                <dd className="mt-5">
                  <Link
                    href={ENGAGEMENTS_HREFS[i]}
                    className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#002B5B] underline-offset-4 transition-colors hover:text-[#D97706] hover:underline"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ========== PRODUITS PHARES ========== */}
      <section className="bg-white px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto max-w-7xl">
          <div
            className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
            data-reveal="titre"
          >
            <h2 className="text-3xl font-black tracking-tight text-[#002B5B] sm:text-4xl md:text-5xl">
              {dict.produitsTitle}
            </h2>
            <Link
              href={`/${lang}/catalogue`}
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#002B5B] transition-colors hover:text-[#D97706]"
            >
              <span>{dict.voirCatalogue}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8" data-reveal-groupe>
            {dict.produits.map((p, i) => {
              const v = PRODUITS_VISUELS[i];
              return (
                <Inclinable key={i} reveal="poser" className="h-full">
                  <Link
                    href={`/${lang}/catalogue?cat=${v.cat}`}
                    className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[#002B5B]/10"
                  >
                    <span className="reflet" aria-hidden="true" />
                    <div
                      className={`relative h-56 overflow-hidden ${v.cadre === "plein" ? "bg-slate-50" : "bg-white"}`}
                    >
                      <Image
                        src={v.src}
                        alt={p.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className={
                          v.cadre === "plein"
                            ? "object-cover transition-transform duration-700 group-hover:scale-105"
                            : v.cadre === "detoure"
                              ? "object-contain p-8 drop-shadow-[0_10px_12px_rgba(0,10,30,0.18)] transition-transform duration-700 group-hover:scale-[1.04]"
                              : "object-contain p-6 transition-transform duration-700 group-hover:scale-105"
                        }
                      />
                      <span className="absolute bottom-3 right-3 rounded-md bg-[#001D3D]/85 px-2.5 py-1 font-mono text-[11px] text-white">
                        {v.spec}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="text-lg font-black text-[#002B5B]">{p.title}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B5563]">{p.desc}</p>

                      <div className="mt-5 flex items-end justify-between gap-4 border-t border-[#E2E8F0] pt-4">
                        <div>
                          <div className="text-xs uppercase tracking-wider text-[#4B5563]">
                            {dict.aPartirDe}
                          </div>
                          <div className="chiffre text-2xl font-black text-[#002B5B]">
                            {v.prixMin.toLocaleString(lang === "en" ? "en-US" : "fr-FR")}
                          </div>
                          <div className="text-xs text-[#4B5563]">{p.unite}</div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#002B5B]">
                          <span>{dict.voirProduits}</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Inclinable>
              );
            })}
          </div>

          {/* Le catalogue PDF, en un geste */}
          <div
            className="grain mt-12 flex flex-col gap-6 rounded-2xl border border-white/10 bg-[#001D3D] p-6 text-white sm:p-8 md:flex-row md:items-center md:justify-between"
            data-reveal="poser"
          >
            <div>
              <h3 className="text-xl font-black leading-tight sm:text-2xl">{dict.cataloguePdfTitle}</h3>
              <p className="mt-1.5 max-w-xl text-sm text-white/75">{dict.cataloguePdfDesc}</p>
            </div>
            <a
              href="/catalogue-produits-2cgc.pdf"
              download="Catalogue-2CGC-Produits.pdf"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-gold px-6 py-3 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-shadow hover:shadow-lg hover:shadow-[#FFD700]/30"
            >
              <Download className="h-4 w-4" />
              <span>{dict.telechargerPdf}</span>
            </a>
          </div>
        </div>
      </section>

      {/* ========== CALCULATEURS DE CHANTIER ========== */}
      <section className="bg-[#F5F5F0] px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl" data-reveal="titre">
            <h2 className="text-balance text-3xl font-black tracking-tight text-[#002B5B] sm:text-4xl md:text-5xl">
              {dict.calcTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] sm:text-base">{dict.calcDesc}</p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 md:gap-8" data-reveal-groupe>
            {dict.outils.map((tool, i) => (
              <Link
                key={i}
                href={OUTILS_HREFS[i]}
                data-reveal
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[#002B5B]/10 md:p-10"
              >
                <div>
                  <h3 className="text-xl font-black text-[#002B5B]">{tool.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4B5563] sm:text-base">{tool.desc}</p>
                </div>
                <span className="mt-7 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl bg-[#002B5B] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors group-hover:bg-[#FFD700] group-hover:text-[#002B5B]">
                  <span>{tool.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ========== ESPACE CLIENT ========== */}
      <section className="grain bg-[#002B5B] px-4 py-20 text-white md:px-6 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-20">
          <div data-reveal>
            <h2 className="text-balance text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
              {dict.b2bTitle}
            </h2>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">{dict.b2bDesc}</p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/inscription"
                className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-brand-gold px-7 py-3.5 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-shadow duration-300 hover:shadow-2xl hover:shadow-[#FFD700]/40"
              >
                <span>{dict.b2bCTA}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/connexion?mode=client"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-white/25 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-white/60 hover:bg-white/10"
              >
                {dict.b2bConnexion}
              </Link>
            </div>
          </div>

          <ul className="divide-y divide-white/15 border-y border-white/15" data-reveal="poser">
            {dict.b2bFeatures.map((item, i) => (
              <li key={i} className="flex items-start gap-4 py-5">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#FFD700]" aria-hidden="true" />
                <span className="text-sm text-white/90 sm:text-base">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ========== VILLES DESSERVIES ========== */}
      <section id="zones" className="border-t border-[#E2E8F0] bg-[#F5F5F0] px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl" data-reveal="titre">
            <h2 className="text-balance text-3xl font-black tracking-tight text-[#002B5B] sm:text-4xl md:text-5xl">
              {dict.zonesTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] sm:text-base">{dict.zonesDesc}</p>
          </div>

          <CarteLivraisonCI lang={lang} siegeLabel={dict.zonesSiege} />

          <Link
            href={`/${lang}/zones`}
            className="group mt-8 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#002B5B] underline-offset-4 transition-colors hover:text-[#D97706] hover:underline"
          >
            <span>{dict.zonesToutes}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ========== CTA FINAL ========== */}
      <section className="bg-[#F5F5F0] px-4 py-20 md:px-6 md:py-28">
        <div className="mx-auto max-w-4xl">
          <div
            className="grain relative overflow-hidden rounded-2xl border border-white/10 bg-[#001D3D] p-10 text-center text-white md:p-16"
            data-reveal="poser"
          >
            <h2 className="text-balance text-3xl font-black tracking-tight md:text-5xl">{dict.ctaTitle}</h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
              {dict.ctaDesc}
            </p>

            <div className="mt-10 flex flex-col justify-center gap-3.5 sm:flex-row">
              <Link
                href={`/${lang}/devis`}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-brand-gold px-8 py-4 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-shadow duration-300 hover:shadow-2xl hover:shadow-[#FFD700]/40"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>{dict.ctaDevis}</span>
              </Link>

              <a
                href={WHATSAPP_LIEN}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-6 py-4 text-xs font-black uppercase tracking-wider text-[#07162B] transition-colors duration-300 hover:bg-[#20bd5a]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{dict.ctaWhatsApp}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
