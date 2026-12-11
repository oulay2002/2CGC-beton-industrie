// src/lib/whatsapp-service.ts — Reponse automatique aux messages WhatsApp entrants.
//
// La lecture du message et le texte de la reponse sont dans
// whatsapp-analyse.ts (module pur, teste). Ici : le journal CRM.
//
// Le repondeur ne cree plus de commande et n'emet plus de proforma : il
// estime d'apres le catalogue, dit que l'usine confirme, et consigne la
// demande dans le CRM pour qu'un responsable rappelle.

import { enregistrerLeadWhatsApp } from './crm-server';
import { analyserMessage, composerReponse, type IntentionWhatsApp } from './whatsapp-analyse';

export interface WhatsAppIncomingMessage {
  from: string; // Ex: "+225 07 07 12 34 56" ou "2250707123456"
  senderName?: string;
  text: string;
}

export interface WhatsAppResponsePayload {
  success: boolean;
  intent: IntentionWhatsApp;
  replyText: string;
  leadId?: string;
  totalHT?: number;
}

export async function traiterMessageWhatsAppEntrant(
  payload: WhatsAppIncomingMessage
): Promise<WhatsAppResponsePayload> {
  const analyse = analyserMessage(payload.text);
  const replyText = composerReponse(analyse, payload.senderName);

  // Un simple « bonjour » ne fait pas un prospect : seules les demandes de
  // prix ou de commande entrent au CRM. Le statut n'est jamais force ici,
  // pour ne pas faire reculer un prospect deja en negociation.
  let leadId: string | undefined;
  if (analyse.intention !== 'information') {
    const produit = analyse.lignes.map((l) => `${l.quantite}x ${l.nom}`).join(', ') || undefined;
    const montant = analyse.totalHT > 0 ? ` — ${analyse.totalHT.toLocaleString('fr-FR')} FCFA HT au catalogue` : '';
    const lead = await enregistrerLeadWhatsApp({
      nom: payload.senderName,
      telephone: payload.from,
      valeurEstimee: analyse.totalHT > 0 ? analyse.totalHT : undefined,
      produit,
      action:
        analyse.intention === 'commande'
          ? `📞 Demande de commande reçue sur WhatsApp, à rappeler pour confirmer${montant}${analyse.ville ? ` — livraison ${analyse.ville.name}` : ''}`
          : `💬 Demande de prix reçue sur WhatsApp, estimation catalogue envoyée automatiquement${montant}${analyse.ville ? ` — livraison ${analyse.ville.name}` : ''}`,
    });
    leadId = lead.id;
  }

  return {
    success: true,
    intent: analyse.intention,
    replyText,
    leadId,
    totalHT: analyse.totalHT,
  };
}
