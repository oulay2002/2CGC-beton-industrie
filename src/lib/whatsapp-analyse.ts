// src/lib/whatsapp-analyse.ts — Lecture d'un message WhatsApp et reponse automatique.
//
// Module pur, sans base ni reseau : il lit le texte, reconnait les lignes du
// catalogue et compose la reponse. Le service (whatsapp-service.ts) l'appelle
// puis journalise dans le CRM.
//
// Ce que la reponse automatique dit et ne dit pas :
// - elle chiffre une estimation d'apres les prix HT du catalogue, et le dit ;
// - elle n'emet ni proforma, ni numero, ni date de validite, ni « net a
//   payer » : seul le devis de l'usine engage ;
// - elle ne confirme aucune commande et ne reserve rien : un responsable
//   rappelle. Rien n'est invente quand la quantite manque.

import { AGGLOS_CATALOGUE, analyserCotes, type ProduitCatalogue } from "./catalogue-agglos.ts";
import { HOURDIS_CATALOGUE } from "./catalogue-hourdis.ts";
import { PAVES_CATALOGUE, PRIX_PAVES } from "./catalogue-paves.ts";
import { LIVRAISONS } from "./livraisons.ts";
import { ZONES, livraisonDeZone, type ZoneData } from "./zones-data.ts";
import ENTREPRISE_INFO from "./entreprise-info.ts";

export type IntentionWhatsApp = "devis" | "commande" | "information";

export interface LigneReconnue {
  produitId: string;
  nom: string;
  quantite: number;
  prix: number;
  unite: string;
}

export interface AnalyseWhatsApp {
  intention: IntentionWhatsApp;
  lignes: LigneReconnue[];
  totalHT: number;
  ville: ZoneData | null;
}

const QUANTITE_MAX = 100000;
const URL_DEVIS = `${ENTREPRISE_INFO.siteWeb}/fr/devis`;

const sansAccents = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const fcfa = (n: number) => n.toLocaleString("fr-FR");

// ─── Reconnaissance des produits ─────────────────────────────────────────────

function agglo(epaisseurCm: number | null, type: "plein" | "creux" | "double"): ProduitCatalogue {
  const ep = epaisseurCm ?? 15;
  const motType = type === "plein" ? "plein" : type === "double" ? "double" : "creux";
  const trouve =
    AGGLOS_CATALOGUE.find((a) => {
      const cotes = analyserCotes(a.specs.dimensions);
      return cotes?.epaisseurMm === ep * 10 && sansAccents(a.nom).includes(motType);
    }) ??
    // Pas de 10 plein ni de 10 double au catalogue : on retombe sur le creux.
    AGGLOS_CATALOGUE.find((a) => analyserCotes(a.specs.dimensions)?.epaisseurMm === ep * 10) ??
    AGGLOS_CATALOGUE[0];
  return trouve;
}

function hourdis(epaisseurCm: number | null) {
  const ep = epaisseurCm ?? 15;
  return (
    HOURDIS_CATALOGUE.find((h) => analyserCotes(h.dimensions)?.epaisseurMm === ep * 10) ?? HOURDIS_CATALOGUE[0]
  );
}

function pave(forme: string | null, nonColore: boolean): LigneReconnue {
  const id = (forme ?? "z7").replace("-", "").replace("6s", "6s") as "z7" | "z13" | "z14" | "z6s";
  const f = PAVES_CATALOGUE.find((p) => p.id === id) ?? PAVES_CATALOGUE[0];
  const variante = nonColore
    ? f.variantes.find((v) => v.prix === f.prixNonColore)
    : f.variantes.find((v) => v.prix === f.prixColore);
  return {
    produitId: variante?.id ?? f.variantes[0].id,
    nom: `${f.nom} ${nonColore ? "non coloré" : "coloré"}`,
    quantite: 0,
    prix: nonColore ? f.prixNonColore : f.prixColore,
    unite: "m²",
  };
}

// Un nombre, puis eventuellement une unite, puis le produit et sa taille :
// « 2000 agglos de 15 creux », « 300 m2 de paves z-7 », « 500 hourdis 16 ».
// La taille est cherchee activement dans les 30 caracteres qui suivent (le
// groupe est optionnel autour de la recherche, pas la recherche elle-meme),
// sans prendre le « 13 » de « z13 » ni la quantite de la ligne suivante.
const FAMILLES = "agglos?|briques?|parpaings?|blocs?|hourdis|paves?";
const UNITES = "m2|m²|unites?|pieces?|pcs";
const MOTIF_LIGNE = new RegExp(
  String.raw`(\d[\d\s.]{0,8})\s*(?:${UNITES})?\s*(?:de\s+|d')?(${FAMILLES})\b` +
    String.raw`(?:([^\d\n]{0,30}?)(?:(?<![a-z])(\d{2})\b(?!\s*(?:${UNITES})?\s*(?:de\s+|d')?(?:${FAMILLES})\b)|(z\s*-?\s*(?:7|13|14|6\s*-?\s*s))\b))?`,
  "g",
);

export function extraireLignes(texte: string): LigneReconnue[] {
  const t = sansAccents(texte);
  const lignes: LigneReconnue[] = [];

  for (const m of t.matchAll(MOTIF_LIGNE)) {
    const quantite = parseInt(m[1].replace(/[\s.]/g, ""), 10);
    if (!Number.isFinite(quantite) || quantite <= 0 || quantite > QUANTITE_MAX) continue;
    const famille = m[2];
    const entreDeux = m[3] ?? "";
    const epaisseur = m[4] ? parseInt(m[4], 10) : null;
    const forme = m[5] ? m[5].replace(/[\s-]/g, "") : null;
    const contexte = entreDeux + " " + t.slice(m.index ?? 0, (m.index ?? 0) + m[0].length + 25);

    let ligne: LigneReconnue;
    if (famille.startsWith("hourdis")) {
      const h = hourdis(epaisseur && [12, 15, 16, 20].includes(epaisseur) ? epaisseur : null);
      ligne = { produitId: h.id, nom: h.nom, quantite, prix: h.prix, unite: "unité" };
    } else if (famille.startsWith("pave")) {
      const nonColore = /non\s*colore|gris|brut/.test(contexte);
      ligne = { ...pave(forme, nonColore), quantite };
    } else {
      const type = /plein/.test(contexte) ? "plein" : /double/.test(contexte) ? "double" : "creux";
      const a = agglo(epaisseur && [10, 12, 15, 20].includes(epaisseur) ? epaisseur : null, type);
      ligne = { produitId: a.id, nom: a.nom, quantite, prix: a.prix, unite: a.unite };
    }

    const deja = lignes.find((l) => l.produitId === ligne.produitId);
    if (deja) deja.quantite += quantite;
    else lignes.push(ligne);
  }
  return lignes;
}

// ─── Ville de livraison ──────────────────────────────────────────────────────

export function reconnaitreVille(texte: string): ZoneData | null {
  const t = sansAccents(texte);
  // La plus longue d'abord : « San Pedro » avant « Man », qui est aussi un mot.
  const candidats = [...ZONES].sort((a, b) => b.name.length - a.name.length);
  for (const z of candidats) {
    const noms = [z.name, ...(z.aliases ?? [])].map(sansAccents);
    if (noms.some((n) => new RegExp(`(^|[^a-z])${n.replace(/[-\s]/g, "[-\\s]?")}([^a-z]|$)`).test(t))) return z;
  }
  return null;
}

// ─── Intention ───────────────────────────────────────────────────────────────

export function detecterIntention(texte: string): IntentionWhatsApp {
  const t = sansAccents(texte);
  if (/commander|je commande|passer commande|valider la commande|je confirme|achat/.test(t)) return "commande";
  if (/devis|proforma|prix|tarif|combien|cout|coute|estimation/.test(t)) return "devis";
  return "information";
}

export function analyserMessage(texte: string): AnalyseWhatsApp {
  const lignes = extraireLignes(texte);
  return {
    intention: detecterIntention(texte),
    lignes,
    totalHT: lignes.reduce((s, l) => s + l.quantite * l.prix, 0),
    ville: reconnaitreVille(texte),
  };
}

// ─── Reponses ────────────────────────────────────────────────────────────────

function phraseTransport(ville: ZoneData | null): string {
  if (!ville) {
    const offert = LIVRAISONS.find((l) => l.id === "daloa_ville");
    return `🚚 Transport par camion de 15 t selon la ville (${offert ? "offert à Daloa et sa périphérie" : "tarif par zone"}) : dites-nous où livrer.`;
  }
  const l = livraisonDeZone(ville);
  if (!l) return `🚚 Transport vers ${ville.name} : chiffré sur devis par l’usine.`;
  if (l.tarifParCamion === 0) return `🚚 Livraison à ${ville.name} : offerte, déchargement sur chantier compris.`;
  return `🚚 Transport vers ${ville.name} : ${fcfa(l.tarifParCamion)} FCFA par camion de 15 t, déchargement sur chantier compris.`;
}

function detailLignes(lignes: LigneReconnue[]): string {
  return lignes
    .map((l) => `• ${fcfa(l.quantite)} × ${l.nom} à ${fcfa(l.prix)} FCFA : ${fcfa(l.quantite * l.prix)} FCFA HT`)
    .join("\n");
}

const SIGNATURE = `📞 ${ENTREPRISE_INFO.telephone1} · ${ENTREPRISE_INFO.telephone2}
🕗 ${ENTREPRISE_INFO.horaires} · Usine : ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.ville}`;

export function composerReponse(analyse: AnalyseWhatsApp, prenom?: string): string {
  const bonjour = `Bonjour ${prenom?.trim() || ""}`.trim() + " 👋";
  const { intention, lignes, totalHT, ville } = analyse;

  if (intention === "information") {
    return `${bonjour}
Ici le répondeur automatique de 2CGC, fabricant d’agglos, hourdis et pavés à Daloa.

Écrivez par exemple :
• « Prix pour 2 000 agglos de 15 creux livrés à Issia »
• « 300 m² de pavés Z-7 à Daloa »

Vous recevez une estimation d’après le catalogue, et l’usine confirme le devis.
📄 Catalogue et devis en ligne : ${URL_DEVIS}

${SIGNATURE}`;
  }

  if (lignes.length === 0) {
    return `${bonjour}
Pour chiffrer, il me faut la quantité et le format, par exemple « 2 000 agglos de 15 creux » ou « 300 m² de pavés Z-7 »${ville ? "" : ", et la ville de livraison"}.

Prix du catalogue (HT) : agglos de ${fcfa(Math.min(...AGGLOS_CATALOGUE.map((a) => a.prix)))} à ${fcfa(Math.max(...AGGLOS_CATALOGUE.map((a) => a.prix)))} FCFA l’unité, hourdis de ${fcfa(Math.min(...HOURDIS_CATALOGUE.map((h) => h.prix)))} à ${fcfa(Math.max(...HOURDIS_CATALOGUE.map((h) => h.prix)))} FCFA, pavés ${fcfa(PRIX_PAVES.nonColore)} à ${fcfa(PRIX_PAVES.colore)} FCFA le m².
📄 Devis en ligne : ${URL_DEVIS}

${SIGNATURE}`;
  }

  if (intention === "commande") {
    return `${bonjour}
Votre demande de commande est bien reçue :
${detailLignes(lignes)}
Soit ${fcfa(totalHT)} FCFA HT d’après le catalogue (TVA 18 % en sus).
${phraseTransport(ville)}

Un responsable de l’usine vous rappelle à ce numéro pour confirmer le prix, le transport et la date de livraison. Rien n’est réservé ni facturé avant cet appel.

${SIGNATURE}`;
  }

  return `${bonjour}
Estimation d’après le catalogue 2CGC (prix HT) :
${detailLignes(lignes)}
Total : ${fcfa(totalHT)} FCFA HT, TVA 18 % en sus.
${phraseTransport(ville)}

Cette estimation ne vaut pas devis : l’usine confirme le prix, le transport et le délai dans sa réponse. Pour un devis détaillé : ${URL_DEVIS}

${SIGNATURE}`;
}
