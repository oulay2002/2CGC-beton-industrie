// src/lib/chantier-scroll.ts — Le defilement qui monte le mur.
//
// En page d'accueil, une section collee a l'ecran monte un metre carre de
// mur pendant que le visiteur defile : d'abord l'agglo seul, puis les rangs
// a joints croises, puis le compte. Tout ce qui s'y decide se decide ici,
// hors du DOM, pour pouvoir etre verifie : ou en est le visiteur dans la
// section, quel chapitre il lit, combien de pieces sont posees et ce
// qu'elles couvrent.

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

const borner = (v: number) => Math.min(1, Math.max(0, v));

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
 * Nombre de pieces posees a cet avancement. Rien avant la fin du premier
 * chapitre, tout a `FIN_POSE`, lineaire entre les deux.
 */
export function piecesPosees(p: number, total: number): number {
  if (total <= 0) return 0;
  const t = borner((p - FIN_BLOC) / (FIN_POSE - FIN_BLOC));
  return Math.min(total, Math.floor(t * total + 1e-9));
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
