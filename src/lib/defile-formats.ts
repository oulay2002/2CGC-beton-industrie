// src/lib/defile-formats.ts — Le defile des formats, au fil du temps.
//
// En page d'accueil, une section presente les formats d'agglos du catalogue
// l'un apres l'autre : un seul bloc en volume, qui change de cotes,
// d'alveoles et de teinte pour devenir le suivant, de lui-meme, a
// intervalle regulier, ou a la demande quand on choisit un format dans le
// rail. Tout ce qui s'y decide se decide ici, hors du DOM, pour pouvoir
// etre verifie : dans quel ordre les formats passent, ou en est le bloc
// entre deux formats a un instant donne, combien dure un passage, et
// comment les cotes et les teintes se melangent pendant ce passage.

import type { GeometrieAgglo, TypeAgglo } from './catalogue-agglos.ts';

/** Le temps qu'un format tient en place, lisible, avant de passer au suivant. */
export const DUREE_TENUE_MS = 3600;
/** Le temps du passage d'un format au suivant. */
export const DUREE_PASSAGE_MS = 1100;
/** Chaque format saute en plus, quand on en traverse plusieurs d'un coup. */
export const DUREE_PAR_FORMAT_TRAVERSE_MS = 220;
/** Apres un choix dans le rail, le defile automatique attend avant de reprendre. */
export const REPIT_APRES_CHOIX_MS = 9000;

/** Les creux d'abord, les plus demandes ; puis les double alveoles ; puis les
 *  pleins. Dans chaque famille, du plus epais au plus mince. */
const ORDRE_TYPES: TypeAgglo[] = ['creux', 'double', 'plein'];

const borner = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Depart et arrivee en douceur, sans a-coup. */
const lisser = (t: number) => t * t * (3 - 2 * t);
const modulo = (v: number, n: number) => ((v % n) + n) % n;

/**
 * Derriere le bloc en volume, une photo de la cour de Daloa, un bloc reel
 * pose au sol : celle qui ressemble le plus au format en place. Trois
 * photos existent a ce jour : un creux de belle epaisseur sur la terre, un
 * double alveoles dans l'herbe, un creux mince sur le gravier. Aucun plein
 * n'a encore ete photographie au sol : il emprunte la photo du creux.
 */
export function photoSol(f: Pick<GeometrieAgglo, 'type' | 'epaisseurMm'>): string {
  const nom =
    f.type === 'double' ? 'bloc-11' : f.type === 'creux' && f.epaisseurMm <= 120 ? 'bloc-12' : 'bloc-10';
  return `/images/produits/photos-site/${nom}.jpg`;
}

export function ordonnerFormats<T extends Pick<GeometrieAgglo, 'type' | 'epaisseurMm'>>(
  formats: T[],
): T[] {
  return [...formats].sort(
    (a, b) =>
      ORDRE_TYPES.indexOf(a.type) - ORDRE_TYPES.indexOf(b.type) || b.epaisseurMm - a.epaisseurMm,
  );
}

/**
 * Un deplacement du bloc d'une position a une autre, dans le temps.
 *
 * La position se compte en formats : 2 est le troisieme format en place,
 * 2,5 est a mi-chemin entre le troisieme et le quatrieme. Elle peut depasser
 * le nombre de formats, le defile boucle.
 */
export interface Trajet {
  depart: number;
  arrivee: number;
  debutMs: number;
  dureeMs: number;
}

/** Le temps d'un passage : un format, ou plusieurs traverses d'un coup. */
export function dureePassage(ecart: number): number {
  const formats = Math.abs(ecart);
  if (formats === 0) return 0;
  return DUREE_PASSAGE_MS + DUREE_PAR_FORMAT_TRAVERSE_MS * Math.max(0, formats - 1);
}

/** Ou en est le bloc sur son trajet a cet instant. */
export function positionSur(trajet: Trajet, maintenantMs: number): number {
  if (trajet.dureeMs <= 0) return trajet.arrivee;
  const u = borner((maintenantMs - trajet.debutMs) / trajet.dureeMs);
  return lerp(trajet.depart, trajet.arrivee, lisser(u));
}

export function trajetFini(trajet: Trajet, maintenantMs: number): boolean {
  return maintenantMs >= trajet.debutMs + trajet.dureeMs;
}

/**
 * Le trajet le plus court d'une position vers un format : le defile boucle,
 * on ne retraverse pas tout le catalogue pour revenir d'un cran en arriere.
 */
export function trajetVers(
  depart: number,
  index: number,
  n: number,
  maintenantMs: number,
): Trajet {
  if (n <= 0) return { depart, arrivee: depart, debutMs: maintenantMs, dureeMs: 0 };
  const base = modulo(depart, n);
  let ecart = modulo(index - base, n);
  if (ecart > n / 2) ecart -= n;
  const arrivee = depart + ecart;
  return { depart, arrivee, debutMs: maintenantMs, dureeMs: dureePassage(ecart) };
}

/** Ou en est le defile : le format en place, le suivant, et le passage de l'un a l'autre. */
export interface Etape {
  index: number;
  suivant: number;
  /** 0 tant que le format tient en place, puis de 0 a 1 pendant le passage au suivant. */
  t: number;
}

export function etape(position: number, n: number): Etape {
  if (n <= 1) return { index: 0, suivant: 0, t: 0 };
  const base = Math.floor(position);
  const t = position - base;
  if (t < 1e-9) return { index: modulo(base, n), suivant: modulo(base + 1, n), t: 0 };
  return { index: modulo(base, n), suivant: modulo(base + 1, n), t };
}

/** Le format dont on lit la fiche : on bascule a mi-passage. */
export function formatAffiche(e: Etape): number {
  return e.t < 0.5 ? e.index : e.suivant;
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

/** Periode du lent va-et-vient de la camera autour du bloc. */
const PERIODE_CAMERA_MS = 16000;

/**
 * La camera tourne lentement autour du bloc, sans jamais s'arreter, et
 * marque chaque passage d'un leger mouvement, comme si on tournait le bloc
 * dans ses mains pour prendre le suivant.
 */
export function cadrage(maintenantMs: number, t: number): Cadrage {
  const k = borner(t);
  const phase = (2 * Math.PI * maintenantMs) / PERIODE_CAMERA_MS;
  return {
    rx: -15 + 2 * Math.sin(phase * 0.5) - 2 * Math.sin(Math.PI * k),
    ry: 25 + 7 * Math.sin(phase) + 5 * Math.sin(Math.PI * k),
  };
}
