// tests/chantier-scroll.test.ts — Le mur se monte-t-il dans l'ordre, et le
// compte tombe-t-il juste a chaque instant du defilement ?

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { monterLeMur } from '../src/lib/mur-agglos.ts';
import { AGGLOS_3D } from '../src/lib/catalogue-agglos.ts';
import {
  avancement,
  chapitre,
  compte,
  ordreDePose,
  piecesPosees,
  FIN_BLOC,
  FIN_POSE,
} from '../src/lib/chantier-scroll.ts';

const format = AGGLOS_3D.find((a) => a.id === '27') ?? AGGLOS_3D[0];
const panneau = monterLeMur(format, 5, 2);

describe('avancement dans la section collee', () => {
  test('vaut 0 tant que la section n a pas atteint le haut', () => {
    assert.equal(avancement(400, 2600, 1000), 0);
    assert.equal(avancement(0, 2600, 1000), 0);
  });

  test('vaut 1 quand l excedent est parcouru, et n en sort pas', () => {
    assert.equal(avancement(-1600, 2600, 1000), 1);
    assert.equal(avancement(-5000, 2600, 1000), 1);
  });

  test('est lineaire entre les deux', () => {
    assert.ok(Math.abs(avancement(-800, 2600, 1000) - 0.5) < 1e-9);
  });

  test('une section plus courte que la fenetre est finie des qu elle est en haut', () => {
    assert.equal(avancement(10, 600, 1000), 0);
    assert.equal(avancement(0, 600, 1000), 1);
  });
});

describe('chapitres', () => {
  test('bloc, puis rangs, puis metre', () => {
    assert.equal(chapitre(0), 'bloc');
    assert.equal(chapitre(FIN_BLOC - 0.01), 'bloc');
    assert.equal(chapitre(FIN_BLOC), 'rangs');
    assert.equal(chapitre(0.5), 'rangs');
    assert.equal(chapitre(0.6), 'metre');
    assert.equal(chapitre(1), 'metre');
  });
});

describe('pose des pieces', () => {
  const total = panneau.pieces.length;

  test('le panneau de dix agglos compte douze pieces, deux rangs croises', () => {
    assert.equal(panneau.agglos, 10);
    assert.equal(total, 12);
  });

  test('rien n est pose pendant le premier chapitre', () => {
    assert.equal(piecesPosees(0, total), 0);
    assert.equal(piecesPosees(FIN_BLOC, total), 0);
  });

  test('tout est pose a la fin de la pose, et le reste du defilement n ajoute rien', () => {
    assert.equal(piecesPosees(FIN_POSE, total), total);
    assert.equal(piecesPosees(1, total), total);
  });

  test('la pose est monotone et avance d une piece a la fois', () => {
    let precedent = 0;
    for (let p = 0; p <= 1.0001; p += 0.005) {
      const n = piecesPosees(p, total);
      assert.ok(n >= precedent, `recul a p=${p}`);
      assert.ok(n - precedent <= 1, `saut de ${n - precedent} pieces a p=${p}`);
      precedent = n;
    }
  });

  test('on pose du bas vers le haut, de gauche a droite', () => {
    const ordre = ordreDePose(panneau);
    assert.equal(ordre[0].rang, panneau.rangs - 1);
    assert.equal(ordre[0].x, 0);
    for (let i = 1; i < ordre.length; i += 1) {
      const a = ordre[i - 1];
      const b = ordre[i];
      assert.ok(b.rang < a.rang || (b.rang === a.rang && b.x > a.x));
    }
    assert.equal(ordre[ordre.length - 1].rang, 0);
  });
});

describe('compte', () => {
  test('rien de pose, rien de compte', () => {
    assert.deepEqual(compte(panneau, []), { agglos: 0, m2: 0 });
  });

  test('deux demi-blocs font un agglo', () => {
    const demis = panneau.pieces.filter((p) => p.demi).slice(0, 2);
    assert.equal(demis.length, 2);
    assert.equal(compte(panneau, demis).agglos, 1);
  });

  test('le panneau complet fait dix agglos et un metre carre', () => {
    const { agglos, m2 } = compte(panneau, ordreDePose(panneau));
    assert.equal(agglos, 10);
    assert.ok(Math.abs(m2 - 1) < 0.01, `m2 = ${m2}`);
  });

  test('un rang du bas fait deux agglos et un cinquieme de metre', () => {
    const rangBas = ordreDePose(panneau).slice(0, 2);
    const { agglos, m2 } = compte(panneau, rangBas);
    assert.equal(agglos, 2);
    assert.ok(Math.abs(m2 - 0.2) < 0.002, `m2 = ${m2}`);
  });
});
