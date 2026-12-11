// tests/n8n-relay-payload.test.ts — La charge n8n se lit sans rien promettre.
//
// La route creait une commande usine et passait le prospect « gagne » sur un
// « je confirme » lu par l'agent IA. Ces tests fixent ce que la lecture de la
// charge produit : des lignes propres, un total recalcule, un journal honnete.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { lireAction, lireArticles, lireDemandeN8n, texteJournal } from '../src/lib/n8n-relay-payload.ts';

const sansEspacesFines = (s: string) => s.replace(/[  ]/g, ' ');

describe('lireAction', () => {
  test('proforma et inconnu valent une demande de prix', () => {
    assert.equal(lireAction('commande'), 'commande');
    assert.equal(lireAction('information'), 'information');
    assert.equal(lireAction('proforma'), 'devis');
    assert.equal(lireAction(undefined), 'devis');
    assert.equal(lireAction('facture'), 'devis');
  });
});

describe('lireArticles', () => {
  test('garde les lignes completes et jette le reste', () => {
    const a = lireArticles([
      { nom: 'Agglo 15 Creux', quantite: 2000, prix: 330, produitId: '4' },
      { nom: 'Pavé Z-7 coloré', quantite: '300', prix: '7 500' },
      { nom: '', quantite: 10, prix: 100 },
      { nom: 'Sans quantite', prix: 100 },
      { nom: 'Quantite folle', quantite: 1e9, prix: 100 },
      { nom: 'Prix negatif', quantite: 1, prix: -5 },
      'texte',
      null,
    ]);
    assert.deepEqual(a, [
      { produitId: '4', nom: 'Agglo 15 Creux', quantite: 2000, prix: 330 },
      { nom: 'Pavé Z-7 coloré', quantite: 300, prix: 7500 },
    ]);
  });

  test('rien si ce n est pas un tableau', () => {
    assert.deepEqual(lireArticles(undefined), []);
    assert.deepEqual(lireArticles({ nom: 'x' }), []);
  });
});

describe('lireDemandeN8n', () => {
  test('refuse sans telephone', () => {
    assert.deepEqual(lireDemandeN8n({}), { erreur: 'Le champ client.telephone est requis.' });
    assert.deepEqual(lireDemandeN8n({ client: { telephone: '12' } }), { erreur: 'Le champ client.telephone est requis.' });
    assert.deepEqual(lireDemandeN8n(null), { erreur: 'Corps de requête invalide.' });
  });

  test('recalcule le total depuis les lignes plutot que de croire l agent', () => {
    const d = lireDemandeN8n({
      action: 'commande',
      client: { nom: '  Kouassi ', telephone: '2250707123456', adresse: 'Issia' },
      articles: [{ nom: 'Agglo 15 Creux', quantite: 2000, prix: 330 }],
      totalHT: 1,
      totalTTC: 999999,
    });
    assert.ok(!('erreur' in d));
    assert.equal(d.action, 'commande');
    assert.equal(d.nom, 'Kouassi');
    assert.equal(d.totalHT, 660000);
  });

  test('sans ligne, le total annonce est garde s il est sain', () => {
    const d = lireDemandeN8n({ client: { telephone: '0707123456' }, totalHT: 50000 });
    assert.ok(!('erreur' in d) && d.totalHT === 50000 && d.action === 'devis');
    const e = lireDemandeN8n({ client: { telephone: '0707123456' }, totalHT: -3 });
    assert.ok(!('erreur' in e) && e.totalHT === 0);
  });
});

describe('texteJournal', () => {
  const base = lireDemandeN8n({
    action: 'commande',
    client: { telephone: '0707123456', adresse: 'Issia' },
    articles: [{ nom: 'Agglo 15 Creux', quantite: 2000, prix: 330 }],
  });
  assert.ok(!('erreur' in base));

  test('une commande est une demande a rappeler, jamais une vente gagnee', () => {
    const t = sansEspacesFines(texteJournal(base));
    assert.match(t, /Demande de commande/);
    assert.match(t, /à rappeler pour confirmer/);
    assert.match(t, /660 000 FCFA HT au catalogue/);
    assert.match(t, /livraison Issia/);
    for (const interdit of [/gagn/i, /confirmée/i, /Relayé/i, /Chef d'Usine/i, /proforma/i, /CMD-/]) {
      assert.doesNotMatch(t, interdit);
    }
  });

  test('une demande de prix dit que l usine confirme', () => {
    const t = texteJournal({ ...base, action: 'devis' });
    assert.match(t, /Demande de prix/);
    assert.match(t, /l’usine confirme/);
    assert.doesNotMatch(t, /proforma/i);
  });
});
