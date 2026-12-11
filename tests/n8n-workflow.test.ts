// tests/n8n-workflow.test.ts — Le workflow n8n dit le catalogue et rien d'autre.
//
// Le prompt de l'agent IA portait des prix d'une autre epoque et une bordure
// que l'usine ne fabrique pas, demandait des proformas et un « net a payer »,
// et la cle partagee etait ecrite en clair dans le fichier. Si le catalogue
// change, ce test tombe : relancer scripts/n8n-prompt.mjs.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { composerPromptAgentN8n, lignesTarifs, lignesTransport } from '../src/lib/n8n-prompt.ts';
import { AGGLOS_CATALOGUE } from '../src/lib/catalogue-agglos.ts';
import { HOURDIS_CATALOGUE } from '../src/lib/catalogue-hourdis.ts';

interface NoeudN8n {
  name: string;
  type: string;
  parameters: {
    url?: string;
    jsonBody?: string;
    options?: { systemInstruction?: string };
    headerParameters?: { parameters: { name: string; value: string }[] };
  };
}

const brut = readFileSync(new URL('../n8n/workflow_2cgc_whatsapp_agent.json', import.meta.url), 'utf-8');
const workflow = JSON.parse(brut) as { nodes: NoeudN8n[]; connections: Record<string, unknown> };
const agent = workflow.nodes.find((n) => n.type === '@n8n/n8n-nodes-langchain.agent')!;
const relais = workflow.nodes.find((n) => n.parameters.url?.includes('/api/whatsapp/n8n-relay'))!;
const prompt = agent.parameters.options!.systemInstruction!;

describe('prompt de l agent', () => {
  test('le fichier porte le prompt compose depuis les modules', () => {
    assert.equal(prompt, composerPromptAgentN8n());
  });

  test('chaque produit du catalogue y figure avec son prix', () => {
    for (const a of AGGLOS_CATALOGUE) assert.match(prompt, new RegExp(`${a.nom} .* : ${a.prix} FCFA`));
    for (const h of HOURDIS_CATALOGUE) assert.match(prompt, new RegExp(`${h.nom} .* : ${h.prix} FCFA`));
    assert.match(prompt, /Z-7, Z-13, Z-14, Z-6-s.*7 500 FCFA le m² colorés, 6 500 FCFA le m² non colorés/);
    assert.equal(lignesTarifs().length, AGGLOS_CATALOGUE.length + HOURDIS_CATALOGUE.length + 1);
  });

  test('le transport est celui du devis', () => {
    assert.match(prompt, /Daloa et sa périphérie : livraison offerte/);
    assert.match(prompt, /Issia, Vavoua, Gonaté, Bonon, Bédiala : 65 000 FCFA par camion de 15 t/);
    assert.match(prompt, /District d’Abidjan : 380 000 FCFA par camion de 15 t/);
    assert.equal(lignesTransport().length, 5);
  });

  test('ni proforma, ni net a payer, ni bordure, ni commande validee', () => {
    const interdits = [/proforma/i, /facture/i, /net a payer|net à payer/i, /bordure T2/i, /valider leurs commandes/i, /Cheickna & Frères/i, /TTC/];
    for (const motif of interdits) {
      // Les interdictions sont enoncees dans le prompt (« ni proforma ni facture ») :
      // on verifie qu'elles n'apparaissent que dans la phrase d'interdiction.
      const sansInterdictions = prompt.replace(/CE QUE TU NE FAIS JAMAIS[^\n]*\n/, '').replace(/Ne calcule ni TTC ni « net à payer »\./, '');
      assert.doesNotMatch(sansInterdictions, motif);
    }
    assert.match(prompt, /ne confirmes aucune commande/);
    assert.match(prompt, /Rien n’est réservé ni facturé avant cet appel/);
    assert.match(prompt, /ne vaut pas devis/);
  });
});

describe('noeud relais', () => {
  test('la cle vient de l environnement n8n, pas du fichier', () => {
    const cle = relais.parameters.headerParameters!.parameters.find((h) => h.name === 'x-2cgc-api-key')!;
    assert.equal(cle.value, '={{ $env.N8N_RELAY_API_KEY }}');
    assert.doesNotMatch(brut, /2cgc_n8n_secret_key/);
  });

  test('il envoie l intention, le client, les lignes et le total HT, sans TTC', () => {
    const body = relais.parameters.jsonBody!;
    for (const champ of ['"action"', '"telephone"', '"articles"', '"totalHT"']) assert.ok(body.includes(champ), champ);
    assert.doesNotMatch(body, /totalTTC|"tva"/);
  });

  test('les connexions suivent le nom du noeud', () => {
    const cibles = Object.values(workflow.connections)
      .flatMap((c) => (c as { main: { node: string }[][] }).main.flat())
      .map((l) => l.node);
    for (const cible of cibles) assert.ok(workflow.nodes.some((n) => n.name === cible), `noeud manquant : ${cible}`);
    assert.ok(cibles.includes(relais.name));
  });
});
