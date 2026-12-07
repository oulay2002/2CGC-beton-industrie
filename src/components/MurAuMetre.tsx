"use client";

// src/components/MurAuMetre.tsx — Dix agglos, un metre carre, au defilement.
//
// Sous le hero, la page se colle a l'ecran le temps de monter un pan de mur.
// On voit d'abord un agglo seul, de pres et de trois quarts, avec ses cotes.
// Puis la camera recule et, a mesure que le visiteur defile, les autres
// pieces descendent se poser sur leur lit de mortier, du bas vers le haut, a
// joints croises ; le compte avance : tant d'agglos, tant de metres carres.
// A la derniere piece, la camera se redresse face au mur et le chiffre est
// la : dix agglos font un metre carre.
//
// Chaque piece est un vrai volume CSS, en millimetres, habille des trois
// faces redressees depuis la photo d'un bloc de la cour (scripts/
// redresser-faces.py). L'appareil vient de `mur-agglos`, le format du
// catalogue, le decoupage du defilement et la camera de `chantier-scroll` ;
// ce composant ne fait que les montrer. Le defilement est lisse image par
// image, pour que la pose suive la molette sans a-coups. Sans script, ou si
// le visiteur a demande moins d'animation, le mur est livre monte, et les
// trois temps se lisent a la suite.

import Link from "next/link";
import { memo, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { ArrowRight, Calculator } from "lucide-react";
import { AGGLOS_3D, JOINT_MM } from "@/lib/catalogue-agglos";
import { monterLeMur } from "@/lib/mur-agglos";
import {
  avancement,
  avancementPiece,
  cadrage,
  chapitre as chapitreA,
  compte,
  ordreDePose,
  piecesPosees,
  type Cadrage,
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

const L = FORMAT.longueurMm;
const H = FORMAT.hauteurMm;
const EP = FORMAT.epaisseurMm;
const J = JOINT_MM;
const W = PANNEAU.largeurMm;
const HP = PANNEAU.hauteurMm;
/** Le joint est tire en retrait de la face du bloc, comme au fer a joint. */
const RETRAIT_JOINT = 10;
/** Ecart entre une arete et sa ligne de cote. */
const ECART_COTE = 34;

/** Une longueur en millimetres de mur, dans l'unite du cadre. */
const mm = (n: number) => `calc(var(--u) * ${Number(n.toFixed(2))})`;

/** Centre de la premiere piece, celle que la camera regarde au depart. */
const PREMIERE = ORDRE[0];
const CENTRE = {
  x: PREMIERE.x + PREMIERE.longueurMm / 2 - W / 2,
  y: PREMIERE.y + H / 2 - HP / 2,
  z: EP / 2,
};

/** Sur un ecran etroit, le cadre est petit : on grossit moins l'agglo seul. */
const ZOOM_ETROIT = 1.4;
const MQ_ETROIT = "(max-width: 1023px)";

function transformMonde(c: Cadrage): string {
  const k = -c.recul;
  return (
    `scale(${c.zoom.toFixed(4)}) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) ` +
    `translate3d(${mm(CENTRE.x * k)}, ${mm(CENTRE.y * k)}, ${mm(CENTRE.z * k)})`
  );
}

const MONDE_FINAL = transformMonde(cadrage(1));
const sortie = (t: number) => 1 - (1 - t) ** 3;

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

/**
 * Le mur en volume. Memoise : le compteur et les chapitres changent douze
 * fois au defilement, et le mur, qui ne bouge que par ses variables CSS,
 * n'a pas a etre reconcilie a chaque fois.
 */
const Mur3D = memo(function Mur3D({
  anime,
  cotes,
  mondeRef,
}: {
  anime: boolean;
  cotes: MurAuMetreProps["labels"]["cotes"];
  mondeRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      className="mur-cadre"
      style={{ ["--ratio" as string]: RATIO.toFixed(4) }}
      aria-hidden="true"
    >
      <div className="mur-camera">
        <div
          ref={mondeRef}
          className="mur-monde"
          style={anime ? undefined : { transform: MONDE_FINAL }}
        >
          {/* Le sol, et l'ombre que le mur y porte. */}
          <div
            className="mur-ombre"
            style={{
              width: mm(1700),
              height: mm(800),
              transform: `translate3d(${mm(-850)}, ${mm(HP / 2 + J)}, ${mm(-250)}) rotateX(90deg)`,
            }}
          />

          {ORDRE.map((piece, i) => {
            const lp = piece.longueurMm;
            // Le demi-bloc garde son bout propre vers l'exterieur du
            // mur, la coupe vers l'interieur : a gauche, c'est la
            // moitie gauche de l'agglo, a droite la moitie droite.
            const moitie = piece.demi ? (piece.bordGauche ? "demi-gauche" : "demi-droite") : "";
            return (
              <div
                key={`${piece.rang}-${piece.x}`}
                // Trois nuances du meme beton, en quinconce : deux blocs
                // sortis de la meme presse n'ont jamais tout a fait la
                // meme teinte, et un mur uniforme se verrait.
                className={`mur-pose posee nuance-${(i * 2 + piece.rang) % 3}`}
                style={{
                  transform: `translate3d(${mm(piece.x - W / 2)}, ${mm(piece.y - HP / 2)}, 0)`,
                }}
              >
                {/* Le mortier : un lit sous la piece, un joint a sa droite. */}
                <div
                  className="mur-mortier"
                  style={{
                    width: mm(lp + (piece.bordDroit ? 0 : J)),
                    height: mm(J),
                    transform: `translate3d(0, ${mm(H)}, ${mm(EP - RETRAIT_JOINT)})`,
                  }}
                />
                {piece.bordGauche && (
                  <div
                    className="mur-mortier"
                    style={{
                      width: mm(EP - RETRAIT_JOINT),
                      height: mm(J),
                      transform: `translate3d(${mm(RETRAIT_JOINT)}, ${mm(H)}, ${mm(EP - RETRAIT_JOINT)}) rotateY(90deg)`,
                    }}
                  />
                )}
                {!piece.bordDroit && (
                  <div
                    className="mur-mortier"
                    style={{
                      width: mm(J),
                      height: mm(H),
                      transform: `translate3d(${mm(lp)}, 0, ${mm(EP - RETRAIT_JOINT)})`,
                    }}
                  />
                )}

                {/* La piece elle-meme, qui descend se poser. */}
                <div className="mur-piece">
                  <div
                    className={`mur-face mur-face-avant ${moitie}`}
                    style={{ width: mm(lp), height: mm(H), transform: `translateZ(${mm(EP)})` }}
                  />
                  <div
                    className={`mur-face mur-face-dessus ${moitie}`}
                    style={{
                      width: mm(lp),
                      height: mm(EP),
                      transform: `translateZ(${mm(EP)}) rotateX(-90deg)`,
                    }}
                  />
                  <div
                    className="mur-face mur-face-bout"
                    style={{
                      width: mm(EP),
                      height: mm(H),
                      transform: `translateZ(${mm(EP)}) rotateY(90deg)`,
                    }}
                  />

                  {/* Les cotes du premier chapitre, posees sur les aretes. */}
                  {anime && i === 0 && (
                    <>
                      <div
                        className="mur-cote3d"
                        style={{
                          width: mm(lp),
                          height: "2px",
                          transform: `translate3d(0, ${mm(H + ECART_COTE)}, ${mm(EP)})`,
                        }}
                      >
                        <span className="mur-cote cote-sous">
                          {cotes.longueur} {L} mm
                        </span>
                      </div>
                      <div
                        className="mur-cote3d"
                        style={{
                          width: "2px",
                          height: mm(H),
                          transform: `translate3d(${mm(lp + ECART_COTE)}, 0, ${mm(EP)})`,
                        }}
                      >
                        <span className="mur-cote cote-droite">
                          {cotes.hauteur} {H} mm
                        </span>
                      </div>
                      <div
                        className="mur-cote3d"
                        style={{
                          width: mm(EP),
                          height: "2px",
                          transform: `translate3d(${mm(-ECART_COTE)}, 0, ${mm(EP)}) rotateY(90deg)`,
                        }}
                      />
                      <div
                        className="mur-cote3d"
                        style={{
                          width: 0,
                          height: 0,
                          transform: `translate3d(${mm(-ECART_COTE - 8)}, ${mm(-26)}, ${mm(EP / 2)})`,
                        }}
                      >
                        <span className="mur-cote cote-gauche">
                          {cotes.epaisseur} {EP} mm
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

export default function MurAuMetre({ lang, labels }: MurAuMetreProps) {
  const section = useRef<HTMLElement>(null);
  const monde = useRef<HTMLDivElement>(null);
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
    const scene = monde.current;
    if (!el || !scene) return;
    const poses = Array.from(el.querySelectorAll<HTMLElement>(".mur-pose"));
    const total = poses.length;

    // L'avancement vise suit la molette ; l'avancement montre le rattrape
    // un peu a chaque image. C'est ce retard qui fait la fluidite.
    let cible = 0;
    let montre = -1;
    let raf = 0;
    let dernier = { chap: "" as string, posees: -1 };

    const etroit = window.matchMedia(MQ_ETROIT);

    const appliquer = (p: number) => {
      const c = cadrage(p, etroit.matches ? ZOOM_ETROIT : undefined);
      scene.style.transform = transformMonde(c);
      el.style.setProperty("--recul", c.recul.toFixed(3));
      poses.forEach((pose, i) => {
        const t = sortie(avancementPiece(p, i, total));
        pose.style.setProperty("--t", t.toFixed(4));
        pose.classList.toggle("posee", t >= 1);
      });
      const chap = chapitreA(p);
      const posees = piecesPosees(p, total);
      if (chap !== dernier.chap || posees !== dernier.posees) {
        dernier = { chap, posees };
        setEtat({ chap, posees });
      }
    };

    const boucle = () => {
      raf = 0;
      const ecart = cible - montre;
      if (Math.abs(ecart) < 0.0004) {
        montre = cible;
        appliquer(montre);
        return;
      }
      montre += ecart * 0.16;
      appliquer(montre);
      raf = requestAnimationFrame(boucle);
    };

    const mesurer = () => {
      const r = el.getBoundingClientRect();
      cible = avancement(r.top, r.height, window.innerHeight);
      el.style.setProperty("--p", cible.toFixed(4));
      // Au premier passage, pas de rattrapage : la page peut s'ouvrir au
      // milieu de la section.
      if (montre < 0) montre = cible;
      if (!raf) raf = requestAnimationFrame(boucle);
    };

    mesurer();
    window.addEventListener("scroll", mesurer, { passive: true });
    window.addEventListener("resize", mesurer);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", mesurer);
      window.removeEventListener("resize", mesurer);
    };
  }, [anime]);

  const { chap, posees } = anime ? etat : { chap: "metre" as Chapitre, posees: ORDRE.length };
  const { agglos, m2 } = compte(PANNEAU, ORDRE.slice(0, posees));
  const langue = lang === "fr" ? "fr-FR" : "en-US";
  const nom = lang === "fr" ? FORMAT.nom : FORMAT.nomEn;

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
                        {nom} · {L} × {H} × {EP} mm · {FORMAT.poidsKg} kg ·{" "}
                        {FORMAT.prixFcfa.toLocaleString(langue)} {labels.prixUnite}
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

          {/* ── Le mur, en volume ── */}
          <div className="relative flex h-full min-h-0 items-center justify-center">
            <Mur3D anime={anime} cotes={labels.cotes} mondeRef={monde} />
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
