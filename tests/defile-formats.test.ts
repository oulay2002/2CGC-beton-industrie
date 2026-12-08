// tests/defile-formats.test.ts — Les formats defilent-ils dans l'ordre, sans
// saut, et la fiche lue est-elle toujours celle du bloc montre ?

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { AGGLOS_3D } from '../src/lib/catalogue-agglos.ts';
import {
  avancementVers,
  cadrage,
  etape,
  formatAffiche,
  interpolerCotes,
  melangerCouleur,
  ordonnerFormats,
  PART_TENUE,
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
});

describe('etape', () => {
  test('commence sur le premier format, en place', () => {
    assert.deepEqual(etape(0, n), { index: 0, suivant: 1, t: 0 });
    assert.deepEqual(etape(-1, n), { index: 0, suivant: 1, t: 0 });
  });

  test('finit sur le dernier format, en place, et n en sort pas', () => {
    assert.deepEqual(etape(1, n), { index: n - 1, suivant: n - 1, t: 0 });
    assert.deepEqual(etape(1.5, n), { index: n - 1, suivant: n - 1, t: 0 });
  });

  test('chaque format tient en place une part du defilement avant de passer au suivant', () => {
    const debut = 3 / n;
    assert.equal(etape(debut + 0.01 / n, n).t, 0);
    assert.equal(etape(debut + (PART_TENUE - 0.01) / n, n).t, 0);
    assert.ok(etape(debut + (PART_TENUE + 0.1) / n, n).t > 0);
    assert.ok(etape(debut + 0.999 / n, n).t > 0.99);
  });

  test('l index monte d un a la fois et le passage ne saute pas', () => {
    let avant = etape(0, n);
    for (let p = 0.0005; p <= 1; p += 0.0005) {
      const e = etape(p, n);
      assert.ok(e.index >= avant.index && e.index - avant.index <= 1, `index saute a p=${p}`);
      if (e.index === avant.index) {
        assert.ok(e.t >= avant.t - 1e-9, `t recule a p=${p}`);
        assert.ok(e.t - avant.t < 0.03, `t saute a p=${p}`);
      } else {
        // On change d index quand le passage est fini : le t retombe a 0.
        assert.ok(avant.t > 0.97, `index change avant la fin du passage a p=${p}`);
        assert.equal(e.t, 0);
      }
      avant = e;
    }
  });

  test('la fiche lue bascule a mi-passage', () => {
    assert.equal(formatAffiche({ index: 2, suivant: 3, t: 0.49 }), 2);
    assert.equal(formatAffiche({ index: 2, suivant: 3, t: 0.5 }), 3);
  });

  test('avancementVers place chaque format au milieu de sa tenue', () => {
    for (let i = 0; i < n; i += 1) {
      const e = etape(avancementVers(i, n), n);
      assert.equal(e.index, i);
      assert.equal(e.t, 0);
    }
  });

  test('un seul format tient tout le long', () => {
    assert.deepEqual(etape(0.5, 1), { index: 0, suivant: 0, t: 0 });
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
  test('tourne lentement, et ne saute jamais', () => {
    let avant = cadrage(0, n);
    for (let p = 0.001; p <= 1; p += 0.001) {
      const c = cadrage(p, n);
      assert.ok(Math.abs(c.ry - avant.ry) < 1, `ry saute a p=${p}`);
      assert.ok(Math.abs(c.rx - avant.rx) < 0.3, `rx saute a p=${p}`);
      assert.ok(c.rx < 0, 'on voit toujours le dessus');
      avant = c;
    }
    assert.ok(cadrage(0, n).ry > cadrage(1, n).ry);
  });
});
