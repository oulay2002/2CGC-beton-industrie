// src/lib/whatsapp-service.ts — Service de traitement automatique WhatsApp 2CGC

import { enregistrerLeadWhatsApp } from './crm-server';
import { enregistrerCommandeWhatsApp } from './commandes-server';
import type { CommandeArticle } from './commandes-store';
import { AGGLOS_CATALOGUE } from './catalogue-agglos';
import { HOURDIS_CATALOGUE } from './catalogue-hourdis';

export interface WhatsAppIncomingMessage {
  from: string; // Ex: "+225 07 07 12 34 56" ou "2250707123456"
  senderName?: string;
  text: string;
}

export interface WhatsAppResponsePayload {
  success: boolean;
  intent: 'devis' | 'proforma' | 'commande' | 'information';
  replyText: string;
  leadId?: string;
  commandeId?: string;
  proformaUrl?: string;
  totalTTC?: number;
}

// Tarifs de reference HT : ceux du catalogue, lus et non recopies. Les
// paves prennent le prix des coloris (le PDF donne 7 500 colore, 6 500 non
// colore) ; le message ne dit pas la couleur, le devis definitif tranchera.
interface TarifReference {
  nom: string;
  prix: number;
  unite: string;
}

function tarifAgglo(id: string): TarifReference {
  const a = AGGLOS_CATALOGUE.find((p) => p.id === id);
  if (!a) throw new Error(`Agglo ${id} absent du catalogue`);
  return { nom: a.nom, prix: a.prix, unite: a.unite };
}

function tarifHourdis(id: string): TarifReference {
  const h = HOURDIS_CATALOGUE.find((p) => p.id === id);
  if (!h) throw new Error(`Hourdis ${id} absent du catalogue`);
  return { nom: h.nom, prix: h.prix, unite: 'unité' };
}

const TARIFS_PREFABRIQUES: Record<string, TarifReference> = {
  'agglo_20': tarifAgglo('2'),
  'agglo_15': tarifAgglo('4'),
  'agglo_12': tarifAgglo('6'),
  'agglo_10': tarifAgglo('7'),
  'hourdis_15': tarifHourdis('8'),
  'hourdis_12': tarifHourdis('9'),
  'paves_z7': { nom: 'Pavés Z-7 colorés (240x240x60)', prix: 7500, unite: 'm²' },
  'paves_z13': { nom: 'Pavés Z-13 colorés (130x130x60)', prix: 7500, unite: 'm²' },
};

/**
 * Analyse le texte du message et extrait les articles et quantités
 */
function extraireArticlesEtQuantites(text: string): { articles: CommandeArticle[]; totalHT: number } {
  const textLower = text.toLowerCase();
  const articles: CommandeArticle[] = [];
  let totalHT = 0;

  // Détection des nombres dans le texte
  const matches = textLower.matchAll(/(\d+)\s*(brique|agglo|hourdis|pavé|pave)?\s*(10|12|15|20|z7|z-7|z13|z-13)?/g);

  for (const match of matches) {
    const qte = parseInt(match[1], 10);
    if (isNaN(qte) || qte <= 0) continue;

    const typeStr = match[2] || '';
    const dimStr = (match[3] || '').replace('-', '');

    let key = 'agglo_15'; // Produit par défaut si non spécifié
    if (typeStr.includes('hourdis') || textLower.includes('hourdis')) {
      key = dimStr === '12' ? 'hourdis_12' : 'hourdis_15';
    } else if (typeStr.includes('pav') || textLower.includes('pave') || textLower.includes('pavé')) {
      key = dimStr === 'z13' ? 'paves_z13' : 'paves_z7';
    } else {
      if (dimStr === '20') key = 'agglo_20';
      else if (dimStr === '12') key = 'agglo_12';
      else if (dimStr === '10') key = 'agglo_10';
      else key = 'agglo_15';
    }

    const refProd = TARIFS_PREFABRIQUES[key];
    const sousTotal = qte * refProd.prix;

    // Éviter d'ajouter plusieurs fois le même produit si la regex match plusieurs patterns
    const existant = articles.find(a => a.nom === refProd.nom);
    if (!existant) {
      articles.push({
        nom: refProd.nom,
        quantite: qte,
        prix: refProd.prix,
      });
      totalHT += sousTotal;
    }
  }

  // Si aucun nombre spécifique n'a été extrait, mettre un forfait d'exemple par défaut
  if (articles.length === 0) {
    const qteParDefaut = 1000;
    const refDefault = TARIFS_PREFABRIQUES['agglo_15'];
    articles.push({
      nom: refDefault.nom,
      quantite: qteParDefaut,
      prix: refDefault.prix,
    });
    totalHT = qteParDefaut * refDefault.prix;
  }

  return { articles, totalHT };
}

/**
 * Traite un message WhatsApp entrant et déclenche l'automatisation CRM + Chef d'Usine
 */
export async function traiterMessageWhatsAppEntrant(
  payload: WhatsAppIncomingMessage
): Promise<WhatsAppResponsePayload> {
  const textLower = payload.text.toLowerCase();
  const dateAuj = new Date().toLocaleDateString('fr-FR');
  const telephone = payload.from;

  // Détection de l'intention
  const isCommande = textLower.includes('commander') || textLower.includes('valider') || textLower.includes('achat') || textLower.includes('passer commande');
  const isProforma = textLower.includes('proforma') || textLower.includes('facture proforma') || textLower.includes('bon proforma');
  const isDevis = textLower.includes('devis') || textLower.includes('prix') || textLower.includes('tarif') || textLower.includes('combien');

  const intent = isCommande ? 'commande' : (isProforma ? 'proforma' : (isDevis ? 'devis' : 'information'));

  const { articles, totalHT } = extraireArticlesEtQuantites(payload.text);
  const tva = Math.round(totalHT * 0.18);
  const totalTTC = totalHT + tva;

  let replyText = '';
  let leadId = '';
  let commandeId = '';

  if (isCommande) {
    // 🚚 PASSATION DE COMMANDE DIRECTE
    const commande = await enregistrerCommandeWhatsApp({
      clientNom: payload.senderName || `Client WA (${telephone.slice(-4)})`,
      telephone,
      total: totalTTC,
      articles,
    });
    commandeId = commande.id;

    // Enregistrement dans le CRM
    const lead = await enregistrerLeadWhatsApp({
      nom: payload.senderName,
      telephone,
      valeurEstimee: totalTTC,
      produit: articles.map(a => `${a.quantite}x ${a.nom}`).join(', '),
      statut: 'gagne',
      action: `🎉 Commande validée en direct via WhatsApp (${commande.id}) — Montant : ${totalTTC.toLocaleString('fr-FR')} FCFA. Transmise au Chef d'Usine !`,
    });
    leadId = lead.id;

    replyText = `✅ *COMMANDE CONFIRMÉE — 2CGC DALOA*
    
Bonjour ${payload.senderName || 'cher client'} 👋

Votre commande a été enregistrée avec succès !
🆔 *Réf Commande :* \`${commande.id}\`
📅 *Date :* ${dateAuj}

📋 *Articles réservés :*
${articles.map(a => `• ${a.quantite.toLocaleString('fr-FR')} ${a.nom} à ${(a.prix * a.quantite).toLocaleString('fr-FR')} FCFA HT`).join('\n')}

💰 *Montant HT :* ${totalHT.toLocaleString('fr-FR')} FCFA
🧾 *TVA (18%) :* ${tva.toLocaleString('fr-FR')} FCFA
💵 *TOTAL TTC :* *${totalTTC.toLocaleString('fr-FR')} FCFA*

🏭 *STATUT PRODUCTION :* Transmis au Chef d'Usine à Daloa. Vos produits sont en cours de chargement / préparation.

📞 Pour la livraison ou toute précision :
Tél Direction : +225 07 07 62 17 99 / +225 07 07 85 76 29
_Merci de votre confiance en 2CGC !_`;

  } else if (isProforma || isDevis) {
    // 📝 GÉNÉRATION DE DEVIS / PROFORMA AUTOMATIQUE
    const lead = await enregistrerLeadWhatsApp({
      nom: payload.senderName,
      telephone,
      valeurEstimee: totalTTC,
      produit: articles.map(a => `${a.quantite}x ${a.nom}`).join(', '),
      statut: 'devis_envoye',
      action: `📝 Devis / Proforma automatique généré et transmis sur WhatsApp — Total : ${totalTTC.toLocaleString('fr-FR')} FCFA`,
    });
    leadId = lead.id;

    const refProforma = `PRO-WA-${Date.now().toString().slice(-4)}`;

    replyText = `📄 *PROFORMA AUTOMATIQUE — 2CGC CHEICKNA*
    
Bonjour ${payload.senderName || 'cher bâtisseur'} 👋
Voici votre estimation instantanée pour vos travaux BTP à Daloa :

🆔 *N° Proforma :* \`${refProforma}\`
📅 *Valable jusqu'au :* ${new Date(Date.now() + 7 * 86400000).toLocaleDateString('fr-FR')}

📋 *Détail des matériaux :*
${articles.map(a => `• ${a.quantite.toLocaleString('fr-FR')} ${a.nom} : ${(a.prix * a.quantite).toLocaleString('fr-FR')} FCFA HT`).join('\n')}

----------------------------------
💰 *Total HT :* ${totalHT.toLocaleString('fr-FR')} FCFA
🧾 *TVA (18%) :* ${tva.toLocaleString('fr-FR')} FCFA
⭐️ *NET À PAYER TTC :* *${totalTTC.toLocaleString('fr-FR')} FCFA*
----------------------------------

🧾 Facture avec mentions fiscales (RCCM CI DAL 2013 B. 20779, CC N° 8104005 C)

💬 *Pour confirmer votre commande :*
Répondez simplement *"Commander ${refProforma}"* ou contactez nos dirigeants au +225 07 07 62 17 99.`;

  } else {
    // ℹ️ ASSISTANCE GÉNÉRALE & INFORMATION
    replyText = `👋 *BIENVENUE CHEZ 2CGC BTP DALOA*
    
Je suis le service automatisé 2CGC. Comment puis-je vous aider ?

Vous pouvez me demander directement :
1️⃣ *"Un devis pour 2000 agglos de 15"*
2️⃣ *"Une proforma pour 300m² de pavés Z-7"*
3️⃣ *"Commander 500 hourdis de 15"*

📞 *Assistance directe Direction :*
+225 07 07 62 17 99 / +225 07 07 85 76 29
📍 Usine & Siège : Quartier Commerce (Réf. Pharmacie Appaul), Daloa`;
  }

  return {
    success: true,
    intent,
    replyText,
    leadId,
    commandeId,
    totalTTC,
  };
}
