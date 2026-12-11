"use client";

import type { Locale } from "@/lib/dictionaries";

interface ApercuMurChantierProps {
  lang: Locale;
  longueurM: number;
  hauteurM: number;
  mode: "mur" | "paves";
  teinteBloc: string;
  teinteOmbre: string;
  margePct: number;
  blocsNets: number;
  blocsMarge: number;
  poidsTotalKg: number | null;
  camions15t: number | null;
}

/**
 * Aperçu architectural temps réel du mur d'agglos (appareil en quinconce)
 * ou de la surface pavée, sur fond « Heure bleue » avec cotes en or.
 */
export default function ApercuMurChantier({
  lang,
  longueurM,
  hauteurM,
  mode,
  teinteBloc,
  teinteOmbre,
  margePct,
  blocsNets,
  blocsMarge,
  poidsTotalKg,
  camions15t,
}: ApercuMurChantierProps) {
  const isEn = lang === "en";
  const L = Math.max(0.5, Math.min(longueurM || 0, 100));
  const H = Math.max(0.4, Math.min(hauteurM || 0, 20));

  // Nombre réel d'assises et de blocs par rangée (agglo 450x200 + joint 15mm)
  const rangeesReelles = mode === "mur" ? Math.max(1, Math.round(H / 0.215)) : Math.max(1, Math.round(H / 0.24));
  const blocsParRangeeReels = mode === "mur" ? Math.max(1, Math.round(L / 0.465)) : Math.max(1, Math.round(L / 0.24));

  // Pour rester lisible en SVG même sur de grands chantiers (ex. 60 m),
  // on plafonne la grille dessinée tout en gardant le ratio L / H fidèle.
  const maxCols = mode === "mur" ? 18 : 20;
  const maxRows = mode === "mur" ? 12 : 12;
  const cols = Math.max(2, Math.min(maxCols, blocsParRangeeReels));
  const rows = Math.max(2, Math.min(maxRows, rangeesReelles));

  const W = 560;
  const H_SVG = 250;
  const padX = 56;
  const padTop = 34;
  const padBottom = 42;
  const zoneW = W - padX * 2;
  const zoneH = H_SVG - padTop - padBottom;

  // Respecter les proportions L / H dans la zone disponible
  const ratioSurface = Math.min(4.2, Math.max(0.55, L / H));
  let drawW = zoneW;
  let drawH = drawW / ratioSurface;
  if (drawH > zoneH) {
    drawH = zoneH;
    drawW = drawH * ratioSurface;
  }
  const ox = (W - drawW) / 2;
  const oy = padTop + (zoneH - drawH);

  const cellW = drawW / cols;
  const cellH = drawH / rows;
  const gap = Math.max(1.2, Math.min(2.6, cellW * 0.06));

  const totalDessines = cols * rows;
  const nbMargeDessines = margePct > 0 ? Math.max(1, Math.round((totalDessines * margePct) / 100)) : 0;

  // Construire les rectangles de blocs (en quinconce pour les agglos)
  const cellules: Array<{ key: string; x: number; y: number; w: number; h: number; estMarge: boolean }> = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const decalage = mode === "mur" && r % 2 === 1 ? cellW * 0.5 : 0;
    const y = oy + drawH - (r + 1) * cellH + gap / 2;
    const h = Math.max(2, cellH - gap);

    if (decalage > 0) {
      // Demi-bloc d'angle à gauche
      cellules.push({
        key: `${r}-start`,
        x: ox + gap / 2,
        y,
        w: Math.max(2, decalage - gap),
        h,
        estMarge: false,
      });
    }

    for (let c = 0; c < cols; c++) {
      const xStart = ox + c * cellW + decalage;
      if (xStart >= ox + drawW - 1) continue;
      const w = Math.min(cellW, ox + drawW - xStart) - gap;
      if (w <= 1.5) continue;
      const estMarge = idx >= totalDessines - nbMargeDessines;
      cellules.push({
        key: `${r}-${c}`,
        x: xStart + gap / 2,
        y,
        w,
        h,
        estMarge,
      });
      idx += 1;
    }
  }

  return (
    <div className="grain mb-8 overflow-hidden rounded-3xl border border-white/10 bg-[#07162B] p-5 text-white shadow-xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#FFD700]" aria-hidden="true" />
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFD700]">
            {mode === "mur"
              ? isEn
                ? "Live Masonry Elevation"
                : "Élévation du mur en temps réel"
              : isEn
                ? "Live Paving Surface"
                : "Calepinage pavés en temps réel"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-white/75">
          <span>
            {rangeesReelles} {mode === "mur" ? (isEn ? "courses" : "assises") : (isEn ? "rows" : "rangées")}
          </span>
          <span className="text-white/30">·</span>
          <span>
            {blocsParRangeeReels} / {isEn ? "row" : "rangée"}
          </span>
          {poidsTotalKg !== null && poidsTotalKg > 0 && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-[#FFD700]">
                {(poidsTotalKg / 1000).toLocaleString(isEn ? "en-US" : "fr-FR", {
                  maximumFractionDigits: 1,
                })}{" "}
                t ({camions15t} {isEn ? "truck(s) 15 t" : "camion(s) 15 t"})
              </span>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 w-full">
        <svg
          viewBox={`0 0 ${W} ${H_SVG}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label={
            isEn
              ? `Visual scale preview of ${L}m by ${H}m`
              : `Aperçu à l'échelle de ${L} m sur ${H} m`
          }
        >
          {/* Ligne de sol */}
          <line
            x1={24}
            y1={oy + drawH + 1}
            x2={W - 24}
            y2={oy + drawH + 1}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.5"
          />

          {/* Cadre de fond mortier */}
          <rect
            x={ox}
            y={oy}
            width={drawW}
            height={drawH}
            rx={2}
            fill="rgba(0, 15, 36, 0.75)"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth="1"
          />

          {/* Blocs / pavés */}
          {cellules.map((cell) => (
            <rect
              key={cell.key}
              x={cell.x}
              y={cell.y}
              width={cell.w}
              height={cell.h}
              rx={mode === "paves" ? 2 : 1}
              fill={cell.estMarge ? "#FFD700" : teinteBloc}
              fillOpacity={cell.estMarge ? 0.85 : 0.92}
              stroke={cell.estMarge ? "#07162B" : teinteOmbre}
              strokeWidth="0.7"
            />
          ))}

          {/* Cote Horizontale (Longueur) */}
          <g stroke="#FFD700" strokeWidth="1" opacity="0.85">
            <line x1={ox} y1={oy + drawH + 16} x2={ox + drawW} y2={oy + drawH + 16} />
            <line x1={ox} y1={oy + drawH + 11} x2={ox} y2={oy + drawH + 21} />
            <line x1={ox + drawW} y1={oy + drawH + 11} x2={ox + drawW} y2={oy + drawH + 21} />
          </g>
          <text
            x={ox + drawW / 2}
            y={oy + drawH + 33}
            textAnchor="middle"
            className="font-mono"
            fontSize="11.5"
            fontWeight="700"
            fill="#FFD700"
          >
            L = {longueurM.toLocaleString(isEn ? "en-US" : "fr-FR")} m
          </text>

          {/* Cote Verticale (Hauteur / Largeur) */}
          <g stroke="#FFD700" strokeWidth="1" opacity="0.85">
            <line x1={ox - 16} y1={oy} x2={ox - 16} y2={oy + drawH} />
            <line x1={ox - 21} y1={oy} x2={ox - 11} y2={oy} />
            <line x1={ox - 21} y1={oy + drawH} x2={ox - 11} y2={oy + drawH} />
          </g>
          <text
            x={ox - 24}
            y={oy + drawH / 2}
            textAnchor="middle"
            transform={`rotate(-90 ${ox - 24} ${oy + drawH / 2})`}
            className="font-mono"
            fontSize="11.5"
            fontWeight="700"
            fill="#FFD700"
          >
            {mode === "mur" ? "H" : "l"} = {hauteurM.toLocaleString(isEn ? "en-US" : "fr-FR")} m
          </text>
        </svg>
      </div>

      {/* Légende */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-[11px] text-white/70">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-4 rounded-[2px] border border-white/25"
              style={{ backgroundColor: teinteBloc }}
            />
            <span>
              {isEn ? "Net units" : "Blocs nets"} ({blocsNets})
            </span>
          </span>
          {margePct > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[#FFD700]">
              <span className="inline-block h-2.5 w-4 rounded-[2px] bg-[#FFD700]" />
              <span>
                {isEn ? `Safety margin +${margePct}%` : `Marge casse +${margePct} %`} (+{blocsMarge})
              </span>
            </span>
          )}
        </div>
        <span className="font-mono text-white/50">
          {mode === "mur"
            ? isEn
              ? "15 mm mortar joints included"
              : "Joints mortier 15 mm inclus"
            : isEn
              ? "Interlocking pattern"
              : "Pose autobloquante"}
        </span>
      </div>
    </div>
  );
}
