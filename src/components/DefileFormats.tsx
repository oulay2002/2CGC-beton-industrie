"use client";

// src/components/DefileFormats.tsx — Les formats du catalogue, en rendu WebGL PBR 3D.
//
// Sous le hero, un bloc béton rendu en temps réel par shader WebGL 2 (SDF
// Raymarching + PBR : vraies alvéoles creusées en 3D, chanfreins, micro-grain
// béton vibré, ombres portées douces et éclairage « Heure bleue » + projecteur or)
// passe en revue les dix formats d'agglos. Le visiteur peut le faire pivoter à
// 360° avec inertie à la souris ou au doigt.

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowRight, Boxes, Move, Pause, Play } from "lucide-react";
import { AGGLOS_3D, type GeometrieAgglo } from "@/lib/catalogue-agglos";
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
  type Trajet,
} from "@/lib/defile-formats";
import type { Locale } from "@/lib/dictionaries";
import Bloc3DWebGL, { type Bloc3DState } from "@/components/Bloc3DWebGL";

const FORMATS = ordonnerFormats(AGGLOS_3D);
const N = FORMATS.length;

function hexVersRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.78,
    Number.isFinite(g) ? g : 0.77,
    Number.isFinite(b) ? b : 0.72,
  ];
}

/** Photo réelle de la cour de Daloa, bloc posé à même le sol. */
const photo = (f: GeometrieAgglo) => `url("${photoSol(f)}")`;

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
  const fondA = useRef<HTMLDivElement>(null);
  const fondB = useRef<HTMLDivElement>(null);
  const trajet = useRef<Trajet>({ depart: 0, arrivee: 0, debutMs: 0, dureeMs: 0 });
  const repitJusqua = useRef(0);
  const enPauseRef = useRef(false);
  const activeRef = useRef(true);
  const [enPause, setEnPause] = useState(false);
  const [affiche, setAffiche] = useState(0);

  /** État temps réel partagé avec le renderer WebGL (zéro re-render React par frame). */
  const premier = FORMATS[0];
  const webglStateRef = useRef<Bloc3DState>({
    longueurMm: premier.longueurMm,
    hauteurMm: premier.hauteurMm,
    epaisseurMm: premier.epaisseurMm,
    rangees: premier.rangees,
    alveoles: premier.alveoles,
    rgb: hexVersRgb(premier.teinte.avant),
    yaw: 0.45,
    pitch: 0.42,
  });

  /** Inspection interactive 360° avec inertie douce au relâchement. */
  const dragRef = useRef({
    actif: false,
    x: 0,
    y: 0,
    yawOffset: 0,
    pitchOffset: 0,
    vyaw: 0,
    vpitch: 0,
  });
  const [enGlisser, setEnGlisser] = useState(false);
  const [aInspecte, setAInspecte] = useState(false);

  const montee = useSyncExternalStore(abonnerRien, () => true, () => false);
  const reduit = useSyncExternalStore(
    abonnerReduit,
    () => window.matchMedia(MQ_REDUIT).matches,
    () => false,
  );
  const anime = montee && !reduit;

  // Mise à jour en mode réduit (sans animation continue)
  useEffect(() => {
    if (anime) return;
    const f = FORMATS[affiche];
    webglStateRef.current = {
      longueurMm: f.longueurMm,
      hauteurMm: f.hauteurMm,
      epaisseurMm: f.epaisseurMm,
      rangees: f.rangees,
      alveoles: f.alveoles,
      rgb: hexVersRgb(f.teinte.avant),
      yaw: 0.48,
      pitch: 0.44,
    };
  }, [anime, affiche]);

  useEffect(() => {
    if (!anime) return;
    const el = section.current;
    const photoA = fondA.current;
    const photoB = fondB.current;
    if (!el || !photoA || !photoB) return;

    let raf = 0;
    let visible = false;
    let dernierAffiche = -1;
    let texturesPosees = "";
    let poseDepuis = performance.now();

    const appliquer = (position: number, maintenant: number) => {
      const e = etape(position, N);
      const a = FORMATS[e.index];
      const b = FORMATS[e.suivant];
      const c = interpolerCotes(a, b, e.t);
      const teinteHex = melangerCouleur(a.teinte.avant, b.teinte.avant, e.t);
      const rangeesInterp = a.rangees + (b.rangees - a.rangees) * e.t;

      el.style.setProperty("--suivant", e.t.toFixed(3));
      const cle = `${a.id}/${b.id}`;
      if (cle !== texturesPosees) {
        texturesPosees = cle;
        photoA.style.backgroundImage = photo(a);
        photoB.style.backgroundImage = photo(b);
      }

      const camBase = cadrage(maintenant, e.t);
      const d = dragRef.current;

      if (!d.actif) {
        d.yawOffset += d.vyaw;
        d.pitchOffset += d.vpitch;
        d.vyaw *= 0.93;
        d.vpitch *= 0.88;
        if (Math.abs(d.vyaw) < 0.0005) d.vyaw = 0;
        if (Math.abs(d.vpitch) < 0.0005) d.vpitch = 0;

        if (d.vpitch === 0 && Math.abs(d.pitchOffset) > 0.002) {
          d.pitchOffset *= 0.94;
          if (Math.abs(d.pitchOffset) <= 0.002) d.pitchOffset = 0;
        }
        d.pitchOffset = Math.max(-0.34, Math.min(0.65, d.pitchOffset));
      }

      // Caméra en radians : vue plongeante mettant en valeur les alvéoles 3D
      const baseYaw = (camBase.ry * Math.PI) / 180;
      const basePitch = ((-camBase.rx + 12) * Math.PI) / 180;

      webglStateRef.current = {
        longueurMm: c.longueurMm,
        hauteurMm: c.hauteurMm,
        epaisseurMm: c.epaisseurMm,
        rangees: rangeesInterp,
        alveoles: e.t < 0.5 ? a.alveoles : b.alveoles,
        rgb: hexVersRgb(teinteHex),
        yaw: baseYaw + d.yawOffset,
        pitch: Math.max(0.08, Math.min(1.22, basePitch + d.pitchOffset)),
      };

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
        if (
          !enPauseRef.current &&
          !dragRef.current.actif &&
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
      activeRef.current = visible && !document.hidden;
      if (visible && !document.hidden) {
        poseDepuis = performance.now();
        if (!raf) raf = requestAnimationFrame(boucle);
      }
    };

    const observateur = new IntersectionObserver(
      ([entree]) => {
        visible = entree.isIntersecting;
        relancer();
      },
      { threshold: 0.1 },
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

  const debutGlisser = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!anime) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const d = dragRef.current;
      d.actif = true;
      d.x = e.clientX;
      d.y = e.clientY;
      d.vyaw = 0;
      d.vpitch = 0;
      repitJusqua.current = performance.now() + REPIT_APRES_CHOIX_MS;
      setEnGlisser(true);
      setAInspecte(true);
    },
    [anime],
  );

  const pendantGlisser = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.actif) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    const stepYaw = -dx * 0.011;
    const stepPitch = dy * 0.008;
    d.yawOffset += stepYaw;
    d.pitchOffset = Math.max(-0.34, Math.min(0.65, d.pitchOffset + stepPitch));
    d.vyaw = stepYaw * 0.55;
    d.vpitch = stepPitch * 0.35;
    repitJusqua.current = performance.now() + REPIT_APRES_CHOIX_MS;
  }, []);

  const finGlisser = useCallback(() => {
    dragRef.current.actif = false;
    setEnGlisser(false);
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
        <div
          ref={fondA}
          className="formats-fond brightness-110"
          aria-hidden="true"
          style={anime ? undefined : { backgroundImage: photo(format) }}
        />
        {anime && (
          <div
            ref={fondB}
            className="formats-fond formats-fond-suivant brightness-110"
            aria-hidden="true"
          />
        )}

        <div className="mx-auto grid min-h-[92svh] w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-6 px-4 pt-24 pb-16 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-1 lg:items-center lg:gap-12 lg:py-20">
          {/* ── La fiche du format en place ── */}
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFD700]/85">
                {labels.surtitre}
              </p>
              {anime && (
                <button
                  type="button"
                  onClick={basculerPause}
                  aria-pressed={enPause}
                  aria-label={enPause ? labels.reprendre : labels.pause}
                  title={enPause ? labels.reprendre : labels.pause}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition-colors hover:border-[#FFD700]/60 hover:text-[#FFD700]"
                >
                  {enPause ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
            <h2 id="nos-formats-titre" className="sr-only">
              {labels.titre}
            </h2>

            <div key={format.id} className="formats-fiche mt-4 lg:mt-5">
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

            {/* Rail ordonné par famille : 4 Creux, 3 Double alvéoles, 3 Pleins — zéro bouton orphelin */}
            <div className="mt-6 space-y-2.5 lg:mt-8" role="group" aria-label={labels.titre}>
              {(["creux", "double", "plein"] as const).map((famille) => {
                const items = FORMATS.map((f, i) => ({ f, i })).filter(({ f }) => f.type === famille);
                return (
                  <div key={famille} className="space-y-1">
                    <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
                      {labels.types[famille]}
                    </span>
                    <ol
                      className={`grid gap-1.5 ${
                        items.length === 4 ? "grid-cols-4" : "grid-cols-3"
                      }`}
                    >
                      {items.map(({ f, i }) => {
                        const estActif = i === affiche;
                        return (
                          <li key={f.id}>
                            <button
                              type="button"
                              onClick={() => aller(i)}
                              aria-current={estActif ? "true" : undefined}
                              aria-label={`${labels.aller} ${lang === "fr" ? f.nom : f.nomEn}`}
                              className={`flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl border px-2 py-1.5 font-mono text-xs transition-all ${
                                estActif
                                  ? "border-[#FFD700] bg-[#FFD700] font-black text-[#002B5B] shadow-lg shadow-[#FFD700]/20"
                                  : "border-white/12 bg-white/[0.04] font-bold text-white/80 hover:border-white/30 hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              <span>{f.epaisseurCm} cm</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3 lg:mt-8">
              <Link
                href={`/${lang}/catalogue`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-brand-gold px-5 py-2.5 text-sm font-black text-[#002B5B] transition-shadow hover:shadow-xl hover:shadow-[#FFD700]/30"
              >
                <Boxes className="h-4 w-4" />
                <span>{labels.ctaCatalogue}</span>
              </Link>
              <Link
                href={`/${lang}/devis?produit=${encodeURIComponent(format.id)}`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border-2 border-white/25 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:border-white/60 hover:bg-white/10"
              >
                <span>{labels.ctaDevis}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* ── Scène WebGL 2 PBR 3D (vraies alvéoles, micro-grain béton & ombres douces) ── */}
          <div className="relative flex flex-col items-center">
            <div
              onPointerDown={debutGlisser}
              onPointerMove={pendantGlisser}
              onPointerUp={finGlisser}
              onPointerCancel={finGlisser}
              className={`relative aspect-[1.25/1] w-full max-w-[640px] select-none touch-pan-y ${
                anime ? (enGlisser ? "cursor-grabbing" : "cursor-grab") : ""
              }`}
            >
              <Bloc3DWebGL
                stateRef={webglStateRef}
                activeRef={activeRef}
                fallbackImage={`/images/produits-detoures/agglo-${format.id}.webp`}
                alt={nom}
              />

              {anime && !aInspecte && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#001D3D]/85 px-3.5 py-1.5 font-mono text-[11px] text-white/85 shadow-lg backdrop-blur-sm"
                >
                  <Move className="h-3.5 w-3.5 text-[#FFD700]" />
                  <span>{lang === "en" ? "Drag to inspect 360° in 3D" : "Glissez pour inspecter à 360°"}</span>
                </div>
              )}
            </div>

            {/* Barre de cotes architecturales nettes sous le bloc */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-bold text-[#FFD700]">
              <span className="rounded-full border border-[#FFD700]/35 bg-[#07162B]/80 px-3 py-1 backdrop-blur-sm">
                {labels.cotes.longueur} {format.longueurMm} mm
              </span>
              <span className="rounded-full border border-[#FFD700]/35 bg-[#07162B]/80 px-3 py-1 backdrop-blur-sm">
                {labels.cotes.hauteur} {format.hauteurMm} mm
              </span>
              <span className="rounded-full border border-[#FFD700]/35 bg-[#07162B]/80 px-3 py-1 backdrop-blur-sm">
                {labels.cotes.epaisseur} {format.epaisseurMm} mm
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
