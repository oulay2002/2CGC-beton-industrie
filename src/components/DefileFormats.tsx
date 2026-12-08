"use client";

// src/components/DefileFormats.tsx — Les formats du catalogue, l'un apres l'autre.
//
// Sous le hero, un seul bloc en volume, au centre, passe en revue les dix
// formats d'agglos de lui-meme : toutes les quelques secondes, il change de
// cotes, d'alveoles et de teinte pour devenir le suivant, et sa fiche change
// avec lui — nom, cotes, poids, prix, usage. Derriere lui, sous un voile de
// nuit, une photo de la cour ou un bloc reel de la meme famille est pose au
// sol ; elle change avec le format, fondue dans la suivante au passage.
// Un rail liste les formats et permet d'y aller d'un clic ; le defile
// reprend ensuite tout seul.
//
// Le bloc est un volume CSS en millimetres, habille de faces tirees d'une
// photo reelle de la cour (scripts/redresser-faces.py) et teintees de la
// couleur relevee sur chaque reference. L'ordre des formats, le rythme du
// defile et la camera viennent de `defile-formats` ; ce composant ne fait
// que les montrer, image par image, et seulement quand la section est a
// l'ecran. Sans script, ou si le visiteur a demande moins d'animation, rien
// ne bouge : le rail choisit le format, et le bloc se pose.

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
import { ArrowRight, Boxes, Pause, Play } from "lucide-react";
import { AGGLOS_3D, type GeometrieAgglo, type TeinteBeton } from "@/lib/catalogue-agglos";
import {
  cadrage,
  etape,
  formatAffiche,
  interpolerCotes,
  melangerCouleur,
  ordonnerFormats,
  photoSol,
  positionSur,
  trajetFini,
  trajetVers,
  DUREE_TENUE_MS,
  REPIT_APRES_CHOIX_MS,
  type Cadrage,
  type Cotes,
  type Trajet,
} from "@/lib/defile-formats";
import type { Locale } from "@/lib/dictionaries";

const FORMATS = ordonnerFormats(AGGLOS_3D);
const N = FORMATS.length;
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

const photo = (f: GeometrieAgglo) => `url("${photoSol(f)}")`;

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
  aller: string;
  pause: string;
  reprendre: string;
  ctaCatalogue: string;
  ctaDevis: string;
}

interface DefileFormatsProps {
  lang: Locale;
  labels: Labels;
}

/**
 * Le bloc en volume. Memoise : il ne change que par ses variables CSS, que
 * la boucle du defile ecrit directement ; seules ses cotes ecrites, et la
 * texture du dessus en mode statique, suivent le format affiche.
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
  const fondA = useRef<HTMLDivElement>(null);
  const fondB = useRef<HTMLDivElement>(null);
  /** Le trajet en cours, partage avec le rail, qui en donne de nouveaux. */
  const trajet = useRef<Trajet>({ depart: 0, arrivee: 0, debutMs: 0, dureeMs: 0 });
  /** Avant cet instant, le defile automatique n'avance pas : on a choisi. */
  const repitJusqua = useRef(0);
  /** Le visiteur a demande l'arret : le bloc finit son trajet et reste la. */
  const enPauseRef = useRef(false);
  const [enPause, setEnPause] = useState(false);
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
    const photoA = fondA.current;
    const photoB = fondB.current;
    if (!el || !scene || !faceA || !faceB || !photoA || !photoB) return;

    let raf = 0;
    let visible = false;
    let dernierAffiche = -1;
    let texturesPosees = "";
    /** L'instant ou le bloc s'est pose sur son format : la tenue court depuis. */
    let poseDepuis = performance.now();

    const appliquer = (position: number, maintenant: number) => {
      const e = etape(position, N);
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
      // Les textures du dessus et les photos de la cour ne changent qu'au
      // changement de format.
      const cle = `${a.id}/${b.id}`;
      if (cle !== texturesPosees) {
        texturesPosees = cle;
        faceA.style.backgroundImage = textureDessus(a);
        faceB.style.backgroundImage = textureDessus(b);
        photoA.style.backgroundImage = photo(a);
        photoB.style.backgroundImage = photo(b);
      }
      scene.style.transform = transformMonde(c, cadrage(maintenant, e.t));
      const lu = formatAffiche(e);
      if (lu !== dernierAffiche) {
        dernierAffiche = lu;
        setAffiche(lu);
      }
    };

    const boucle = (maintenant: number) => {
      raf = 0;
      if (!visible) return;
      let t = trajet.current;
      if (trajetFini(t, maintenant)) {
        if (poseDepuis < t.debutMs + t.dureeMs) poseDepuis = t.debutMs + t.dureeMs;
        // Le format a tenu assez longtemps : au suivant.
        if (
          !enPauseRef.current &&
          maintenant - poseDepuis >= DUREE_TENUE_MS &&
          maintenant >= repitJusqua.current
        ) {
          const prochain = (etape(t.arrivee, N).index + 1) % N;
          t = trajetVers(t.arrivee, prochain, N, maintenant);
          trajet.current = t;
        }
      }
      appliquer(positionSur(t, maintenant), maintenant);
      raf = requestAnimationFrame(boucle);
    };

    const relancer = () => {
      if (visible && !document.hidden) {
        // Au retour, le format en place reprend sa tenue depuis le debut.
        poseDepuis = performance.now();
        if (!raf) raf = requestAnimationFrame(boucle);
      }
    };

    // Rien ne tourne quand la section n'est pas a l'ecran, ni quand l'onglet
    // est cache : ni calcul, ni batterie.
    const observateur = new IntersectionObserver(
      ([entree]) => {
        visible = entree.isIntersecting;
        relancer();
      },
      { threshold: 0.15 },
    );
    observateur.observe(el);
    document.addEventListener("visibilitychange", relancer);
    appliquer(positionSur(trajet.current, performance.now()), performance.now());

    return () => {
      cancelAnimationFrame(raf);
      observateur.disconnect();
      document.removeEventListener("visibilitychange", relancer);
    };
  }, [anime]);

  const aller = useCallback(
    (i: number) => {
      if (!anime) {
        setAffiche(i);
        return;
      }
      const maintenant = performance.now();
      const position = positionSur(trajet.current, maintenant);
      trajet.current = trajetVers(position, i, N, maintenant);
      repitJusqua.current = maintenant + REPIT_APRES_CHOIX_MS;
    },
    [anime],
  );

  const basculerPause = useCallback(() => {
    enPauseRef.current = !enPauseRef.current;
    setEnPause(enPauseRef.current);
  }, []);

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
      style={anime ? undefined : variables(format, format.teinte)}
    >
      <div className="formats-scene grain">
        {/* La cour, derriere : la photo du format en place, et celle du suivant. */}
        <div
          ref={fondA}
          className="formats-fond"
          aria-hidden="true"
          style={anime ? undefined : { backgroundImage: photo(format) }}
        />
        {anime && <div ref={fondB} className="formats-fond formats-fond-suivant" aria-hidden="true" />}

        <div className="mx-auto grid min-h-[92svh] w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-4 px-4 pt-24 pb-16 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:items-center lg:gap-16 lg:py-20">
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
            <div className="mt-6 flex flex-wrap items-center gap-1.5 lg:mt-8">
              <ol className="formats-rail flex flex-wrap gap-1.5" aria-label={labels.titre}>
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
              {anime && (
                <button
                  type="button"
                  onClick={basculerPause}
                  aria-pressed={enPause}
                  aria-label={enPause ? labels.reprendre : labels.pause}
                  title={enPause ? labels.reprendre : labels.pause}
                  className="formats-pause"
                >
                  {enPause ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
              )}
            </div>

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
      </div>
    </section>
  );
}
