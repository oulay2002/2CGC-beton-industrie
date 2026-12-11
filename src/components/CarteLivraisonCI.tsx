"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileSpreadsheet, MapPin, Truck } from "lucide-react";
import { ZONES, livraisonDeZone, phraseTransport, type ZoneData } from "@/lib/zones-data";
import type { Locale } from "@/lib/dictionaries";

interface CarteLivraisonCIProps {
  lang: Locale;
  siegeLabel: string;
}

// Projection equirectangulaire sur l'emprise reelle de la Cote d'Ivoire
// (lat 4.3°N -> 10.6°N, lng -8.6°W -> -2.5°W) dans un viewBox 520x500.
const LNG_MIN = -8.7;
const LNG_MAX = -2.4;
const LAT_MIN = 4.3;
const LAT_MAX = 10.6;
const W = 520;
const H = 500;
const PAD = 38;

function projeter(lat: number, lng: number): { x: number; y: number } {
  const x = PAD + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (W - PAD * 2);
  const y = PAD + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (H - PAD * 2);
  return { x, y };
}

// Courbe quadratique legere entre Daloa et une ville pour evoquer un axe routier.
function cheminArc(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const courbure = Math.min(28, len * 0.14);
  const cx = mx - (dy / len) * courbure;
  const cy = my + (dx / len) * courbure;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

// Villes majeures mises en avant sur la carte (Daloa + axes principaux)
const SLUGS_CARTE = [
  "daloa",
  "issia",
  "vavoua",
  "bouafle",
  "gagnoa",
  "soubre",
  "duekoue",
  "man",
  "yamoussoukro",
  "san-pedro",
  "bouake",
  "abidjan",
  "korhogo",
];

function tarifCourt(zone: ZoneData, lang: Locale): string {
  const l = livraisonDeZone(zone);
  if (!l) return lang === "en" ? "On quote" : "Sur devis";
  if (l.tarifParCamion === 0) return lang === "en" ? "Free" : "Offerte";
  return `${l.tarifParCamion.toLocaleString(lang === "en" ? "en-US" : "fr-FR")} FCFA`;
}

export default function CarteLivraisonCI({ lang, siegeLabel }: CarteLivraisonCIProps) {
  const isEn = lang === "en";

  const points = useMemo(() => {
    const selection = SLUGS_CARTE.map((slug) => ZONES.find((z) => z.slug === slug)).filter(
      (z): z is ZoneData => z !== undefined,
    );
    return selection.map((zone) => ({
      zone,
      pos: projeter(zone.lat, zone.lng),
    }));
  }, []);

  const daloaPoint = points.find((p) => p.zone.slug === "daloa") ?? points[0];
  const [actifSlug, setActifSlug] = useState<string>("abidjan");

  const actif = points.find((p) => p.zone.slug === actifSlug) ?? daloaPoint;
  const transportTexte = phraseTransport(actif.zone)[lang];

  return (
    <div className="grain relative mt-10 overflow-hidden rounded-3xl border border-white/10 bg-[#07162B] text-white shadow-2xl shadow-[#001D3D]/20">
      <div className="grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* ── Carte vectorielle nocturne "Heure bleue" ── */}
        <div className="relative flex flex-col justify-between p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD700]/30 bg-[#001D3D]/80 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#FFD700]">
              <span className="h-2 w-2 rounded-full bg-[#FFD700] animate-pulse" aria-hidden="true" />
              <span>{isEn ? "Daloa Plant · Delivery Network" : "Usine de Daloa · Axes routiers"}</span>
            </div>
            <span className="font-mono text-[11px] text-white/55">
              6.88° N · 6.45° W
            </span>
          </div>

          <div className="relative mx-auto my-4 w-full max-w-[500px]">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full select-none"
              role="img"
              aria-label={
                isEn
                  ? "Interactive delivery corridor map from 2CGC plant in Daloa across Côte d'Ivoire"
                  : "Carte interactive des axes de livraison 2CGC depuis l'usine de Daloa en Côte d'Ivoire"
              }
            >
              <defs>
                <radialGradient id="daloaGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFD700" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
                </radialGradient>
                <filter id="goldSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Grille technique blueprint */}
              {[100, 200, 300, 400].map((v) => (
                <g key={v} stroke="rgba(255,255,255,0.05)" strokeWidth="1">
                  <line x1={v} y1={24} x2={v} y2={H - 24} />
                  <line x1={24} y1={v} x2={W - 24} y2={v} />
                </g>
              ))}

              {/* Silhouette stylisee de la Cote d'Ivoire */}
              <path
                d="M 88 90 L 185 74 L 295 82 L 422 92 L 448 165 L 430 250 L 456 340 L 446 410 L 385 415 L 310 426 L 222 444 L 130 462 L 90 422 L 74 335 L 62 238 L 78 160 Z"
                fill="rgba(0, 43, 91, 0.35)"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />

              {/* Halo or autour de Daloa */}
              <circle cx={daloaPoint.pos.x} cy={daloaPoint.pos.y} r="58" fill="url(#daloaGlow)" />

              {/* Axes routiers depuis Daloa */}
              {points
                .filter((p) => p.zone.slug !== "daloa")
                .map(({ zone, pos }) => {
                  const estActif = zone.slug === actif.zone.slug;
                  const d = cheminArc(daloaPoint.pos, pos);
                  return (
                    <g key={`route-${zone.slug}`}>
                      <path
                        d={d}
                        fill="none"
                        stroke={estActif ? "#FFD700" : "rgba(255, 255, 255, 0.16)"}
                        strokeWidth={estActif ? 2.6 : 1.1}
                        strokeDasharray={estActif ? "6 4" : undefined}
                        filter={estActif ? "url(#goldSoftGlow)" : undefined}
                        className={estActif ? "carte-axe-actif" : "transition-all duration-300"}
                      />
                    </g>
                  );
                })}

              {/* Points villes cliquables */}
              {points.map(({ zone, pos }) => {
                const estDaloa = zone.slug === "daloa";
                const estActif = zone.slug === actif.zone.slug;
                const labelOffsetY =
                  zone.slug === "bouafle" || zone.slug === "yamoussoukro"
                    ? -12
                    : zone.slug === "issia" || zone.slug === "gagnoa"
                      ? 17
                      : -11;

                return (
                  <g
                    key={zone.slug}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setActifSlug(zone.slug)}
                    onMouseEnter={() => setActifSlug(zone.slug)}
                    className="cursor-pointer outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={`${zone.name} (${zone.distanceFromDaloa} km)`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActifSlug(zone.slug);
                      }
                    }}
                  >
                    {/* Zone de clic elargie */}
                    <circle r="16" fill="transparent" />

                    {(estDaloa || estActif) && (
                      <circle
                        r={estDaloa ? 12 : 10}
                        fill="none"
                        stroke="#FFD700"
                        strokeOpacity={estDaloa ? 0.5 : 0.45}
                        strokeWidth="1.5"
                      />
                    )}

                    <circle
                      r={estDaloa ? 6.5 : estActif ? 5.5 : 3.8}
                      fill={estDaloa || estActif ? "#FFD700" : "#FFFFFF"}
                      fillOpacity={estDaloa || estActif ? 1 : 0.72}
                      stroke="#07162B"
                      strokeWidth="1.5"
                    />

                    <text
                      x={estDaloa ? -10 : 0}
                      y={estDaloa ? -14 : labelOffsetY}
                      textAnchor={estDaloa ? "end" : "middle"}
                      className="font-mono transition-colors"
                      fontSize={estDaloa || estActif ? "11.5" : "10"}
                      fontWeight={estDaloa || estActif ? "700" : "500"}
                      fill={estDaloa || estActif ? "#FFD700" : "rgba(255,255,255,0.72)"}
                    >
                      {zone.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-center font-mono text-[11px] text-white/55">
            {isEn
              ? "Select a city on the map to inspect transport terms"
              : "Survolez ou cliquez une ville pour consulter l'axe et le tarif camion 15 t"}
          </p>
        </div>

        {/* ── Fiche logistique façon bon de livraison + sélecteur rapide ── */}
        <div className="flex flex-col justify-between border-t border-white/10 bg-[#001D3D]/85 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFD700]">
                  {actif.zone.region}
                </p>
                <h3 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">
                  {actif.zone.name}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD700]/30 bg-[#07162B] px-3 py-1.5 font-mono text-xs font-bold text-[#FFD700]">
                <MapPin className="h-3.5 w-3.5" />
                {actif.zone.distanceFromDaloa === 0
                  ? siegeLabel
                  : `${actif.zone.distanceFromDaloa} km`}
              </span>
            </div>

            <div className="mt-5 rounded-2xl border border-white/10 bg-[#07162B]/80 p-4">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-white/60">
                <Truck className="h-3.5 w-3.5 text-[#FFD700]" />
                <span>{isEn ? "15 t crane-truck transport" : "Transport camion-grue 15 t"}</span>
              </div>
              <p className="mt-2 font-mono text-base font-bold text-[#FFD700]">
                {transportTexte}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-white/75">
              {actif.zone.description[lang]}
            </p>

            {/* Sélecteur rapide des villes clés */}
            <div className="mt-6">
              <p className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-white/55">
                {isEn ? "Main destinations" : "Destinations principales"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {points.map(({ zone }) => {
                  const estActif = zone.slug === actif.zone.slug;
                  return (
                    <button
                      key={zone.slug}
                      type="button"
                      onClick={() => setActifSlug(zone.slug)}
                      aria-pressed={estActif}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        estActif
                          ? "bg-[#FFD700] text-[#002B5B]"
                          : "border border-white/15 bg-white/5 text-white/80 hover:border-white/35 hover:bg-white/10"
                      }`}
                    >
                      <span>{zone.name}</span>
                      <span
                        className={`ml-1.5 font-mono text-[10px] ${
                          estActif ? "text-[#002B5B]/75" : "text-white/50"
                        }`}
                      >
                        {tarifCourt(zone, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href={`/${lang}/zones/${actif.zone.slug}`}
              className="group inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-shadow hover:shadow-lg hover:shadow-[#FFD700]/30"
            >
              <span>{isEn ? `Delivery in ${actif.zone.name}` : `Livraison à ${actif.zone.name}`}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href={`/${lang}/devis`}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-white/60 hover:bg-white/10"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#FFD700]" />
              <span>{isEn ? "Quote" : "Devis"}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
