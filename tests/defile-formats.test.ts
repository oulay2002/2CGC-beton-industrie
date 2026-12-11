// tests/defile-formats.test.ts — Les formats defilent-ils dans l'ordre, en
// boucle, sans saut, et la fiche lue est-elle toujours celle du bloc montre ?

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { AGGLOS_3D } from '../src/lib/catalogue-agglos.ts';
import {
  cadrage,
  dureePassage,
  etape,
  formatAffiche,
  interpolerCotes,
  melangerCouleur,
  ordonnerFormats,
  photoSol,
  positionSur,
  trajetFini,
  trajetVers,
  DUREE_PASSAGE_MS,
  DUREE_PAR_FORMAT_TRAVERSE_MS,
} from '../src/lib/defile-formats.ts';

const formats = ordonnerFormats(AGGLOS_3D);
const n = formats.length;

describe('ordre des formats', () => {
  test('les dix references du catalogue, creux puis double puis plein, du plus epais au plus mince', () => {
    assert.equal(n, 10);
    assert.deepEqual(
      formats.map((f) => `${f.type} ${f.epaisseurCm}`),
      [
        'creux 20', 'creux 15', 'creux 12', 'creux 10',
        'double 20', 'double 15', 'double 12',
        'plein 20', 'plein 15', 'plein 12',
      ],
    );
  });

  test('chaque format a une photo de la cour derriere lui, strictement de la meme famille', () => {
    assert.deepEqual(
      formats.map((f) => photoSol(f).replace('/images/produits/photos-site/', '')),
      [
        'bloc-creux.jpg', 'bloc-creux.jpg', 'bloc-creux.jpg', 'bloc-creux.jpg',
        'bloc-10.jpg', 'bloc-10.jpg', 'bloc-10.jpg',
        'bloc-plein.jpg', 'bloc-plein.jpg', 'bloc-plein.jpg',
      ],
    );
  });
});

describe('etape', () => {
  test('une position entiere est un format en place', () => {
    assert.deepEqual(etape(0, n), { index: 0, suivant: 1, t: 0 });
    assert.deepEqual(etape(3, n), { index: 3, suivant: 4, t: 0 });
  });

  test('entre deux entiers, on est en passage', () => {
    const e = etape(2.25, n);
    assert.equal(e.index, 2);
    assert.equal(e.suivant, 3);
    assert.ok(Math.abs(e.t - 0.25) < 1e-9);
  });

  test('le defile boucle : apres le dernier vient le premier', () => {
    assert.deepEqual(etape(n - 1, n), { index: n - 1, suivant: 0, t: 0 });
    assert.equal(etape(n - 0.5, n).suivant, 0);
    assert.deepEqual(etape(n, n), { index: 0, suivant: 1, t: 0 });
    assert.equal(etape(-0.5, n).index, n - 1);
  });

  test('la fiche lue bascule a mi-passage', () => {
    assert.equal(formatAffiche({ index: 2, suivant: 3, t: 0.49 }), 2);
    assert.equal(formatAffiche({ index: 2, suivant: 3, t: 0.5 }), 3);
  });

  test('un seul format tient tout le long', () => {
    assert.deepEqual(etape(0.5, 1), { index: 0, suivant: 0, t: 0 });
  });
});

describe('trajets', () => {
  test('un passage dure son temps, et plus quand on traverse plusieurs formats', () => {
    assert.equal(dureePassage(0), 0);
    assert.equal(dureePassage(1), DUREE_PASSAGE_MS);
    assert.equal(dureePassage(-1), DUREE_PASSAGE_MS);
    assert.equal(dureePassage(3), DUREE_PASSAGE_MS + 2 * DUREE_PAR_FORMAT_TRAVERSE_MS);
  });

  test('la position part du depart, arrive a l arrivee, et ne recule jamais', () => {
    const trajet = { depart: 4, arrivee: 5, debutMs: 1000, dureeMs: 1000 };
    assert.equal(positionSur(trajet, 500), 4);
    assert.equal(positionSur(trajet, 1000), 4);
    assert.equal(positionSur(trajet, 2000), 5);
    assert.equal(positionSur(trajet, 9000), 5);
    assert.ok(Math.abs(positionSur(trajet, 1500) - 4.5) < 1e-9);
    let avant = 4;
    for (let ms = 1000; ms <= 2000; ms += 10) {
      const p = positionSur(trajet, ms);
      assert.ok(p >= avant - 1e-12, `recule a ${ms}`);
      assert.ok(p - avant < 0.03, `saute a ${ms}`);
      avant = p;
    }
    assert.ok(!trajetFini(trajet, 1999));
    assert.ok(trajetFini(trajet, 2000));
  });

  test('vers le format suivant, on avance d un cran', () => {
    const t = trajetVers(3, 4, n, 0);
    assert.equal(t.arrivee, 4);
    assert.equal(t.dureeMs, DUREE_PASSAGE_MS);
  });

  test('du dernier au premier, on avance d un cran au lieu de tout retraverser', () => {
    const t = trajetVers(n - 1, 0, n, 0);
    assert.equal(t.arrivee, n);
    assert.equal(etape(t.arrivee, n).index, 0);
    assert.equal(t.dureeMs, DUREE_PASSAGE_MS);
  });

  test('vers un format d un cran en arriere, on recule', () => {
    const t = trajetVers(5, 4, n, 0);
    assert.equal(t.arrivee, 4);
    const t2 = trajetVers(0, n - 1, n, 0);
    assert.equal(t2.arrivee, -1);
    assert.equal(etape(t2.arrivee, n).index, n - 1);
  });

  test('vers un format lointain, on traverse ceux qui separent, par le plus court', () => {
    const t = trajetVers(1, 7, n, 0);
    assert.equal(t.arrivee, -3);
    assert.equal(etape(t.arrivee, n).index, 7);
    assert.equal(t.dureeMs, dureePassage(4));
  });

  test('deja sur place, le trajet est nul', () => {
    const t = trajetVers(12, 2, n, 50);
    assert.equal(t.arrivee, 12);
    assert.equal(t.dureeMs, 0);
    assert.equal(positionSur(t, 50), 12);
    assert.ok(trajetFini(t, 50));
  });
});

describe('interpolation', () => {
  const a = { longueurMm: 450, hauteurMm: 200, epaisseurMm: 200 };
  const b = { longueurMm: 450, hauteurMm: 200, epaisseurMm: 100 };

  test('rend les cotes de depart a 0 et d arrivee a 1', () => {
    assert.deepEqual(interpolerCotes(a, b, 0), a);
    assert.deepEqual(interpolerCotes(a, b, 1), b);
    assert.equal(interpolerCotes(a, b, 0.5).epaisseurMm, 150);
    assert.equal(interpolerCotes(a, b, 2).epaisseurMm, 100);
  });

  test('melange les couleurs canal par canal', () => {
    assert.equal(melangerCouleur('#000000', '#ffffff', 0), '#000000');
    assert.equal(melangerCouleur('#000000', '#ffffff', 1), '#ffffff');
    assert.equal(melangerCouleur('#000000', '#ff0000', 0.5), '#800000');
    assert.equal(melangerCouleur('#c1c8cd', '#c1c8cd', 0.3), '#c1c8cd');
  });
});

describe('cadrage', () => {
  test('tourne lentement, voit toujours le dessus, et ne saute jamais', () => {
    let avant = cadrage(0, 0);
    for (let ms = 16; ms <= 40000; ms += 16) {
      const t = (ms % 4700) < 1100 ? (ms % 4700) / 1100 : 0;
      const c = cadrage(ms, t);
      assert.ok(c.rx < 0);
      assert.ok(Math.abs(c.ry - avant.ry) < 0.6, `ry saute a ${ms} ms`);
      assert.ok(Math.abs(c.rx - avant.rx) < 0.4, `rx saute a ${ms} ms`);
      avant = c;
    }
  });
});
