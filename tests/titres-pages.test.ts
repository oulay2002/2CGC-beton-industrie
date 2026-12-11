// tests/titres-pages.test.ts — Aucun titre de page ne nomme 2CGC : le gabarit
// du layout ajoute deja « | 2CGC BTP Daloa ».
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function pages(dossier: string): string[] {
  const out: string[] = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) out.push(...pages(chemin));
    else if (nom === "page.tsx" || nom === "layout.tsx") out.push(chemin);
  }
  return out;
}

test("les titres des pages publiques ne repetent pas la marque", () => {
  const fichiers = pages(join(process.cwd(), "src", "app", "[lang]"));
  assert.ok(fichiers.length >= 12, `${fichiers.length} pages trouvees`);
  for (const f of fichiers) {
    const lignes = readFileSync(f, "utf8").split("\n");
    lignes.forEach((l, i) => {
      // Le gabarit lui-meme et le siteName OpenGraph nomment l entreprise, a bon droit.
      if (l.includes("template:") || l.includes("siteName")) return;
      const titreMarque = /title[^\n]*2CGC|["'`][^"'`\n]*(— 2CGC|\| 2CGC|2CGC Daloa)["'`]\s*[;,]?$/.test(l);
      assert.ok(!titreMarque, `${f}:${i + 1} : ${l.trim()}`);
    });
  }
});
