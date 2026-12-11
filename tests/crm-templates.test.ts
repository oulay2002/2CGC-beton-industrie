// tests/crm-templates.test.ts — Les gabarits CRM ne disent que le verifiable.
//
// Ils partent vers de vrais prospects, parfois sans relecture. Ils ont un jour
// promis « livraison sous 48h », « -5 % », des bordures T2 que l'usine ne
// fabrique pas et des pavés Z-7 a 7 000 au lieu de 7 500. Ces tests fixent ce
// qu'ils ont le droit de dire : les prix des modules, le transport du devis,
// les coordonnees de la fiche entreprise.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { TEMPLATES_EMAIL, TEMPLATES_WHATSAPP, construireLeadDepuisDevis, corrigerStatutIncoherent } from '../src/lib/crm-types.ts';
import type { CRMLead } from '../src/lib/crm-types.ts';
import { AGGLOS_CATALOGUE } from '../src/lib/catalogue-agglos.ts';
import { PRIX_HOURDIS } from '../src/lib/catalogue-hourdis.ts';
import { PRIX_PAVES } from '../src/lib/catalogue-paves.ts';
import { LIVRAISONS } from '../src/lib/livraisons.ts';
import ENTREPRISE_INFO from '../src/lib/entreprise-info.ts';

const tous: [string, string][] = [
  ...Object.entries(TEMPLATES_EMAIL).map(([k, t]): [string, string] => [`email ${k}`, `${t.sujet}\n${t.corps}`]),
  ...Object.entries(TEMPLATES_WHATSAPP).map(([k, t]): [string, string] => [`whatsapp ${k}`, t]),
];

describe('ce que les gabarits ne disent plus', () => {
  const interdits: [string, RegExp][] = [
    ['proforma', /proforma/i],
    ['net a payer', /net [aà] payer/i],
    ['acompte ou validite', /acompte|validit/i],
    ['delai promis', /\b(24|48|72) ?h\b|sous \d+ ?heures?\b(?! : votre adresse)|garanti/i],
    ['remise codee', /-\s?\d+ ?%|au lieu de|offre spéciale|promo/i],
    ['gratuit ou echantillon', /gratuit|échantillon/i],
    ['produits hors catalogue', /bordure|caniveau|dallette|hollandais/i],
    ['superlatifs', /de référence|haute densité|robotis|rupture de stock|stock disponible|préférentiel|facilités de règlement/i],
    ['suivi inexistant', /\bSMS\b/],
    ['toute la Cote d Ivoire', /toute la Côte|toutes les régions/i],
    ['normalises', /normalis/i],
  ];
  for (const [nom, texte] of tous) {
    test(nom, () => {
      for (const [quoi, motif] of interdits) {
        // Le pied de desinscription promet un retrait « sous 48 heures » : c'est
        // une obligation legale, pas une promesse de livraison.
        const corps = texte.replace(/votre adresse sera retirée de nos listes sous 48 heures/, '');
        assert.doesNotMatch(corps, motif, `${nom} : ${quoi}`);
      }
    });
  }
});

describe('ce que les gabarits disent, et d ou ca vient', () => {
  const sansFines = (s: string) => s.replace(/[  ]/g, ' ');
  const prixMin = Math.min(...AGGLOS_CATALOGUE.map((a) => a.prix));

  test('les prix de la gamme sont ceux des modules', () => {
    const b = TEMPLATES_EMAIL.bienvenue.corps;
    assert.match(b, new RegExp(`${AGGLOS_CATALOGUE.length} formats d'agglos .* à partir de ${prixMin} FCFA`));
    assert.match(b, new RegExp(`hourdis .* à partir de ${PRIX_HOURDIS.min} FCFA`));
    assert.match(b, new RegExp(`${sansFines(PRIX_PAVES.colore.toLocaleString('fr-FR'))} FCFA le m² colorés, ${sansFines(PRIX_PAVES.nonColore.toLocaleString('fr-FR'))} FCFA non colorés`));
    assert.match(TEMPLATES_EMAIL.paves.corps, /Z-7, Z-13, Z-14, Z-6-s/);
  });

  test('le transport est celui du devis, zone par zone', () => {
    const d = TEMPLATES_EMAIL.devis.corps;
    for (const l of LIVRAISONS.filter((l) => !l.retrait && l.tarifParCamion > 0)) {
      assert.ok(d.includes(`${l.fr} : ${sansFines(l.tarifParCamion.toLocaleString('fr-FR'))} FCFA par camion de 15 t`), l.id);
    }
    assert.match(d, /Daloa et sa périphérie : livraison offerte/);
    assert.match(d, /ne vaut pas devis/);
  });

  test('les coordonnees et le signataire viennent de la fiche entreprise', () => {
    for (const [, texte] of tous) assert.ok(texte.includes(ENTREPRISE_INFO.telephone1) || texte.includes(ENTREPRISE_INFO.telephonesFormat), texte.slice(0, 40));
    assert.match(TEMPLATES_EMAIL.prospection_b2b.corps, new RegExp(ENTREPRISE_INFO.directeurGeneral));
    assert.match(TEMPLATES_EMAIL.prospection_b2b.corps, new RegExp(ENTREPRISE_INFO.rccm.replace('.', '\\.')));
    assert.match(TEMPLATES_WHATSAPP.prospection_b2b, /catalogue-produits-2cgc\.pdf/);
  });

  test('la confirmation de commande ne part qu apres decision humaine et ne promet pas de date', () => {
    assert.match(TEMPLATES_EMAIL.gagne.corps, /fixée avec vous par téléphone/);
    assert.match(TEMPLATES_WHATSAPP.confirmation, /Nous vous appelons pour fixer la date/);
  });
});

describe('la cle devis remplace proforma', () => {
  test('le lead issu du devis en ligne porte une sequence devis envoyee', () => {
    const l = construireLeadDepuisDevis({ nom: 'M. Yao', email: 'y@x.ci', valeur: 500000 });
    assert.ok(TEMPLATES_EMAIL.devis);
    assert.equal(TEMPLATES_EMAIL.proforma, undefined);
    assert.equal(l.sequences[0].template, 'devis');
    assert.match(l.activites[0].action, /Devis en ligne composé/);
  });

  test('les anciens leads a sequence proforma gardent leur statut devis_envoye', () => {
    const base: CRMLead = {
      id: 'LEAD-X', nom: 'A', entreprise: '', email: '', telephone: '', statut: 'nouveau', valeurEstimee: 0,
      source: 'site_web', activites: [], dateCreation: '2026-01-01',
      sequences: [{ id: 'S1', nom: 'Proforma', statut: 'envoyee', datePrevu: '2026-01-01', canal: 'email', template: 'proforma' }],
    };
    assert.equal(corrigerStatutIncoherent(base)?.statut, 'devis_envoye');
    assert.equal(corrigerStatutIncoherent({ ...base, sequences: [{ ...base.sequences[0], template: 'devis' }] })?.statut, 'devis_envoye');
  });
});
