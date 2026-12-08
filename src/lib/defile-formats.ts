// src/lib/defile-formats.ts — Le defile des formats, au defilement.
//
// En page d'accueil, une section collee a l'ecran presente les formats
// d'agglos du catalogue l'un apres l'autre : un seul bloc en volume, qui
// change de cotes, d'alveoles et de teinte a mesure que le visiteur defile.
// Tout ce qui s'y decide se decide ici, hors du DOM, pour pouvoir etre
// verifie : dans quel ordre les formats passent, lequel tient en place a un
// avancement donne, ou en est le passage au suivant, et comment les cotes et
// les teintes se melangent pendant ce passage.

import type { GeometrieAgglo, TypeAgglo } from './catalogue-agglos.ts';

/** Part de chaque etape pendant laquelle le format tient en place, lisible. */
export const PART_TENUE = 0.58;

/** Les creux d'abord, les plus demandes ; puis les double alveoles ; puis les
 *  pleins. Dans chaque famille, du plus epais au plus mince. */
const ORDRE_TYPES: TypeAgglo[] = ['creux', 'double', 'plein'];

const borner = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Depart et arrivee en douceur, sans a-coup. */
const lisser = (t: number) => t * t * (3 - 2 * t);

export function ordonnerFormats<T extends Pick<GeometrieAgglo, 'type' | 'epaisseurMm'>>(
  formats: T[],
): T[] {
  return [...formats].sort(
    (a, b) =>
      ORDRE_TYPES.indexOf(a.type) - ORDRE_TYPES.indexOf(b.type) || b.epaisseurMm - a.epaisseurMm,
  );
}

/** Ou en est le defile : le format en place, le suivant, et le passage de l'un a l'autre. */
export interface Etape {
  index: number;
  suivant: number;
  /** 0 tant que le format tient en place, puis de 0 a 1 pendant le passage au suivant. */
  t: number;
}

/**
 * Chaque format recoit une part egale du defilement. Il tient en place
 * pendant `PART_TENUE` de cette part, puis se change en le suivant sur le
 * reste. Le dernier tient jusqu'au bout.
 */
export function etape(p: number, n: number): Etape {
  if (n <= 1) return { index: 0, suivant: 0, t: 0 };
  const q = borner(p);
  const index = Math.min(n - 1, Math.floor(q * n));
  if (index === n - 1) return { index, suivant: index, t: 0 };
  const u = q * n - index;
  const t = u <= PART_TENUE ? 0 : lisser((u - PART_TENUE) / (1 - PART_TENUE));
  return { index, suivant: index + 1, t };
}

/** Le format dont on lit la fiche : on bascule a mi-passage. */
export function formatAffiche(e: Etape): number {
  return e.t < 0.5 ? e.index : e.suivant;
}

/** L'avancement qui place un format au milieu de son temps de tenue. */
export function avancementVers(index: number, n: number): number {
  if (n <= 1) return 0;
  return borner((index + PART_TENUE / 2) / n);
}

export interface Cotes {
  longueurMm: number;
  hauteurMm: number;
  epaisseurMm: number;
}

export function interpolerCotes(a: Cotes, b: Cotes, t: number): Cotes {
  const k = borner(t);
  return {
    longueurMm: lerp(a.longueurMm, b.longueurMm, k),
    hauteurMm: lerp(a.hauteurMm, b.hauteurMm, k),
    epaisseurMm: lerp(a.epaisseurMm, b.epaisseurMm, k),
  };
}

/** Melange deux couleurs `#rrggbb`. */
export function melangerCouleur(a: string, b: string, t: number): string {
  const k = borner(t);
  const lire = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ca = lire(a);
  const cb = lire(b);
  return (
    '#' +
    ca
      .map((v, i) =>
        Math.round(lerp(v, cb[i], k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** Ou se tient la camera, en degres. */
export interface Cadrage {
  /** Inclinaison. Negative, on voit le dessus. */
  rx: number;
  /** Rotation autour de la verticale. Positive, on voit le bout gauche. */
  ry: number;
}

/**
 * La camera tourne lentement autour du bloc sur toute la course, et marque
 * chaque passage d'un leger mouvement, comme si on tournait le bloc dans
 * ses mains pour prendre le suivant.
 */
export function cadrage(p: number, n: number): Cadrage {
  const q = borner(p);
  const e = etape(q, n);
  return {
    rx: -15 - 2 * Math.sin(Math.PI * e.t),
    ry: lerp(34, 16, q) + 5 * Math.sin(Math.PI * e.t),
  };
}
