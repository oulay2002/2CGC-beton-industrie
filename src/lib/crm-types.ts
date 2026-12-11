// src/lib/crm-types.ts — Modèle du pipeline commercial et gabarits de messages.
//
// Ce module est pur : aucun accès réseau, aucun accès base, aucun `window`.
// Il est donc importable indifféremment depuis le navigateur et depuis les
// route handlers. Les accès aux données vivent dans :
//   - src/lib/crm-server.ts : lecture/écriture base (service_role, serveur)
//   - src/lib/crm-data.ts   : appels à /api/prospects (navigateur)

import { AGGLOS_CATALOGUE } from './catalogue-agglos.ts';
import { HOURDIS_CATALOGUE, PRIX_HOURDIS } from './catalogue-hourdis.ts';
import { PAVES_CATALOGUE, PRIX_PAVES } from './catalogue-paves.ts';
import { LIVRAISONS } from './livraisons.ts';
import ENTREPRISE_INFO from './entreprise-info.ts';

export interface CRMLead {
  id: string;
  nom: string;
  entreprise: string;
  email: string;
  telephone: string;
  statut: 'nouveau' | 'contacte' | 'devis_envoye' | 'negociation' | 'gagne' | 'perdu';
  valeurEstimee: number;
  source: 'site_web' | 'chatbot' | 'devis_auto' | 'whatsapp' | 'telephone' | 'scraping_btp';
  produitInteresse?: string;
  ville?: string;
  notes?: string;
  activites: CRMActivite[];
  sequences: CRMSequence[];
  dateCreation: string;
  derniereRelance?: string;
  prochainContact?: string;
}

export interface CRMActivite {
  date: string;
  action: string;
  automatique: boolean;
  canal?: 'email' | 'whatsapp' | 'telephone' | 'systeme';
}

export interface CRMSequence {
  id: string;
  nom: string;
  statut: 'en_attente' | 'envoyee' | 'annulee';
  datePrevu: string;
  canal: 'email' | 'whatsapp';
  template: string;
}

// =============================================
// TEMPLATES DE MESSAGES
// =============================================
//
// Ces gabarits partent vers de vrais prospects, parfois sans relecture (les
// sequences automatiques). Ils ne disent donc que le verifiable : les prix et
// les comptes viennent des modules du catalogue, le transport de livraisons.ts,
// les coordonnees d'entreprise-info.ts. Ni delai promis, ni remise codee en
// dur, ni produit que l'usine ne fabrique pas : une offre commerciale est une
// decision du dirigeant, pas d'un fichier.

const fcfa = (n: number) => n.toLocaleString('fr-FR').replace(/[  ]/g, ' ');
const PRIX_AGGLO_MIN = Math.min(...AGGLOS_CATALOGUE.map((a) => a.prix));
const FORMES_PAVES = PAVES_CATALOGUE.map((p) => p.nom.replace('Pavé ', '')).join(', ');
const LIGNE_TRANSPORT = LIVRAISONS.filter((l) => !l.retrait)
  .map((l) => (l.tarifParCamion === 0 ? `${l.fr} : livraison offerte` : `${l.fr} : ${fcfa(l.tarifParCamion)} FCFA par camion de 15 t`))
  .join('\n• ');
const URL_CATALOGUE_PDF = `${ENTREPRISE_INFO.siteWeb}/catalogue-produits-2cgc.pdf`;
const URL_DEVIS = `${ENTREPRISE_INFO.siteWeb}/fr/devis`;
const COORDONNEES = `📞 ${ENTREPRISE_INFO.telephonesFormat}
📧 ${ENTREPRISE_INFO.emailOfficiel}
🏭 ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale} · ${ENTREPRISE_INFO.horaires}`;
const SIGNATURE = `Cordialement,
L'équipe commerciale 2CGC (${ENTREPRISE_INFO.raisonSociale})
${COORDONNEES}`;

const GAMME = `• ${AGGLOS_CATALOGUE.length} formats d'agglos (10, 12, 15 et 20 cm ; creux, pleins, double alvéoles) à partir de ${fcfa(PRIX_AGGLO_MIN)} FCFA l'unité
• ${HOURDIS_CATALOGUE.length} hourdis (12, 15, 16 et 20 cm) à partir de ${fcfa(PRIX_HOURDIS.min)} FCFA l'unité
• Pavés autobloquants ${FORMES_PAVES}, 6 ou 8 cm : ${fcfa(PRIX_PAVES.colore)} FCFA le m² colorés, ${fcfa(PRIX_PAVES.nonColore)} FCFA non colorés`;

export const TEMPLATES_EMAIL: Record<string, { sujet: string; corps: string }> = {
  devis: {
    sujet: 'Votre demande de devis — 2CGC Daloa',
    corps: `Bonjour {nom},

Nous avons bien reçu votre demande concernant : {produit}.

Estimation d'après le catalogue 2CGC : {montant} FCFA HT (TVA 18 % en sus).
Transport par camion de 15 t, déchargement sur chantier compris, selon la ville :
• ${LIGNE_TRANSPORT}

Cette estimation ne vaut pas devis : l'usine confirme le prix, le transport et le délai dans sa réponse.
📄 Catalogue et prix : ${URL_CATALOGUE_PDF}

${SIGNATURE}`,
  },
  bienvenue: {
    sujet: 'Bienvenue chez 2CGC — agglos, hourdis et pavés fabriqués à Daloa',
    corps: `Bonjour {nom},

Merci de votre intérêt pour 2CGC (${ENTREPRISE_INFO.raisonSociale}).

Nous avons bien enregistré votre demande concernant : {produit}.
Un conseiller commercial vous recontacte pour la préciser.

Prix catalogue (HT) :
${GAMME}

🔗 Catalogue en ligne : ${ENTREPRISE_INFO.siteWeb}/fr/catalogue
📝 Devis en ligne : ${URL_DEVIS}

${SIGNATURE}`,
  },
  relance_j2: {
    sujet: 'Suite à votre demande — avez-vous des questions ?',
    corps: `Bonjour {nom},

Je reviens vers vous au sujet de votre demande concernant {produit}.

Avez-vous des questions sur les formats, les prix ou le transport jusqu'à votre chantier ?
Vous pouvez aussi passer voir la fabrication à l'usine : ${ENTREPRISE_INFO.adresseLigne}, Daloa, ${ENTREPRISE_INFO.horaires}.

📞 Répondez à cet email ou appelez le ${ENTREPRISE_INFO.telephonesFormat}

Cordialement,
${ENTREPRISE_INFO.directeurGeneral} — Directeur Général
2CGC, ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale}`,
  },
  relance_j7: {
    sujet: 'Où en est votre projet, {nom} ?',
    corps: `Bonjour {nom},

Votre projet avance ? Nous restons à votre disposition pour le chiffrer d'après le catalogue : {produit}.

📝 Devis en ligne, aux prix catalogue, confirmé ensuite par l'usine : ${URL_DEVIS}
📞 ${ENTREPRISE_INFO.telephonesFormat}
📧 ${ENTREPRISE_INFO.emailOfficiel}

Cordialement,
L'équipe 2CGC
${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale}`,
  },
  gagne: {
    sujet: 'Confirmation de votre commande — 2CGC',
    corps: `Bonjour {nom},

Nous confirmons votre commande 2CGC.

📦 Récapitulatif :
• Produits : {produit}
• Montant : {montant} FCFA

La date de livraison est fixée avec vous par téléphone ; un bordereau de livraison vous est remis au déchargement.

Merci de votre confiance.

Cordialement,
2CGC — ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale}
📞 ${ENTREPRISE_INFO.telephonesFormat}`,
  },
  paves: {
    sujet: 'Pavés autobloquants 2CGC — formes, épaisseurs et prix',
    corps: `Bonjour {nom},

Pour vos cours, parkings et allées, 2CGC fabrique à Daloa quatre formes de pavés autobloquants : ${FORMES_PAVES}, en 6 ou 8 cm d'épaisseur.

Prix catalogue (HT) :
🛣️ Colorés : ${fcfa(PRIX_PAVES.colore)} FCFA le m²
🛣️ Non colorés : ${fcfa(PRIX_PAVES.nonColore)} FCFA le m²

📞 ${ENTREPRISE_INFO.telephonesFormat}
🌐 ${ENTREPRISE_INFO.siteWeb}/fr/catalogue

${SIGNATURE}`,
  },
  prospection_b2b: {
    sujet: 'Fourniture d\'agglos, hourdis et pavés — 2CGC Daloa',
    corps: `Bonjour {nom},

Je suis ${ENTREPRISE_INFO.directeurGeneral}, Directeur Général de 2CGC (${ENTREPRISE_INFO.raisonSociale}) à Daloa.

Nous fabriquons à la presse vibrante, dans notre usine du Quartier Commerce, les préfabriqués béton de vos chantiers avec {entreprise} :
${GAMME}

🚚 Livraison par camion plateau de 15 t, déchargement sur chantier compris :
• ${LIGNE_TRANSPORT}

📄 Catalogue avec cotes, poids et prix : ${URL_CATALOGUE_PDF}
📝 Devis en ligne : ${URL_DEVIS}

Pouvons-nous convenir d'un court échange ?

📞 Contact direct : ${ENTREPRISE_INFO.telephonesFormat}
📧 ${ENTREPRISE_INFO.emailOfficiel}

Bien cordialement,
${ENTREPRISE_INFO.directeurGeneral} — Directeur Général
2CGC SARL Unipersonnel — ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale} (Côte d'Ivoire) — RCCM ${ENTREPRISE_INFO.rccm}

———
Vous recevez ce message parce que votre entreprise exerce dans le bâtiment en Côte d'Ivoire. Pour ne plus en recevoir, répondez « STOP » à cet email ou écrivez à ${ENTREPRISE_INFO.emailOfficiel} : votre adresse sera retirée de nos listes sous 48 heures.
2CGC — ${ENTREPRISE_INFO.adresseLigne}, ${ENTREPRISE_INFO.boitePostale}, Côte d'Ivoire. Conformément à la loi n° 2013-450 relative à la protection des données à caractère personnel.`,
  },
};

export const TEMPLATES_WHATSAPP: Record<string, string> = {
  prospection_b2b: `Bonjour {nom} ({entreprise}) 👋

Je suis ${ENTREPRISE_INFO.directeurGeneral}, de *2CGC Daloa* (${ENTREPRISE_INFO.raisonSociale}).

Nous fabriquons à Daloa, à la presse vibrante :
${GAMME}

🚚 Livraison par camion de 15 t, déchargement sur chantier compris ; offerte à Daloa et sa périphérie.

📄 Catalogue avec cotes, poids et prix : ${URL_CATALOGUE_PDF}

_${ENTREPRISE_INFO.directeurGeneral} — DG 2CGC Daloa_
📞 ${ENTREPRISE_INFO.telephone1}

_Répondez STOP si vous ne souhaitez plus recevoir nos messages._`,
  bienvenue: `Bonjour {nom} 👋

Merci pour votre intérêt pour les produits 2CGC !

Nous avons bien reçu votre demande concernant *{produit}*.

Un conseiller la précise avec vous et l'usine confirme le devis. Avez-vous des questions ? Je suis à votre disposition 🏗️

_${ENTREPRISE_INFO.directeurGeneral} — Directeur Général, 2CGC Daloa_
📞 ${ENTREPRISE_INFO.telephone1}`,

  relance: `Bonjour {nom} 👋

Je me permets de vous relancer concernant votre demande de devis chez *2CGC* : {produit}.

Avez-vous eu l'occasion d'y réfléchir ?

🏭 Vous pouvez passer voir la fabrication à l'usine : ${ENTREPRISE_INFO.adresseLigne}, Daloa, ${ENTREPRISE_INFO.horaires}.
📝 Devis en ligne : ${URL_DEVIS}
📞 ${ENTREPRISE_INFO.telephone1}

Cordialement 🤝`,

  confirmation: `✅ *Confirmation de commande — 2CGC*

Bonjour {nom},

Votre commande est confirmée 🎉

Nous vous appelons pour fixer la date de livraison ; un bordereau de livraison vous est remis au déchargement.

Merci de votre confiance 🤝
_2CGC — ${ENTREPRISE_INFO.adresseLigne}, Daloa_
📞 ${ENTREPRISE_INFO.telephone1}`,
};

// =============================================
// HELPERS PURS
// =============================================

/**
 * Identifiant métier lisible, repris dans les emails et les échanges WhatsApp.
 *
 * La version précédente concaténait 5 chiffres d'horodatage et UN chiffre
 * aléatoire : deux leads créés dans la même milliseconde n'avaient que dix
 * identifiants possibles. Comme cet identifiant est la clé primaire de
 * `prospects_crm`, une collision ne levait aucune erreur — l'upsert écrasait
 * le lead existant. L'import en masse depuis l'annuaire, qui crée les leads en
 * boucle, perdait donc des prospects en silence.
 *
 * On garde un préfixe temporel pour l'ordre de lecture, suivi de cinq
 * caractères tirés au sort dans un alphabet sans I, O, 0 ni 1 : l'identifiant
 * est dicté au téléphone et recopié à la main.
 */
export function genererIdLead(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const octets = new Uint8Array(5);

  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(octets);
  } else {
    for (let i = 0; i < octets.length; i++) octets[i] = Math.floor(Math.random() * 256);
  }

  const suffixe = Array.from(octets)
    .map((o) => alphabet[o % alphabet.length])
    .join('');

  // Base 36 sur l'horodatage : compact, et les identifiants restent triables.
  const horodatage = Date.now().toString(36).toUpperCase().slice(-4);

  return `LEAD-${horodatage}${suffixe}`;
}

function jourISO(decalageJours = 0): string {
  return new Date(Date.now() + decalageJours * 86400000).toISOString().split('T')[0];
}

/** Lien WhatsApp pré-rempli à partir d'un gabarit et de ses variables. */
export function genererLienWhatsApp(
  telephone: string,
  template: string,
  variables: Record<string, string>
): string {
  let message = TEMPLATES_WHATSAPP[template] || TEMPLATES_WHATSAPP.bienvenue;
  Object.entries(variables).forEach(([key, val]) => {
    message = message.replace(new RegExp(`{${key}}`, 'g'), val);
  });
  const tel = telephone.replace(/[\s+\-]/g, '');
  const telFinal = tel.startsWith('225') ? tel : `225${tel}`;
  return `https://wa.me/${telFinal}?text=${encodeURIComponent(message)}`;
}

/**
 * Construit un lead issu d'un devis généré en ligne, séquences de relance
 * comprises. Fonction pure : l'enregistrement est à la charge de l'appelant.
 */
export function construireLeadDepuisDevis(params: {
  nom: string;
  email: string;
  valeur: number;
  produit?: string;
  telephone?: string;
}): CRMLead {
  const { nom, email, valeur, produit, telephone } = params;
  const id = genererIdLead();
  const dateAuj = jourISO();
  const dateJ2 = jourISO(2);
  const dateJ5 = jourISO(5);

  return {
    id,
    nom,
    entreprise: 'Prospect Web',
    email,
    telephone: telephone || 'Non renseigné',
    statut: 'devis_envoye',
    valeurEstimee: valeur,
    source: 'devis_auto',
    produitInteresse: produit || 'Devis en ligne',
    dateCreation: dateAuj,
    prochainContact: dateJ2,
    sequences: [
      { id: `${id}-S1`, nom: 'Email devis J+0', statut: 'envoyee', datePrevu: dateAuj, canal: 'email', template: 'devis' },
      { id: `${id}-S2`, nom: 'Relance email J+2', statut: 'en_attente', datePrevu: dateJ2, canal: 'email', template: 'relance_j2' },
      { id: `${id}-S3`, nom: 'Relance WhatsApp J+5', statut: 'en_attente', datePrevu: dateJ5, canal: 'whatsapp', template: 'relance' },
    ],
    activites: [
      { date: dateAuj, action: `📄 Devis en ligne composé (${valeur.toLocaleString('fr-FR')} FCFA HT au catalogue) — statut "Devis Envoyé"`, automatique: true, canal: 'systeme' },
      { date: dateAuj, action: `📧 Récapitulatif du devis envoyé automatiquement par Email à ${email}`, automatique: true, canal: 'email' },
      ...(telephone && telephone !== 'Non renseigné'
        ? [{ date: dateAuj, action: `💬 Notification automatique WhatsApp transmise au ${telephone}`, automatique: true, canal: 'whatsapp' as const }]
        : []),
      { date: dateAuj, action: '🤖 Séquences de relances automatiques CRM activées (J+2 Email · J+5 WhatsApp)', automatique: true, canal: 'systeme' },
    ],
  };
}

/** Construit un lead saisi à la main par un commercial, séquences comprises. */
export function construireLeadManuel(data: Partial<CRMLead>): CRMLead {
  const id = genererIdLead();
  const dateAuj = jourISO();
  const dateJ2 = jourISO(2);
  const dateJ5 = jourISO(5);
  const dateJ7 = jourISO(7);

  return {
    id,
    nom: data.nom || '',
    entreprise: data.entreprise || '',
    email: data.email || '',
    telephone: data.telephone || '',
    statut: data.statut || 'nouveau',
    valeurEstimee: data.valeurEstimee || 0,
    source: data.source || 'site_web',
    produitInteresse: data.produitInteresse || '',
    ville: data.ville,
    notes: data.notes || '',
    dateCreation: dateAuj,
    prochainContact: dateJ2,
    sequences: [
      { id: `${id}-S1`, nom: 'Email bienvenue J+0', statut: 'en_attente', datePrevu: dateAuj, canal: 'email', template: 'bienvenue' },
      { id: `${id}-S2`, nom: 'Relance email J+2', statut: 'en_attente', datePrevu: dateJ2, canal: 'email', template: 'relance_j2' },
      { id: `${id}-S3`, nom: 'WhatsApp relance J+5', statut: 'en_attente', datePrevu: dateJ5, canal: 'whatsapp', template: 'relance' },
      { id: `${id}-S4`, nom: 'Suivi email J+7', statut: 'en_attente', datePrevu: dateJ7, canal: 'email', template: 'relance_j7' },
    ],
    activites: [
      { date: dateAuj, action: '👤 Lead créé manuellement par le commercial', automatique: false, canal: 'systeme' },
      { date: dateAuj, action: '📧 Séquences automatiques programmées : bienvenue J+0 · relance J+2 · WhatsApp J+5 · suivi J+7', automatique: true, canal: 'systeme' },
    ],
  };
}

/** Construit un lead issu d'une conversation WhatsApp. */
export function construireLeadWhatsApp(params: {
  nom?: string;
  telephone: string;
  valeurEstimee?: number;
  produit?: string;
  statut?: CRMLead['statut'];
  action?: string;
}): CRMLead {
  const id = genererIdLead();
  const dateAuj = jourISO();

  return {
    id,
    nom: params.nom || `Client WA (${params.telephone.slice(-4)})`,
    entreprise: 'Client WhatsApp',
    email: '',
    telephone: params.telephone,
    statut: params.statut || 'contacte',
    valeurEstimee: params.valeurEstimee || 0,
    source: 'whatsapp',
    produitInteresse: params.produit || 'Matériaux BTP',
    dateCreation: dateAuj,
    sequences: [],
    activites: [
      {
        date: dateAuj,
        action: params.action || '💬 Premier contact établi sur WhatsApp',
        automatique: true,
        canal: 'whatsapp',
      },
    ],
  };
}

/** Séquences dues à ce jour, tous leads confondus. */
export function sequencesEnAttente(
  leads: CRMLead[]
): { lead: CRMLead; sequence: CRMSequence }[] {
  const today = jourISO();
  const resultats: { lead: CRMLead; sequence: CRMSequence }[] = [];

  for (const lead of leads) {
    for (const sequence of lead.sequences) {
      if (sequence.statut === 'en_attente' && sequence.datePrevu <= today) {
        resultats.push({ lead, sequence });
      }
    }
  }

  return resultats;
}

/**
 * Corrige le statut d'un lead resté à « nouveau » alors que la réalité du
 * dossier a déjà avancé. Retourne le lead corrigé, ou null s'il était déjà
 * cohérent — ce qui permet à l'appelant de n'écrire que les leads modifiés.
 *
 * L'ancienne règle basculait en « Devis Envoyé » dès qu'une activité contenait
 * le mot « Email ». Comme la création d'un lead programme et envoie un email de
 * bienvenue, tout nouveau prospect y basculait aussitôt : la colonne « Nouveau »
 * restait vide en permanence, et « Devis Envoyé » comptait des prospects à qui
 * rien n'avait été chiffré. On distingue désormais les deux faits :
 *   - un devis ou une proforma réellement émis  → devis_envoye
 *   - un simple contact (bienvenue, relance)    → contacte
 */
export function corrigerStatutIncoherent(lead: CRMLead): CRMLead | null {
  if (lead.statut !== 'nouveau') return null;

  const aRecuUnDevis =
    lead.source === 'devis_auto' ||
    lead.sequences.some((s) => s.statut === 'envoyee' && (s.template === 'devis' || s.template === 'proforma')) ||
    lead.activites.some((a) => /proforma|facture|devis/i.test(a.action));

  const aEteContacte =
    lead.activites.some((a) => a.canal === 'email' || a.canal === 'whatsapp' || a.canal === 'telephone') ||
    lead.sequences.some((s) => s.statut === 'envoyee');

  const nouveauStatut: CRMLead['statut'] | null = aRecuUnDevis
    ? 'devis_envoye'
    : aEteContacte
      ? 'contacte'
      : null;

  if (!nouveauStatut) return null;

  const libelle = nouveauStatut === 'devis_envoye' ? 'Devis Envoyé' : 'Contacté';

  return {
    ...lead,
    statut: nouveauStatut,
    activites: [
      {
        date: new Date().toISOString().split('T')[0],
        action: `🔄 Statut mis à jour automatiquement : "Nouveau" → "${libelle}"`,
        automatique: true,
        canal: 'systeme',
      },
      ...lead.activites,
    ],
  };
}
