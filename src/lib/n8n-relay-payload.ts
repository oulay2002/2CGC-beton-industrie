// src/lib/n8n-relay-payload.ts — Lecture de la charge envoyee par l'agent n8n.
//
// Module pur, teste : il normalise ce que l'agent IA (Gemini, sur n8n) a
// qualifie et prepare le texte du journal CRM. La route n8n-relay l'appelle
// puis consigne le prospect. Rien ici ne cree de commande ni ne force un
// statut : l'agent propose une estimation, l'usine confirme, un responsable
// rappelle.

import type { CommandeArticle } from "./commandes-store.ts";

export type ActionN8n = "devis" | "commande" | "information";

export interface DemandeN8n {
  action: ActionN8n;
  nom?: string;
  telephone: string;
  adresse?: string;
  articles: CommandeArticle[];
  /** Somme des lignes quand il y en a, sinon le total annonce par l'agent. */
  totalHT: number;
  notes?: string;
}

const ARTICLES_MAX = 50;
const QUANTITE_MAX = 100000;

const texte = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const t = v.trim().slice(0, max);
  return t || undefined;
};

const nombre = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.replace(/[\s  ]/g, "")) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

// « proforma » etait une action acceptee : on la lit encore, comme une demande
// de prix, pour qu'un ancien workflow ne tombe pas en erreur.
export function lireAction(v: unknown): ActionN8n {
  if (v === "commande") return "commande";
  if (v === "information") return "information";
  return "devis";
}

export function lireArticles(v: unknown): CommandeArticle[] {
  if (!Array.isArray(v)) return [];
  const articles: CommandeArticle[] = [];
  for (const brut of v.slice(0, ARTICLES_MAX)) {
    if (!brut || typeof brut !== "object") continue;
    const a = brut as Record<string, unknown>;
    const nom = texte(a.nom, 120);
    const quantite = nombre(a.quantite);
    const prix = nombre(a.prix);
    if (!nom || quantite === null || prix === null) continue;
    if (quantite <= 0 || quantite > QUANTITE_MAX || prix < 0) continue;
    const produitId = texte(a.produitId, 40);
    articles.push(produitId ? { produitId, nom, quantite, prix } : { nom, quantite, prix });
  }
  return articles;
}

export function lireDemandeN8n(body: unknown): DemandeN8n | { erreur: string } {
  if (!body || typeof body !== "object") return { erreur: "Corps de requête invalide." };
  const b = body as Record<string, unknown>;
  const client = (b.client && typeof b.client === "object" ? b.client : {}) as Record<string, unknown>;

  const telephone = texte(client.telephone, 40);
  if (!telephone || telephone.replace(/\D/g, "").length < 8) {
    return { erreur: "Le champ client.telephone est requis." };
  }

  const articles = lireArticles(b.articles);
  const totalAnnonce = nombre(b.totalHT);
  const totalHT =
    articles.length > 0
      ? articles.reduce((s, a) => s + a.quantite * a.prix, 0)
      : totalAnnonce !== null && totalAnnonce >= 0
        ? totalAnnonce
        : 0;

  return {
    action: lireAction(b.action),
    nom: texte(client.nom, 120),
    telephone,
    adresse: texte(client.adresse, 200),
    articles,
    totalHT,
    notes: texte(b.notesAgentIA, 500),
  };
}

export function descriptionProduits(d: DemandeN8n): string | undefined {
  return d.articles.map((a) => `${a.quantite}x ${a.nom}`).join(", ") || undefined;
}

/** La ligne du journal CRM : ce qui s'est passe, sans rien promettre. */
export function texteJournal(d: DemandeN8n): string {
  const montant = d.totalHT > 0 ? ` — ${d.totalHT.toLocaleString("fr-FR")} FCFA HT au catalogue` : "";
  const lieu = d.adresse ? ` — livraison ${d.adresse}` : "";
  return d.action === "commande"
    ? `📞 Demande de commande reçue sur WhatsApp (agent n8n), à rappeler pour confirmer le prix, le transport et la date${montant}${lieu}`
    : `💬 Demande de prix reçue sur WhatsApp (agent n8n), estimation catalogue envoyée par l’agent, l’usine confirme${montant}${lieu}`;
}
