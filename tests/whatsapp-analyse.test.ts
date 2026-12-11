// tests/whatsapp-analyse.test.ts — Le repondeur WhatsApp lit le catalogue et ne promet rien.
//
// Il avait un jour repondu « COMMANDE CONFIRMEE » et emis des « proformas »
// numerotees a partir d'un message libre, avec 1 000 agglos par defaut quand
// la quantite manquait. Ces tests fixent ce qu'il a le droit de dire.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  analyserMessage,
  composerReponse,
  detecterIntention,
  extraireLignes,
  reconnaitreVille,
} from '../src/lib/whatsapp-analyse.ts';
import { AGGLOS_CATALOGUE } from '../src/lib/catalogue-agglos.ts';
import { HOURDIS_CATALOGUE } from '../src/lib/catalogue-hourdis.ts';
import { PAVES_CATALOGUE } from '../src/lib/catalogue-paves.ts';

const prix = (id: string) => AGGLOS_CATALOGUE.find((a) => a.id === id)!.prix;
const sansEspacesFines = (s: string) => s.replace(/[  ]/g, ' ');

describe('extraireLignes', () => {
  test('lit la quantite, la famille, l epaisseur et le type', () => {
    const [l] = extraireLignes('Je souhaite un devis pour 2000 agglos de 15 creux livrés à Daloa');
    assert.equal(l.produitId, '4');
    assert.equal(l.nom, 'Agglo 15 Creux');
    assert.equal(l.quantite, 2000);
    assert.equal(l.prix, prix('4'));
  });

  test('un agglo plein de 20 et un double alveoles de 12', () => {
    const lignes = extraireLignes('500 agglos 20 pleins et 300 briques de 12 double alvéoles');
    assert.deepEqual(
      lignes.map((l) => [l.produitId, l.quantite]),
      [['1', 500], ['25', 300]],
    );
  });

  test('les hourdis vont a la bonne epaisseur, 15 par defaut', () => {
    assert.equal(extraireLignes('400 hourdis de 16')[0].produitId, '10');
    assert.equal(extraireLignes('400 hourdis')[0].produitId, HOURDIS_CATALOGUE[0].id);
    assert.equal(extraireLignes('400 hourdis 20')[0].prix, 700);
  });

  test('les paves se comptent au m2, colores ou non, au prix du PDF', () => {
    const [colore] = extraireLignes('Une proforma pour 300m² de pavés Z-7');
    assert.equal(colore.unite, 'm²');
    assert.equal(colore.prix, PAVES_CATALOGUE[0].prixColore);
    assert.equal(colore.quantite, 300);
    const [brut] = extraireLignes('120 m2 de paves z13 non colorés');
    assert.equal(brut.prix, PAVES_CATALOGUE.find((p) => p.id === 'z13')!.prixNonColore);
    assert.match(brut.nom, /Z-13 non coloré/);
  });

  test('ni quantite inventee, ni numero de telephone pris pour une quantite', () => {
    assert.deepEqual(extraireLignes('Bonjour, vos prix ?'), []);
    assert.deepEqual(extraireLignes('Rappelez-moi au 0707621799 pour des agglos'), []);
  });

  test('une quantite ecrite 2 000 ou 2.000 se lit', () => {
    assert.equal(extraireLignes('2 000 agglos de 15')[0].quantite, 2000);
    assert.equal(extraireLignes('2.000 agglos de 15')[0].quantite, 2000);
  });
});

describe('reconnaitreVille', () => {
  test('trouve la ville, accents ou pas, la plus longue d abord', () => {
    assert.equal(reconnaitreVille('livrés à Issia')?.slug, 'issia');
    assert.equal(reconnaitreVille('a bouafle svp')?.slug, 'bouafle');
    assert.equal(reconnaitreVille('chantier à San Pedro')?.slug, 'san-pedro');
    assert.equal(reconnaitreVille('la commande du client')?.slug, undefined);
  });
});

describe('detecterIntention', () => {
  test('commande, devis, information', () => {
    assert.equal(detecterIntention('Je confirme la commande de 500 hourdis'), 'commande');
    assert.equal(detecterIntention('Veuillez établir une proforma pour 300 m² de pavés'), 'devis');
    assert.equal(detecterIntention('combien coûte l agglo de 15 ?'), 'devis');
    assert.equal(detecterIntention('Bonjour, vous êtes ouverts ?'), 'information');
  });
});

describe('composerReponse', () => {
  const interdits = [/PROFORMA/i, /N° Proforma/i, /Valable jusqu/i, /NET À PAYER/i, /CONFIRMÉE/i, /réservés/i, /Chef d'Usine/i, /en cours de chargement/i];

  test('une demande de prix donne une estimation HT, le transport de la ville et renvoie a l usine', () => {
    const r = sansEspacesFines(composerReponse(analyserMessage('Devis pour 2000 agglos de 15 creux livrés à Issia'), 'Kouassi'));
    assert.match(r, /Bonjour Kouassi/);
    assert.match(r, /2 000 × Agglo 15 Creux/);
    assert.match(r, new RegExp(`Total : ${sansEspacesFines((2000 * prix('4')).toLocaleString('fr-FR'))} FCFA HT`));
    assert.match(r, /Transport vers Issia : 65 000 FCFA par camion de 15 t/);
    assert.match(r, /ne vaut pas devis/);
    assert.match(r, /2cgc-industrie\.com\/fr\/devis/);
    for (const i of interdits) assert.doesNotMatch(r, i);
  });

  test('une commande n est jamais confirmee : un responsable rappelle', () => {
    const r = composerReponse(analyserMessage('Je confirme la commande de 500 hourdis de 15'));
    assert.match(r, /demande de commande est bien reçue/);
    assert.match(r, /Rien n’est réservé ni facturé/);
    assert.match(r, /vous rappelle/);
    for (const i of interdits) assert.doesNotMatch(r, i);
  });

  test('sans quantite, le repondeur demande au lieu d inventer 1 000 agglos', () => {
    const r = sansEspacesFines(composerReponse(analyserMessage('Je veux un devis')));
    assert.match(r, /il me faut la quantité et le format/);
    assert.doesNotMatch(r, /1 000 × /);
    assert.match(r, /agglos de 260 à 570 FCFA/);
  });

  test('Daloa offert, Yamoussoukro sur devis', () => {
    assert.match(composerReponse(analyserMessage('prix 100 agglos de 15 à Daloa')), /Livraison à Daloa : offerte/);
    assert.match(composerReponse(analyserMessage('prix 100 agglos de 15 à Yamoussoukro')), /chiffré sur devis par l’usine/);
  });

  test('un simple bonjour recoit le mode d emploi, avec le numero et les horaires', () => {
    const r = composerReponse(analyserMessage('Bonjour'), 'Awa');
    assert.match(r, /répondeur automatique/);
    assert.match(r, /\+225 07 07 62 17 99/);
    assert.match(r, /Lun–Sam/);
  });
});
