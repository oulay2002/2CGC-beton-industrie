"use client";

// src/components/MurAuMetre.tsx — Dix agglos, un metre carre, au defilement.
//
// Sous le hero, la page se colle a l'ecran le temps de monter un pan de mur.
// On voit d'abord l'agglo seul, photographie, avec ses cotes. Puis, a mesure
// que le visiteur defile, les pieces se posent du bas vers le haut, a joints
// croises, et le compte avance : tant d'agglos, tant de metres carres. A la
// derniere piece, le chiffre est la : dix agglos font un metre carre.
//
// L'appareil vient de `mur-agglos`, le format du catalogue, le decoupage du
// defilement de `chantier-scroll` ; ce composant ne fait que les montrer.
// Sans script, ou si le visiteur a demande moins d'animation, le mur est
// livre monte, et les trois temps se lisent a la suite.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import { AGGLOS_3D } from "@/lib/catalogue-agglos";
import { monterLeMur } from "@/lib/mur-agglos";
import {
  avancement,
  chapitre as chapitreA,
  compte,
  ordreDePose,
  piecesPosees,
  type Chapitre,
} from "@/lib/chantier-scroll";
import type { Locale } from "@/lib/dictionaries";

// Le double alveoles de 20 : la photo la plus nette du catalogue, et le
// format porteur le plus demande.
const FORMAT = AGGLOS_3D.find((a) => a.id === "27") ?? AGGLOS_3D[0];
const PANNEAU = monterLeMur(FORMAT, 5, 2);
const ORDRE = ordreDePose(PANNEAU);
const RATIO = PANNEAU.largeurMm / PANNEAU.hauteurMm;
/** Hauteur de la section en fenetres : l'excedent est la course du defilement. */
const COURSE_VH = 280;
const CHAPITRES: Chapitre[] = ["bloc", "rangs", "metre"];

const MQ_REDUIT = "(prefers-reduced-motion: reduce)";
const abonnerReduit = (cb: () => void) => {
  const mq = window.matchMedia(MQ_REDUIT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const abonnerRien = () => () => {};

interface MurAuMetreProps {
  lang: Locale;
  labels: {
    titre: string;
    chapitres: { titre: string; texte: string }[];
    agglosPoses: string;
    m2Mur: string;
    ctaCalcul: string;
    ctaDevis: string;
    cotes: { longueur: string; hauteur: string; epaisseur: string };
    defiler: string;
    prixUnite: string;
  };
}

export default function MurAuMetre({ lang, labels }: MurAuMetreProps) {
  const section = useRef<HTMLElement>(null);
  // Au serveur et sans script, tout est pose et le dernier chapitre se lit.
  const [etat, setEtat] = useState<{ chap: Chapitre; posees: number }>({
    chap: "metre",
    posees: ORDRE.length,
  });

  const monte = useSyncExternalStore(abonnerRien, () => true, () => false);
  const reduit = useSyncExternalStore(
    abonnerReduit,
    () => window.matchMedia(MQ_REDUIT).matches,
    () => false,
  );
  const anime = monte && !reduit;

  useEffect(() => {
    if (!anime) return;
    const el = section.current;
    if (!el) return;

    let raf = 0;
    let dernier = { chap: "" as string, posees: -1 };
    const mesurer = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = avancement(r.top, r.height, window.innerHeight);
      el.style.setProperty("--p", p.toFixed(4));
      const chap = chapitreA(p);
      const posees = piecesPosees(p, ORDRE.length);
      if (chap !== dernier.chap || posees !== dernier.posees) {
        dernier = { chap, posees };
        setEtat({ chap, posees });
      }
    };
    const demander = () => {
      if (!raf) raf = requestAnimationFrame(mesurer);
    };
    demander();
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", demander);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", demander);
    };
  }, [anime]);

  const { chap, posees } = anime ? etat : { chap: "metre" as Chapitre, posees: ORDRE.length };
  const { agglos, m2 } = compte(PANNEAU, ORDRE.slice(0, posees));
  const langue = lang === "fr" ? "fr-FR" : "en-US";
  const nom = lang === "fr" ? FORMAT.nom : FORMAT.nomEn;
  const teinte = FORMAT.teinte;

  const chapitreActif = (c: Chapitre) => !anime || c === chap;

  return (
    <section
      ref={section}
      id="du-bloc-au-mur"
      aria-labelledby="mur-au-metre-titre"
      className={`mur-section ${anime ? "mur-anime" : "mur-statique"}`}
      style={anime ? { height: `${COURSE_VH}svh` } : undefined}
    >
      <div className="mur-scene grain">
        <h2 id="mur-au-metre-titre" className="sr-only">
          {labels.titre}
        </h2>

        <div className="mx-auto grid h-full w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-4 px-4 pt-24 pb-20 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:items-center lg:gap-16 lg:py-0">
          {/* ── Le texte : trois temps, un seul en place a la fois ── */}
          <div className="relative z-10">
            <div className={`mur-chapitres ${anime ? "" : "mur-chapitres-liste"}`}>
              {CHAPITRES.map((c, i) => {
                const texte = labels.chapitres[i];
                const actif = chapitreActif(c);
                return (
                  <div
                    key={c}
                    className={`mur-chapitre ${actif ? "actif" : ""}`}
                    aria-hidden={anime && !actif}
                  >
                    <p className="text-balance text-[1.75rem] font-black leading-[1.02] tracking-tight text-white sm:text-4xl md:text-5xl xl:text-6xl">
                      {texte.titre}
                    </p>
                    {c === "bloc" && (
                      <p className="mt-3 font-mono text-xs text-[#FFD700] sm:text-sm lg:mt-4 lg:text-base">
                        {nom} · {FORMAT.longueurMm} × {FORMAT.hauteurMm} × {FORMAT.epaisseurMm} mm ·{" "}
                        {FORMAT.poidsKg} kg · {FORMAT.prixFcfa.toLocaleString(langue)} {labels.prixUnite}
                      </p>
                    )}
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75 sm:text-base lg:mt-5">
                      {texte.texte}
                    </p>
                    {c === "metre" && (
                      <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                          href={`/${lang}/calculateurs/blocs-m2`}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-brand-gold px-5 py-3 text-sm font-black text-[#002B5B] transition-shadow hover:shadow-xl hover:shadow-[#FFD700]/30"
                        >
                          <Calculator className="h-4 w-4" />
                          <span>{labels.ctaCalcul}</span>
                        </Link>
                        <Link
                          href={`/${lang}/devis`}
                          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-white/25 px-5 py-3 text-sm font-bold text-white transition-colors hover:border-white/60 hover:bg-white/10"
                        >
                          <span>{labels.ctaDevis}</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Le compte, qui avance avec la pose. */}
            <dl className="mur-compte mt-5 flex gap-8 border-t border-white/10 pt-4 lg:mt-10 lg:pt-5" aria-live="off">
              <div>
                <dd className="tabulaire text-3xl font-black leading-none text-white sm:text-5xl">
                  {agglos.toLocaleString(langue, { maximumFractionDigits: 1 })}
                </dd>
                <dt className="mt-1.5 text-xs font-medium uppercase tracking-[0.14em] text-white/50">
                  {labels.agglosPoses}
                </dt>
              </div>
              <div>
                <dd className="tabulaire text-3xl font-black leading-none text-[#FFD700] sm:text-5xl">
                  {m2.toLocaleString(langue, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </dd>
                <dt className="mt-1.5 text-xs font-medium uppercase tracking-[0.14em] text-white/50">
                  {labels.m2Mur}
                </dt>
              </div>
            </dl>
          </div>

          {/* ── Le mur ── */}
          <div className="relative flex h-full min-h-0 items-center justify-center">
            <div
              className="mur-cadre"
              style={{ ["--ratio" as string]: RATIO.toFixed(4) }}
              aria-hidden="true"
            >
              {/* Le panneau : le mortier derriere, les pieces devant. */}
              <div className={`mur-panneau ${chap === "bloc" ? "" : "visible"}`}>
                {ORDRE.map((piece, i) => (
                  <div
                    key={`${piece.rang}-${piece.x}`}
                    className={`mur-piece ${i < posees ? "posee" : ""} ${piece.demi ? "demi" : ""}`}
                    style={{
                      left: `${(piece.x / PANNEAU.largeurMm) * 100}%`,
                      top: `${(piece.y / PANNEAU.hauteurMm) * 100}%`,
                      width: `${(piece.longueurMm / PANNEAU.largeurMm) * 100}%`,
                      height: `${(FORMAT.hauteurMm / PANNEAU.hauteurMm) * 100}%`,
                      ["--teinte" as string]: teinte.avant,
                      // Deux blocs sortis de la meme presse n'ont jamais tout a
                      // fait la meme teinte ; un mur uniforme se verrait.
                      ["--nuance" as string]: `${((i * 7) % 5) - 2}%`,
                    }}
                  >
                    <span className="mur-piece-face" />
                  </div>
                ))}
                <div className="mur-joint-sol" />
              </div>

              {/* L'agglo seul, avec ses cotes, avant que le mur ne commence. */}
              <figure className={`mur-bloc ${chap === "bloc" ? "visible" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/images/produits-detoures/agglo-${FORMAT.id}.webp`}
                  alt=""
                  decoding="async"
                  loading="lazy"
                  draggable={false}
                />
                <span className="mur-cote mur-cote-l">
                  {labels.cotes.longueur} {FORMAT.longueurMm} mm
                </span>
                <span className="mur-cote mur-cote-h">
                  {labels.cotes.hauteur} {FORMAT.hauteurMm} mm
                </span>
                <span className="mur-cote mur-cote-e">
                  {labels.cotes.epaisseur} {FORMAT.epaisseurMm} mm
                </span>
              </figure>

              <div className="mur-sol" />
            </div>
          </div>
        </div>

        {anime && (
          <>
            <p className={`mur-defiler hidden md:block ${chap === "bloc" ? "" : "efface"}`} aria-hidden="true">
              {labels.defiler}
            </p>
            <div className="mur-course" aria-hidden="true" />
          </>
        )}
      </div>
    </section>
  );
}
