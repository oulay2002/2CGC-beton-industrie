// src/lib/chantier-scroll.ts — Le defilement qui monte le mur.
//
// En page d'accueil, une section collee a l'ecran monte un metre carre de
// mur pendant que le visiteur defile : d'abord l'agglo seul, vu de pres, puis
// la camera recule et les autres pieces descendent se poser, a joints
// croises, puis le compte. Tout ce qui s'y decide se decide ici, hors du DOM,
// pour pouvoir etre verifie : ou en est le visiteur dans la section, quel
// chapitre il lit, ou en est la chute de chaque piece, ou se tient la camera,
// et ce que les pieces posees couvrent.

import type { Panneau, PieceMur } from './mur-agglos.ts';

/** Les trois temps de la section. */
export type Chapitre = 'bloc' | 'rangs' | 'metre';

/** Part du defilement pendant laquelle on regarde l'agglo seul. */
export const FIN_BLOC = 0.18;
/** Part du defilement a laquelle la derniere piece est posee. */
export const FIN_POSE = 0.72;
/** Part a laquelle le texte passe du rang au metre carre : les trois
 *  dernieres pieces se posent pendant qu'on le lit. */
export const DEBUT_METRE = 0.6;
/** Part a laquelle la camera commence a reculer de l'agglo seul. */
export const DEBUT_RECUL = 0.03;
/**
 * Chaque piece tombe pendant autant de creneaux de pose : les chutes se
 * chevauchent, et le mur monte d'un mouvement continu plutot que piece a
 * piece.
 */
export const RECOUVREMENT_CHUTE = 2.5;

const borner = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Depart et arrivee en douceur, sans a-coup. */
const lisser = (t: number) => t * t * (3 - 2 * t);

/**
 * Avancement dans une section collee, de 0 a 1.
 *
 * La section mesure plus haut que la fenetre ; son contenu reste colle en
 * haut pendant que le visiteur traverse l'excedent. L'avancement est la part
 * de cet excedent deja parcourue.
 *
 * @param haut           Bord haut de la section par rapport a la fenetre, en px.
 * @param hauteur        Hauteur totale de la section, en px.
 * @param hauteurFenetre Hauteur de la fenetre, en px.
 */
export function avancement(haut: number, hauteur: number, hauteurFenetre: number): number {
  const course = hauteur - hauteurFenetre;
  if (course <= 0) return haut <= 0 ? 1 : 0;
  return borner(-haut / course);
}

export function chapitre(p: number): Chapitre {
  if (p < FIN_BLOC) return 'bloc';
  if (p < DEBUT_METRE) return 'rangs';
  return 'metre';
}

/**
 * Ou en est la chute d'une piece, de 0 (encore en l'air) a 1 (posee).
 *
 * La premiere piece est l'agglo du premier chapitre : elle est la des le
 * depart. Les suivantes se posent a intervalles reguliers entre la fin du
 * premier chapitre et `FIN_POSE`, chacune tombant pendant plusieurs
 * creneaux, si bien que la suivante part avant que la precedente n'arrive.
 *
 * @param i     Rang de la piece dans l'ordre de pose.
 * @param total Nombre de pieces du panneau.
 */
export function avancementPiece(p: number, i: number, total: number): number {
  if (i <= 0 || total <= 1) return 1;
  const creneau = (FIN_POSE - FIN_BLOC) / (total - 1);
  const fin = FIN_BLOC + i * creneau;
  const duree = creneau * RECOUVREMENT_CHUTE;
  return borner((p - (fin - duree)) / duree);
}

/**
 * Nombre de pieces posees a cet avancement : une pendant le premier
 * chapitre, toutes a `FIN_POSE`, et une de plus a chaque creneau entre les
 * deux.
 */
export function piecesPosees(p: number, total: number): number {
  if (total <= 0) return 0;
  let n = 0;
  for (let i = 0; i < total; i += 1) {
    if (avancementPiece(p, i, total) >= 1 - 1e-9) n += 1;
  }
  return n;
}

/** Ou se tient la camera a cet avancement. */
export interface Cadrage {
  /** Grossissement de la scene : pres de l'agglo seul au depart, 1 sur le mur. */
  zoom: number;
  /** Part du recentrage sur la premiere piece, de 1 (centree) a 0 (le mur). */
  recul: number;
  /** Inclinaison de la camera, en degres. Negative, on voit le dessus. */
  rx: number;
  /** Rotation autour de la verticale, en degres. Positive, on voit le bout gauche. */
  ry: number;
}

/**
 * La camera : d'abord sur l'agglo seul, de trois quarts comme sur la photo
 * d'ou viennent ses faces ; elle recule pendant le premier chapitre ; une
 * fois la derniere piece posee, elle se redresse face au mur, pour que le
 * metre carre se lise d'un coup.
 *
 * @param zoomDepart Grossissement sur l'agglo seul ; moindre sur un petit
 *                   ecran, ou les cotes n'auraient pas la place.
 */
export function cadrage(p: number, zoomDepart = 2.1): Cadrage {
  const recule = lisser(borner((p - DEBUT_RECUL) / (FIN_BLOC - DEBUT_RECUL)));
  const face = lisser(borner((p - FIN_POSE) / (1 - FIN_POSE)));
  return {
    zoom: lerp(zoomDepart, 1, recule) * lerp(1, 0.94, face),
    recul: 1 - recule,
    rx: lerp(lerp(-22, -12, recule), -7, face),
    ry: lerp(lerp(36, 22, recule), 10, face),
  };
}

/**
 * L'ordre de pose : du bas vers le haut, de gauche a droite, comme un macon.
 * `monterLeMur` compte les rangs depuis le haut ; on les retourne.
 */
export function ordreDePose(panneau: Panneau): PieceMur[] {
  return [...panneau.pieces].sort(
    (a, b) => b.rang - a.rang || a.x - b.x,
  );
}

/** Ce que les pieces posees representent : agglos entiers et metres carres. */
export function compte(panneau: Panneau, posees: PieceMur[]): { agglos: number; m2: number } {
  const agglos = posees.reduce((s, piece) => s + (piece.demi ? 0.5 : 1), 0);
  const m2 = panneau.agglos > 0 ? (panneau.surfaceM2 * agglos) / panneau.agglos : 0;
  return { agglos, m2 };
}
