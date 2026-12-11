// tests/zones-data.test.ts — Les pages villes disent ce que disent les modules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ZONES, livraisonDeZone, phraseTransport } from "../src/lib/zones-data.ts";
import { LIVRAISONS } from "../src/lib/livraisons.ts";

test("le titre d une ville ne nomme pas 2CGC : le gabarit du layout l ajoute", () => {
  for (const z of ZONES) {
    assert.ok(!z.metaTitle.fr.includes("2CGC"), `${z.slug} fr : ${z.metaTitle.fr}`);
    assert.ok(!z.metaTitle.en.includes("2CGC"), `${z.slug} en : ${z.metaTitle.en}`);
    assert.ok(z.metaTitle.fr.includes(z.name), `${z.slug} : le titre nomme la ville`);
    assert.ok(z.metaTitle.fr.length <= 60, `${z.slug} : titre de ${z.metaTitle.fr.length} caracteres`);
  }
});

test("chaque ville se rattache a une zone du module livraisons, ou est sur devis", () => {
  const ids = new Set(LIVRAISONS.map((l) => l.id));
  for (const z of ZONES) {
    if (z.livraisonId !== null) {
      assert.ok(ids.has(z.livraisonId), `${z.slug} -> ${z.livraisonId}`);
      assert.ok(!livraisonDeZone(z)?.retrait, `${z.slug} : une ville n est pas un retrait`);
    }
  }
});

test("les villes nommees dans le libelle d une zone portent bien cette zone", () => {
  for (const l of LIVRAISONS.filter((x) => !x.retrait && x.tarifParCamion > 0 && x.id !== "abidjan")) {
    for (const nom of l.fr.split(", ")) {
      const z = ZONES.find((x) => x.name === nom);
      assert.ok(z, `${nom} a sa page ville`);
      assert.equal(z.livraisonId, l.id, `${nom} est dans la zone ${l.id}`);
    }
  }
});

test("la meta description cite le tarif du camion de la zone", () => {
  const issia = ZONES.find((z) => z.slug === "issia")!;
  const tarif = livraisonDeZone(issia)!.tarifParCamion.toLocaleString("fr-FR").replace(/ /g, " ");
  assert.ok(issia.metaDescription.fr.replace(/ /g, " ").includes(`${tarif} FCFA par camion de 15 t`));
  assert.equal(phraseTransport({ livraisonId: null }).fr, "Transport chiffré sur devis");
});
