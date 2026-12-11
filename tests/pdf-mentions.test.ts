// tests/pdf-mentions.test.ts — Le devis estimatif compose en ligne n'engage pas.
//
// Le PDF que le visiteur telecharge a un jour porte « validite 30 jours »,
// un RIB, « NET A PAYER », un cachet « certifie conforme » et une mention
// « bon pour accord et commande ferme » : autant d'engagements qu'aucun
// humain de 2CGC n'avait pris.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { mentionsPDF } from '../src/lib/pdf-mentions.ts';

const devis = mentionsPDF('devis', { delaiLivraison: 'Précisé par 2CGC dans sa réponse', dateValidite: '11/01/2027' });
const proforma = mentionsPDF('proforma', { validiteJours: 30, dateValidite: '11/01/2027' });
const parDefaut = mentionsPDF(undefined, { dateValidite: '11/01/2027' });

describe('devis estimatif', () => {
  test('ni validite, ni RIB, ni net a payer, ni cachet, ni bon pour accord', () => {
    const texte = [devis.titre, devis.nature.libelle, devis.nature.valeur, ...devis.conditions, devis.libelleTotal, devis.arrete('x'), devis.piedDevis].join('\n');
    for (const motif of [/validit/i, /RIB/, /BSIC/, /net à payer/i, /acompte/i, /bon pour accord/i, /certifi/i, /\b(24|48|72) ?h\b/]) {
      assert.doesNotMatch(texte, motif);
    }
    assert.equal(devis.blocSignature, false);
    assert.equal(devis.ribVisible, false);
  });

  test('dit ce qu il est : une estimation que 2CGC confirme', () => {
    assert.equal(devis.titre, 'DEVIS ESTIMATIF');
    assert.equal(devis.nature.valeur, 'Estimation, sans engagement');
    assert.ok(devis.conditions.some((c) => /confirmés par 2CGC/.test(c)));
    assert.ok(devis.conditions.some((c) => /Livraison : Précisé par 2CGC dans sa réponse\./.test(c)));
    assert.ok(devis.conditions.some((c) => /ne vaut ni devis signé ni facture/.test(c)));
    assert.equal(devis.libelleTotal, 'TOTAL ESTIMÉ TTC :');
    assert.match(devis.arrete('Cent mille'), /devis estimatif .* Cent mille Francs CFA TTC/);
    assert.equal(devis.prefixeFichier, 'Devis');
  });
});

describe('facture proforma d une commande', () => {
  test('garde ses modalites de reglement, sans promettre de delai', () => {
    const texte = proforma.conditions.join('\n');
    assert.match(texte, /Acompte 50%/);
    assert.match(texte, /RIB : CI154/);
    assert.match(texte, /Délai de livraison : convenu à la commande/);
    assert.doesNotMatch(texte, /\b(24|48|72) ?h\b|ouvrées/);
    assert.equal(proforma.nature.valeur, '11/01/2027 (30 jours)');
    assert.equal(proforma.blocSignature, true);
    assert.equal(proforma.libelleTotal, 'NET À PAYER TTC :');
  });

  test('sans type, c est une proforma comme avant', () => {
    assert.deepEqual(parDefaut.conditions, proforma.conditions);
  });
});
