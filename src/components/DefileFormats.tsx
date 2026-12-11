"use client";

// src/components/DefileFormats.tsx — Les formats du catalogue, en photos réelles.
//
// Sous le hero, chaque format d'agglo du catalogue défile en photo réelle
// détourée (issues du catalogue de l'usine de Daloa), posée au-dessus de la
// cour de nuit. Le visiteur peut incliner et inspecter la photo au pointeur
// ou au toucher sans jamais faire disparaître une face, ou choisir directement
// un format dans le rail.

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowRight, Boxes, Pause, Play } from "lucide-react";
import { AGGLOS_3D, type GeometrieAgglo } from "@/lib/catalogue-agglos";
import {
  ordonnerFormats,
  photoSol,
  DUREE_TENUE_MS,
  REPIT_APRES_CHOIX_MS,
} from "@/lib/defile-formats";
import type { Locale } from "@/lib/dictionaries";

const FORMATS = ordonnerFormats(AGGLOS_3D);
const N = FORMATS.length;

/** Photo réelle détourée du catalogue pour chaque format d'agglo. */
function photoProduitCatalogue(f: GeometrieAgglo): string {
  return `/images/produits-detoures/agglo-${f.id}.webp`;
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

export default function DefileFormats({ lang, labels }: DefileFormatsProps) {
  const section = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const repitJusqua = useRef(0);
  const enPauseRef = useRef(false);
  const [enPause, setEnPause] = useState(false);
  const [affiche, setAffiche] = useState(0);
  const [inclinaison, setInclinaison] = useState({ rx: 0, ry: 0 });

  const montee = useSyncExternalStore(abonnerRien, () => true, () => false);
  const reduit = useSyncExternalStore(
    abonnerReduit,
    () => window.matchMedia(MQ_REDUIT).matches,
    () => false,
  );
  const anime = montee && !reduit;

  // Défilement automatique uniquement lorsque la section est visible à l'écran
  useEffect(() => {
    if (!anime) return;
    const el = section.current;
    if (!el) return;

    let visible = false;
    const observateur = new IntersectionObserver(
      ([entree]) => {
        visible = entree.isIntersecting;
      },
      { threshold: 0.2 },
    );
    observateur.observe(el);

    const timer = window.setInterval(() => {
      if (!visible || document.hidden || enPauseRef.current) return;
      if (performance.now() < repitJusqua.current) return;
      setAffiche((prev) => (prev + 1) % N);
    }, DUREE_TENUE_MS);

    return () => {
      window.clearInterval(timer);
      observateur.disconnect();
    };
  }, [anime]);

  const aller = useCallback((i: number) => {
    setAffiche(i);
    repitJusqua.current = performance.now() + REPIT_APRES_CHOIX_MS;
  }, []);

  const basculerPause = useCallback(() => {
    enPauseRef.current = !enPauseRef.current;
    setEnPause(enPauseRef.current);
  }, []);

  // Inclinaison 3D douce au pointeur (bornée à ±14° pour garder 100 % du bloc visible)
  const survolerBloc = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!anime) return;
      const box = sceneRef.current?.getBoundingClientRect();
      if (!box) return;
      const nx = ((e.clientX - box.left) / box.width - 0.5) * 2;
      const ny = ((e.clientY - box.top) / box.height - 0.5) * 2;
      setInclinaison({
        rx: Math.max(-12, Math.min(12, -ny * 12)),
        ry: Math.max(-16, Math.min(16, nx * 16)),
      });
    },
    [anime],
  );

  const reinitialiserInclinaison = useCallback(() => {
    setInclinaison({ rx: 0, ry: 0 });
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
    >
      <div className="formats-scene grain">
        {/* La cour de Daloa en arrière-plan, adaptée à la famille du format */}
        <div
          className="formats-fond transition-all duration-700"
          aria-hidden="true"
          style={{ backgroundImage: `url("${photoSol(format)}")` }}
        />

        <div className="mx-auto grid min-h-[92svh] w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-8 px-4 pt-24 pb-16 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:items-center lg:gap-16 lg:py-20">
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

            {/* Le rail : tous les formats, celui en place marqué. */}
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
                href={`/${lang}/devis?produit=${encodeURIComponent(format.id)}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-white/25 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:border-white/60 hover:bg-white/10"
              >
                <span>{labels.ctaDevis}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* ── Photo réelle du catalogue sur scène « Heure bleue » ── */}
          <div
            ref={sceneRef}
            onPointerMove={survolerBloc}
            onPointerLeave={reinitialiserInclinaison}
            className="relative flex min-h-[320px] items-center justify-center py-6 sm:min-h-[400px] lg:min-h-[460px]"
            style={{ perspective: "1100px" }}
          >
            {/* Halo projecteur or + ombre au sol */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 bottom-8 h-24 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.75)_0%,rgba(255,215,0,0.12)_50%,transparent_75%)] blur-xl"
            />

            <div
              className="relative flex w-full max-w-[460px] flex-col items-center transition-transform duration-300 ease-out will-change-transform"
              style={{
                transform: anime
                  ? `rotateX(${inclinaison.rx.toFixed(1)}deg) rotateY(${inclinaison.ry.toFixed(1)}deg)`
                  : undefined,
                transformStyle: "preserve-3d",
              }}
            >
              {/* Étiquettes de cotes réelles en or */}
              <div className="mb-4 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-bold text-[#FFD700]">
                <span className="rounded-full border border-[#FFD700]/40 bg-[#07162B]/80 px-2.5 py-1 backdrop-blur-sm">
                  {labels.cotes.longueur} {format.longueurMm} mm
                </span>
                <span className="rounded-full border border-[#FFD700]/40 bg-[#07162B]/80 px-2.5 py-1 backdrop-blur-sm">
                  {labels.cotes.epaisseur} {format.epaisseurMm} mm
                </span>
                <span className="rounded-full border border-[#FFD700]/40 bg-[#07162B]/80 px-2.5 py-1 backdrop-blur-sm">
                  {labels.cotes.hauteur} {format.hauteurMm} mm
                </span>
              </div>

              {/* Photo authentique du catalogue (100 % réelle, zéro face générée) */}
              <div key={format.id} className="formats-fiche relative flex h-64 w-full items-center justify-center sm:h-72 lg:h-80">
                <img
                  src={photoProduitCatalogue(format)}
                  alt={nom}
                  className="max-h-full max-w-[90%] object-contain drop-shadow-[0_28px_28px_rgba(0,0,0,0.65)] select-none"
                  draggable={false}
                />
              </div>

              <p className="mt-4 font-mono text-[11px] text-white/55">
                {lang === "en" ? "Real Daloa plant catalogue photo" : "Photo réelle du catalogue usine de Daloa"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
