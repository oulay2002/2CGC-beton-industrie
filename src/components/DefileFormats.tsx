"use client";

// src/components/DefileFormats.tsx — Les formats du catalogue, l'un apres l'autre.
//
// Sous le hero, la page se colle a l'ecran le temps de passer en revue les
// dix formats d'agglos. Un seul bloc en volume, au centre : a mesure que le
// visiteur defile, il change de cotes, d'alveoles et de teinte pour devenir
// le format suivant, et sa fiche change avec lui — nom, cotes, poids, prix,
// usage. Un rail liste les formats et permet d'y aller d'un clic.
//
// Le bloc est un volume CSS en millimetres, habille de faces tirees d'une
// photo reelle de la cour (scripts/redresser-faces.py) et teintees de la
// couleur relevee sur chaque reference. L'ordre des formats, le decoupage du
// defilement et la camera viennent de `defile-formats` ; ce composant ne fait
// que les montrer. Le defilement est lisse image par image. Sans script, ou
// si le visiteur a demande moins d'animation, la section ne colle pas : le
// rail choisit le format, et le bloc se pose sans bouger.

import Link from "next/link";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
import { ArrowRight, Boxes } from "lucide-react";
import { AGGLOS_3D, type GeometrieAgglo, type TeinteBeton } from "@/lib/catalogue-agglos";
import {
  avancementVers,
  cadrage,
  etape,
  formatAffiche,
  interpolerCotes,
  melangerCouleur,
  ordonnerFormats,
  type Cadrage,
  type Cotes,
} from "@/lib/defile-formats";
import type { Locale } from "@/lib/dictionaries";

const FORMATS = ordonnerFormats(AGGLOS_3D);
const N = FORMATS.length;
/** Course de defilement par format, en fenetres ; la section fait une
 *  fenetre de plus, celle qui reste collee. */
const COURSE_PAR_FORMAT_VH = 46;
const HAUTEUR_SECTION_SVH = 100 + N * COURSE_PAR_FORMAT_VH;
const FACES = "/images/produits-detoures/faces";
/** La camera quand rien ne bouge. */
const CAMERA_FIXE: Cadrage = { rx: -15, ry: 24 };

/** Une longueur en millimetres de bloc, dans l'unite du cadre. */
const mm = (n: number) => `calc(var(--u) * ${Number(n.toFixed(1))})`;

function textureDessus(f: GeometrieAgglo): string {
  const nom =
    f.type === "double"
      ? "dessus-double"
      : f.type === "plein"
        ? "dessus-plein"
        : `dessus-creux-${f.epaisseurMm}`;
  return `url("${FACES}/agglo-${nom}.webp")`;
}

/** Les variables CSS qui dessinent un bloc : ses cotes et ses teintes. */
function variables(c: Cotes, teinte: TeinteBeton): CSSProperties {
  return {
    ["--L" as string]: c.longueurMm.toFixed(1),
    ["--H" as string]: c.hauteurMm.toFixed(1),
    ["--EP" as string]: c.epaisseurMm.toFixed(1),
    ["--teinte-dessus" as string]: teinte.dessus,
    ["--teinte-avant" as string]: teinte.avant,
    ["--teinte-cote" as string]: teinte.cote,
  };
}

/** La camera, et le bloc ramene au centre de la scene. */
function transformMonde(c: Cotes, cam: Cadrage): string {
  return (
    `rotateX(${cam.rx.toFixed(2)}deg) rotateY(${cam.ry.toFixed(2)}deg) ` +
    `translate3d(${mm(-c.longueurMm / 2)}, ${mm(-c.hauteurMm / 2)}, ${mm(-c.epaisseurMm / 2)})`
  );
}

const MQ_REDUIT = "(prefers-reduced-motion: reduce)";
const abonnerReduit = (cb: () => void) => {
  const mq = window.matchMedia(MQ_REDUIT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const abonnerRien = () => () => {};

interface Labels {
  surtitre: string;
  titre: string;
  types: Record<GeometrieAgglo["type"], string>;
  cotes: { longueur: string; hauteur: string; epaisseur: string };
  prixUnite: string;
  defiler: string;
  aller: string;
  ctaCatalogue: string;
  ctaDevis: string;
}

interface DefileFormatsProps {
  lang: Locale;
  labels: Labels;
}

/**
 * Le bloc en volume. Memoise : il ne change que par ses variables CSS, que
 * la boucle de defilement ecrit directement ; seules ses cotes ecrites, et
 * la texture du dessus en mode statique, suivent le format affiche.
 */
const Bloc3D = memo(function Bloc3D({
  format,
  anime,
  cotes,
  mondeRef,
  dessusRef,
  suivantRef,
}: {
  format: GeometrieAgglo;
  anime: boolean;
  cotes: Labels["cotes"];
  mondeRef: RefObject<HTMLDivElement | null>;
  dessusRef: RefObject<HTMLDivElement | null>;
  suivantRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="formats-cadre" aria-hidden="true">
      <div className="formats-camera">
        <div
          ref={mondeRef}
          className="formats-monde"
          style={anime ? undefined : { transform: transformMonde(format, CAMERA_FIXE) }}
        >
          <div className="formats-ombre" />
          <div className="bloc3d">
            <div className="bloc3d-face face-avant" />
            <div
              ref={dessusRef}
              className="bloc3d-face face-dessus"
              style={anime ? undefined : { backgroundImage: textureDessus(format) }}
            />
            <div ref={suivantRef} className="bloc3d-face face-dessus face-dessus-suivant" />
            <div className="bloc3d-face face-bout" />

            {/* Les cotes, posees sur les aretes. */}
            <div className="formats-cote3d cote-l">
              <span className="formats-cote">
                {cotes.longueur} {format.longueurMm} mm
              </span>
            </div>
            <div className="formats-cote3d cote-h">
              <span className="formats-cote">
                {cotes.hauteur} {format.hauteurMm} mm
              </span>
            </div>
            <div className="formats-cote3d cote-e" />
            <div className="formats-cote3d cote-e-etiquette">
              <span className="formats-cote">
                {cotes.epaisseur} {format.epaisseurMm} mm
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function DefileFormats({ lang, labels }: DefileFormatsProps) {
  const section = useRef<HTMLElement>(null);
  const monde = useRef<HTMLDivElement>(null);
  const dessus = useRef<HTMLDivElement>(null);
  const suivant = useRef<HTMLDivElement>(null);
  const [affiche, setAffiche] = useState(0);

  const montee = useSyncExternalStore(abonnerRien, () => true, () => false);
  const reduit = useSyncExternalStore(
    abonnerReduit,
    () => window.matchMedia(MQ_REDUIT).matches,
    () => false,
  );
  const anime = montee && !reduit;

  useEffect(() => {
    if (!anime) return;
    const el = section.current;
    const scene = monde.current;
    const faceA = dessus.current;
    const faceB = suivant.current;
    if (!el || !scene || !faceA || !faceB) return;

    // L'avancement vise suit la molette ; l'avancement montre le rattrape
    // un peu a chaque image. C'est ce retard qui fait la fluidite.
    let cible = 0;
    let montre = -1;
    let raf = 0;
    let dernierAffiche = -1;
    let texturesPosees = "";

    const appliquer = (p: number) => {
      const e = etape(p, N);
      const a = FORMATS[e.index];
      const b = FORMATS[e.suivant];
      const c = interpolerCotes(a, b, e.t);
      const vars = variables(c, {
        dessus: melangerCouleur(a.teinte.dessus, b.teinte.dessus, e.t),
        avant: melangerCouleur(a.teinte.avant, b.teinte.avant, e.t),
        cote: melangerCouleur(a.teinte.cote, b.teinte.cote, e.t),
      }) as Record<string, string>;
      for (const [nom, valeur] of Object.entries(vars)) el.style.setProperty(nom, valeur);
      el.style.setProperty("--suivant", e.t.toFixed(3));
      // Les textures du dessus ne changent qu'au changement de format.
      const cle = `${a.id}/${b.id}`;
      if (cle !== texturesPosees) {
        texturesPosees = cle;
        faceA.style.backgroundImage = textureDessus(a);
        faceB.style.backgroundImage = textureDessus(b);
      }
      scene.style.transform = transformMonde(c, cadrage(p, N));
      const lu = formatAffiche(e);
      if (lu !== dernierAffiche) {
        dernierAffiche = lu;
        setAffiche(lu);
      }
    };

    const boucle = () => {
      raf = 0;
      const ecart = cible - montre;
      if (Math.abs(ecart) < 0.0003) {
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
      const course = r.height - window.innerHeight;
      cible = course > 0 ? Math.min(1, Math.max(0, -r.top / course)) : 0;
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

  const aller = useCallback(
    (i: number) => {
      const el = section.current;
      if (!anime || !el) {
        setAffiche(i);
        return;
      }
      const r = el.getBoundingClientRect();
      const course = r.height - window.innerHeight;
      window.scrollTo({
        top: r.top + window.scrollY + course * avancementVers(i, N),
        behavior: "smooth",
      });
    },
    [anime],
  );

  const format = FORMATS[affiche];
  const langue = lang === "fr" ? "fr-FR" : "en-US";
  const nom = lang === "fr" ? format.nom : format.nomEn;
  const usage = lang === "fr" ? format.usage : format.usageEn;
  const numero = (i: number) => String(i + 1).padStart(2, "0");

  return (
    <section
      ref={section}
      id="nos-formats"
      aria-labelledby="nos-formats-titre"
      className={`formats-section ${anime ? "formats-anime" : "formats-statique"}`}
      style={
        anime
          ? { height: `${HAUTEUR_SECTION_SVH}svh` }
          : variables(format, format.teinte)
      }
    >
      <div className="formats-scene grain">
        <div className="mx-auto grid h-full w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-4 px-4 pt-24 pb-16 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:items-center lg:gap-16 lg:py-0">
          {/* ── La fiche du format en place ── */}
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFD700]/80">
              {labels.surtitre}
            </p>
            <h2 id="nos-formats-titre" className="sr-only">
              {labels.titre}
            </h2>

            <div key={format.id} className="formats-fiche mt-4 lg:mt-6">
              <div className="flex items-center gap-3">
                <span className="tabulaire font-mono text-sm text-white/50">
                  {numero(affiche)} / {numero(N - 1)}
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white/85">
                  {labels.types[format.type]}
                </span>
              </div>
              <p className="mt-3 text-balance text-[2rem] font-black leading-[1.02] tracking-tight text-white sm:text-4xl md:text-5xl xl:text-6xl">
                {nom}
              </p>
              <p className="mt-3 font-mono text-xs text-[#FFD700] sm:text-sm lg:mt-4 lg:text-base">
                {format.longueurMm} × {format.hauteurMm} × {format.epaisseurMm} mm · {format.poidsKg} kg ·{" "}
                {format.prixFcfa.toLocaleString(langue)} {labels.prixUnite}
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">{usage}</p>
            </div>

            {/* Le rail : tous les formats, celui en place marque. */}
            <ol className="formats-rail mt-6 flex flex-wrap gap-1.5 lg:mt-8" aria-label={labels.titre}>
              {FORMATS.map((f, i) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => aller(i)}
                    aria-current={i === affiche ? "true" : undefined}
                    aria-label={`${labels.aller} ${lang === "fr" ? f.nom : f.nomEn}`}
                    className={`formats-puce ${i === affiche ? "active" : ""}`}
                  >
                    <span className="font-black">{f.epaisseurCm}</span>
                    <span className="formats-puce-type">{labels.types[f.type]}</span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
              <Link
                href={`/${lang}/catalogue`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-brand-gold px-5 py-2.5 text-sm font-black text-[#002B5B] transition-shadow hover:shadow-xl hover:shadow-[#FFD700]/30"
              >
                <Boxes className="h-4 w-4" />
                <span>{labels.ctaCatalogue}</span>
              </Link>
              <Link
                href={`/${lang}/devis`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-white/25 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:border-white/60 hover:bg-white/10"
              >
                <span>{labels.ctaDevis}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* ── Le bloc, en volume ── */}
          <div className="relative flex h-full min-h-0 items-center justify-center">
            <Bloc3D
              format={format}
              anime={anime}
              cotes={labels.cotes}
              mondeRef={monde}
              dessusRef={dessus}
              suivantRef={suivant}
            />
          </div>
        </div>

        {anime && (
          <>
            <p
              className={`formats-defiler hidden md:block ${affiche > 0 ? "efface" : ""}`}
              aria-hidden="true"
            >
              {labels.defiler}
            </p>
            <div className="formats-course" aria-hidden="true" />
          </>
        )}
      </div>
    </section>
  );
}
