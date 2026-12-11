import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
const FROM_NAME = process.env.RESEND_FROM_NAME || '2CGC Commercial';
const ENTREPRISE_OFFICIAL_EMAIL = 'cheicknaconstruction@gmail.com';

const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const WHATSAPP_META_ACCESS_TOKEN = process.env.WHATSAPP_META_ACCESS_TOKEN;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
// Aucun repli en dur : ce depot est public, et une cle qu'il contient
// n'authentifie personne. Sans variable d'environnement, le relais n8n reste
// simplement inactif — ce que la route /api/whatsapp/n8n-relay applique deja
// de son cote en refusant toute requete.
const N8N_RELAY_API_KEY = process.env.N8N_RELAY_API_KEY || '';

export interface DevisAutoDispatchPayload {
  reference: string;
  typeDoc?: 'devis' | 'proforma';
  date?: string;
  client: {
    nom: string;
    entreprise?: string;
    telephone: string;
    email: string;
    codePostal?: string;
    adresse?: string;
  };
  lignes: Array<{
    nom: string;
    quantite: number;
    prix: number;
    specification?: string;
  }>;
  recap: {
    totalHT: number;
    tva: number;
    totalTTC: number;
    totalCO2?: number;
  };
  conditions?: {
    validiteJours?: number;
    delaiLivraison?: string;
    modalitePaiement?: string;
  };
  optionLivraison?: boolean;
  zoneNom?: string;
  fraisTransport?: number;
  camionsNecessaires?: number;
  poidsTotalTonnes?: number;
  lang?: string;
}

/**
 * Échappe les caractères actifs en HTML. Les champs du devis sont saisis par un
 * visiteur anonyme : sans cet échappement, ils permettent d'injecter du balisage
 * arbitraire dans les emails envoyés au client et à la direction.
 */
function e(valeur: unknown): string {
  return String(valeur ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Accuse de reception envoye au client : sa demande telle qu'il l'a saisie,
 * aux prix catalogue, et la promesse d'une reponse de 2CGC. Rien d'officiel :
 * ni validite, ni acompte, ni RIB, qui relevent du devis que l'usine etablit
 * ensuite.
 */
function genererHTMLDemande(data: DevisAutoDispatchPayload): string {
  const isEn = data.lang === 'en';
  const { reference, client, lignes, recap, optionLivraison, zoneNom, fraisTransport, camionsNecessaires } = data;
  const dateStr = new Date().toLocaleDateString(isEn ? 'en-GB' : 'fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const nbCamions = Number(camionsNecessaires) || 1;
  const frais = Number(fraisTransport) || 0;

  const lignesHTML = lignes
    .map(
      (l, idx) => `
    <tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#F9FAFB'};border-bottom:1px solid #E5E7EB">
      <td style="padding:12px 14px;color:#111827;font-weight:600;font-size:13px">${e(l.nom)}</td>
      <td style="padding:12px 14px;color:#4B5563;font-size:12px">${e(l.specification || '')}</td>
      <td style="padding:12px 14px;color:#111827;text-align:center;font-weight:600;font-size:13px">${l.quantite.toLocaleString('fr-FR')}</td>
      <td style="padding:12px 14px;color:#374151;text-align:right;font-size:13px">${Math.round(l.prix).toLocaleString('fr-FR')} FCFA</td>
      <td style="padding:12px 14px;color:#002B5B;text-align:right;font-weight:bold;font-size:13px">${Math.round(l.quantite * l.prix).toLocaleString('fr-FR')} FCFA</td>
    </tr>`
    )
    .join('');

  const transportHTML = optionLivraison
    ? `
    <tr style="background:#F5F5F0;border-bottom:1px solid #E5E7EB">
      <td style="padding:12px 14px;color:#002B5B;font-weight:700;font-size:13px">${isEn ? 'Transport' : 'Transport'}</td>
      <td style="padding:12px 14px;color:#4B5563;font-size:12px">${e(zoneNom || 'Daloa')} — ${nbCamions} ${isEn ? 'truck(s) of 15 t' : 'camion(s) de 15 t'}</td>
      <td style="padding:12px 14px;color:#111827;text-align:center;font-weight:600;font-size:13px">${nbCamions}</td>
      <td style="padding:12px 14px;color:#374151;text-align:right;font-size:13px">${frais === 0 ? (isEn ? 'Free' : 'Offert') : `${Math.round(frais / nbCamions).toLocaleString('fr-FR')} FCFA`}</td>
      <td style="padding:12px 14px;color:#002B5B;text-align:right;font-weight:bold;font-size:13px">${frais === 0 ? '0 FCFA' : `${Math.round(frais).toLocaleString('fr-FR')} FCFA`}</td>
    </tr>`
    : `
    <tr style="background:#F5F5F0;border-bottom:1px solid #E5E7EB">
      <td style="padding:12px 14px;color:#002B5B;font-weight:700;font-size:13px">${isEn ? 'Pickup' : 'Retrait'}</td>
      <td style="padding:12px 14px;color:#4B5563;font-size:12px">${isEn ? 'At the 2CGC plant, Daloa' : 'À l’usine 2CGC, Daloa'}</td>
      <td style="padding:12px 14px;text-align:center;font-size:13px">—</td>
      <td style="padding:12px 14px;text-align:right;font-size:13px">—</td>
      <td style="padding:12px 14px;color:#002B5B;text-align:right;font-weight:bold;font-size:13px">0 FCFA</td>
    </tr>`;

  const lieu = client.adresse || client.codePostal || (optionLivraison ? zoneNom : isEn ? 'Pickup at the Daloa plant' : 'Retrait à l’usine de Daloa');
  const texteWhatsApp = isEn
    ? `Hello 2CGC, I am writing about my quote request ${reference}.`
    : `Bonjour 2CGC, je vous écris au sujet de ma demande de devis ${reference}.`;

  return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#1F2937;max-width:680px">
      <div style="border-bottom:2px solid #002B5B;padding-bottom:16px;margin-bottom:20px">
        <h2 style="margin:0 0 4px 0;color:#002B5B;font-size:22px;font-weight:900">${isEn ? 'Quote request' : 'Demande de devis'} N° ${e(reference)}</h2>
        <p style="margin:0;font-size:13px;color:#4B5563">${isEn ? 'Received on' : 'Reçue le'} <strong>${dateStr}</strong></p>
      </div>

      <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6">
        ${isEn
          ? `Hello ${e(client.nom)}, we have received your request. 2CGC will get back to you on <strong>${e(client.telephone)}</strong> with a firm price, the transport cost and the lead time.`
          : `Bonjour ${e(client.nom)}, nous avons bien reçu votre demande. 2CGC vous répond au <strong>${e(client.telephone)}</strong> avec un prix ferme, le coût du transport et le délai.`}
      </p>

      <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:10px;padding:14px 18px;margin-bottom:20px">
        <table style="width:100%;font-size:13px;color:#374151">
          <tr>
            <td style="padding:3px 0;width:30%;color:#4B5563">${isEn ? 'Name' : 'Nom'} :</td>
            <td style="padding:3px 0;font-weight:bold;color:#111827">${e(client.nom)}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;color:#4B5563">${isEn ? 'WhatsApp' : 'WhatsApp'} :</td>
            <td style="padding:3px 0;font-weight:bold;color:#002B5B">${e(client.telephone)}</td>
          </tr>
          ${client.email ? `<tr>
            <td style="padding:3px 0;color:#4B5563">Email :</td>
            <td style="padding:3px 0">${e(client.email)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding:3px 0;color:#4B5563">${isEn ? 'Delivery' : 'Livraison'} :</td>
            <td style="padding:3px 0;font-weight:600;color:#111827">${e(lieu)}</td>
          </tr>
        </table>
      </div>

      <div style="overflow-x:auto;margin-bottom:20px">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#002B5B;color:#FFFFFF">
              <th style="padding:10px 14px;text-align:left">${isEn ? 'Product' : 'Produit'}</th>
              <th style="padding:10px 14px;text-align:left">${isEn ? 'Use' : 'Usage'}</th>
              <th style="padding:10px 14px;text-align:center">${isEn ? 'Qty' : 'Qté'}</th>
              <th style="padding:10px 14px;text-align:right">${isEn ? 'Unit price excl. VAT' : 'P.U. HT'}</th>
              <th style="padding:10px 14px;text-align:right">${isEn ? 'Total excl. VAT' : 'Total HT'}</th>
            </tr>
          </thead>
          <tbody>
            ${lignesHTML}
            ${transportHTML}
          </tbody>
        </table>
      </div>

      <div style="margin-left:auto;max-width:320px;background:#F9FAFB;border:1px solid #D1D5DB;border-radius:10px;padding:14px 18px;margin-bottom:20px">
        <table style="width:100%;font-size:13px">
          <tr>
            <td style="padding:4px 0;color:#4B5563">${isEn ? 'Total excl. VAT' : 'Total HT'} :</td>
            <td style="padding:4px 0;text-align:right;font-weight:bold;color:#111827">${Math.round(recap.totalHT).toLocaleString('fr-FR')} FCFA</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#4B5563">${isEn ? 'VAT (18%)' : 'TVA (18 %)'} :</td>
            <td style="padding:4px 0;text-align:right;color:#4B5563">${Math.round(recap.tva).toLocaleString('fr-FR')} FCFA</td>
          </tr>
          <tr style="border-top:2px solid #002B5B">
            <td style="padding:10px 0 4px 0;font-size:15px;font-weight:900;color:#002B5B">${isEn ? 'Estimated total incl. VAT' : 'Total TTC estimé'} :</td>
            <td style="padding:10px 0 4px 0;text-align:right;font-size:17px;font-weight:900;color:#002B5B">${Math.round(recap.totalTTC).toLocaleString('fr-FR')} FCFA</td>
          </tr>
        </table>
      </div>

      <p style="margin:0 0 20px 0;font-size:12px;color:#4B5563;line-height:1.6">
        ${isEn
          ? 'Amounts are calculated at catalogue prices excl. VAT. The final quote is issued by 2CGC.'
          : 'Montants calculés aux prix catalogue HT. Le devis définitif est établi par 2CGC.'}
      </p>

      <div style="text-align:center;padding:4px 0 16px 0">
        <a href="https://wa.me/2250707621799?text=${encodeURIComponent(texteWhatsApp)}"
           style="background:#25D366;color:#07162B;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:8px;font-size:13px;display:inline-block">
          ${isEn ? 'Write to 2CGC on WhatsApp' : 'Écrire à 2CGC sur WhatsApp'}
        </a>
      </div>

      <p style="margin:0;font-size:12px;color:#4B5563;text-align:center;line-height:1.6">
        2CGC — Quartier Commerce, Daloa · +225 07 07 62 17 99 / +225 07 07 85 76 29 · ${isEn ? 'Mon–Sat, 7 am–6 pm' : 'Lun–Sam, 7 h–18 h'}
      </p>
    </div>
  `;
}

/**
 * Texte envoye sur le WhatsApp du client, et version texte du courriel.
 */
function genererTexteWhatsApp(data: DevisAutoDispatchPayload): string {
  const isEn = data.lang === 'en';
  const { reference, client, lignes, recap, optionLivraison, zoneNom, fraisTransport, camionsNecessaires } = data;
  const nbCamions = Number(camionsNecessaires) || 1;
  const frais = Number(fraisTransport) || 0;

  const recapArticles = lignes
    .map(l => `• ${l.nom} × ${l.quantite.toLocaleString('fr-FR')} = ${Math.round(l.quantite * l.prix).toLocaleString('fr-FR')} FCFA`)
    .join('\n');

  const transportStr = optionLivraison
    ? frais === 0
      ? isEn
        ? `\nDelivery: ${zoneNom || 'Daloa'} (free)`
        : `\nLivraison : ${zoneNom || 'Daloa'} (offerte)`
      : isEn
        ? `\nTransport: ${nbCamions} truck(s) of 15 t to ${zoneNom} (${Math.round(frais).toLocaleString('fr-FR')} FCFA)`
        : `\nTransport : ${nbCamions} camion(s) de 15 t vers ${zoneNom} (${Math.round(frais).toLocaleString('fr-FR')} FCFA)`
    : isEn
      ? '\nPickup at the 2CGC plant, Daloa'
      : '\nRetrait à l’usine 2CGC, Daloa';

  return isEn
    ? `*QUOTE REQUEST No. ${reference} — 2CGC DALOA*

Hello ${client.nom}, we have received your request:

${recapArticles}${transportStr}

Total excl. VAT: ${Math.round(recap.totalHT).toLocaleString('fr-FR')} FCFA
VAT (18%): ${Math.round(recap.tva).toLocaleString('fr-FR')} FCFA
*Estimated total incl. VAT: ${Math.round(recap.totalTTC).toLocaleString('fr-FR')} FCFA*

Amounts at catalogue prices. 2CGC will get back to you on ${client.telephone} with a firm price, transport and lead time.
2CGC: +225 07 07 62 17 99 / +225 07 07 85 76 29 — Mon–Sat, 7 am–6 pm`
    : `*DEMANDE DE DEVIS N° ${reference} — 2CGC DALOA*

Bonjour ${client.nom}, nous avons bien reçu votre demande :

${recapArticles}${transportStr}

Total HT : ${Math.round(recap.totalHT).toLocaleString('fr-FR')} FCFA
TVA (18 %) : ${Math.round(recap.tva).toLocaleString('fr-FR')} FCFA
*Total TTC estimé : ${Math.round(recap.totalTTC).toLocaleString('fr-FR')} FCFA*

Montants aux prix catalogue. 2CGC vous répond au ${client.telephone} avec un prix ferme, le transport et le délai.
2CGC : +225 07 07 62 17 99 / +225 07 07 85 76 29 — Lun–Sam, 7 h–18 h`;
}

/**
 * POST /api/devis/auto-dispatch
 * Déclenche automatiquement :
 * 1. L'envoi de la facture proforma par Email au client
 * 2. L'envoi de l'alerte commerciale détaillée à l'équipe dirigeante (cheicknaconstruction@gmail.com)
 * 3. L'envoi automatique WhatsApp (via Meta Cloud API ou relais n8n)
 */
export async function POST(req: NextRequest) {
  try {
    // Cette route est volontairement ouverte : un visiteur anonyme configure
    // son devis et reçoit sa proforma. Elle fait donc partir un courriel
    // depuis le domaine vérifié de 2CGC vers une adresse que l'appelant
    // fournit. Le contenu est échappé (cf. `e`), mais l'envoi lui-même reste
    // abusable : d'où deux compteurs, l'un par appelant, l'autre par
    // destinataire, pour qu'une seule source ne puisse pas arroser une liste.
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`devis_dispatch_${clientIp}`, { limit: 4, windowMs: 60 * 1000 });
    if (!rateCheck.success) {
      return NextResponse.json({ error: 'Trop de requêtes de génération de devis. Veuillez patienter.' }, { status: 429 });
    }

    const body: DevisAutoDispatchPayload = await req.json();
    const { reference, client, lignes, recap } = body;

    if (!reference || !client || !client.nom || !client.telephone || !lignes || lignes.length === 0) {
      return NextResponse.json({ error: 'Données de devis incomplètes (reference, nom, téléphone, lignes requis)' }, { status: 400 });
    }

    // Un même destinataire (adresse, ou numéro si l'email n'est pas donné)
    // ne reçoit pas plus de trois accusés par quart d'heure, quelle que soit
    // l'origine de la demande. Un client légitime n'en demande pas davantage ;
    // un envoi en masse, si.
    const destinataire = String(client.email || client.telephone).trim().toLowerCase();
    const quotaDestinataire = checkRateLimit(`devis_dispatch_to_${destinataire}`, {
      limit: 3,
      windowMs: 15 * 60 * 1000,
    });
    if (!quotaDestinataire.success) {
      return NextResponse.json(
        { error: 'Trop de devis déjà envoyés à cette adresse. Veuillez patienter.' },
        { status: 429 },
      );
    }

    const isEn = body.lang === 'en';
    const totalTTCFormate = Math.round(recap.totalTTC).toLocaleString('fr-FR');
    const sujetClient = isEn
      ? `Your quote request No. ${reference} — 2CGC`
      : `Votre demande de devis N° ${reference} — 2CGC`;

    const htmlContent = genererHTMLDemande(body);
    const whatsappText = genererTexteWhatsApp(body);

    let emailClientEnvoye = false;
    let emailDirectionEnvoye = false;
    let whatsappEnvoye = false;
    let whatsappMode = 'simulation';

    // ─────────────────────────────────────────────────────────────
    // 1. ENVOI AUTOMATIQUE EMAIL AU CLIENT
    // ─────────────────────────────────────────────────────────────
    try {
      if (!client.email) {
        // Pas d'adresse : la réponse viendra par WhatsApp ou par appel.
      } else if (RESEND_API_KEY && RESEND_API_KEY !== 're_VOTRE_CLE_ICI') {
        const adminEmail = process.env.RESEND_ADMIN_EMAIL || '';
        const fromEmail = FROM_EMAIL || 'onboarding@resend.dev';
        const isTestMode = fromEmail === 'onboarding@resend.dev';
        const realTo = isTestMode && adminEmail ? adminEmail : client.email;
        const finalSujet = isTestMode && adminEmail && client.email !== adminEmail
          ? `[Pour: ${client.email}] ${sujetClient}`
          : sujetClient;

        const resEmail = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: `${FROM_NAME} <${fromEmail}>`,
            to: [realTo],
            subject: finalSujet,
            html: htmlContent,
            text: whatsappText,
          }),
        });

        emailClientEnvoye = resEmail.ok;
      } else {
        console.log(`\n📧 [SIMULATION EMAIL CLIENT] Vers : ${client.email} | Réf : ${reference}`);
        emailClientEnvoye = true;
      }
    } catch (e) {
      console.error('Erreur lors de l\'envoi email client proforma:', e);
    }

    // ─────────────────────────────────────────────────────────────
    // 2. ENVOI AUTOMATIQUE EMAIL À LA DIRECTION / SERVICE COMMERCIAL
    // ─────────────────────────────────────────────────────────────
    try {
      const sujetDirection = `🚨 [NOUVEAU DEVIS CRM] ${reference} — ${client.nom} (${totalTTCFormate} FCFA)`;
      const telClean = client.telephone.replace(/\D/g, '');
      const linkWhatsApp = `https://wa.me/${telClean.startsWith('225') ? telClean : `225${telClean}`}?text=${encodeURIComponent(
        `Bonjour ${client.nom}, je suis le Directeur Commercial de 2CGC. J'ai bien reçu votre demande de devis ${reference} (${totalTTCFormate} FCFA TTC estimés au catalogue). Je vous confirme le prix, le transport et le délai.`
      )}`;

      const htmlDirection = `
        <div style="font-family:'Segoe UI',Arial,sans-serif;color:#1F2937">
          <div style="background:#002B5B;color:#FFFFFF;padding:16px;border-radius:8px;margin-bottom:20px">
            <h3 style="margin:0;color:#FFD700">🚨 Nouvelle demande de devis</h3>
            <p style="margin:4px 0 0 0;font-size:13px">Générée en ligne sur la plateforme 2CGC</p>
          </div>

          <table style="width:100%;font-size:13px;border:1px solid #E5E7EB;border-radius:8px;padding:12px;margin-bottom:20px">
            <tr><td><strong>Référence :</strong></td><td>${e(reference)}</td></tr>
            <tr><td><strong>Client :</strong></td><td>${e(client.nom)}</td></tr>
            <tr><td><strong>Téléphone :</strong></td><td><a href="tel:${e(client.telephone)}">${e(client.telephone)}</a></td></tr>
            <tr><td><strong>Email :</strong></td><td>${client.email ? `<a href="mailto:${e(client.email)}">${e(client.email)}</a>` : 'non renseigné'}</td></tr>
            <tr><td><strong>Destination :</strong></td><td>${e(client.adresse || client.codePostal || body.zoneNom || 'Daloa')}</td></tr>
            <tr><td><strong>Montant Total TTC :</strong></td><td><span style="font-size:16px;color:#002B5B;font-weight:bold">${totalTTCFormate} FCFA</span></td></tr>
          </table>

          <div style="margin-bottom:20px">
            <a href="${linkWhatsApp}" style="background:#25D366;color:#FFF;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block;margin-right:10px">
              💬 Relancer le client sur WhatsApp
            </a>
            <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://2cgc-industrie.com'}/dirigeant/crm" style="background:#002B5B;color:#FFF;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">
              📊 Ouvrir le CRM Dirigeant
            </a>
          </div>

          <div style="border-top:1px solid #E5E7EB;padding-top:14px">
            ${htmlContent}
          </div>
        </div>
      `;

      if (RESEND_API_KEY && RESEND_API_KEY !== 're_VOTRE_CLE_ICI') {
        const fromEmail = FROM_EMAIL || 'onboarding@resend.dev';
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: `${FROM_NAME} <${fromEmail}>`,
            to: [ENTREPRISE_OFFICIAL_EMAIL],
            subject: sujetDirection,
            html: htmlDirection,
            text: `Nouveau devis ${reference} : Client ${client.nom}, Tél: ${client.telephone}, Total TTC: ${totalTTCFormate} FCFA`,
          }),
        });
        emailDirectionEnvoye = true;
      } else {
        console.log(`\n📧 [SIMULATION EMAIL DIRECTION] Vers : ${ENTREPRISE_OFFICIAL_EMAIL} | Sujet : ${sujetDirection}`);
        emailDirectionEnvoye = true;
      }
    } catch (e) {
      console.error('Erreur lors de l\'envoi email direction proforma:', e);
    }

    // ─────────────────────────────────────────────────────────────
    // 3. ENVOI / RELAIS AUTOMATIQUE WHATSAPP
    // ─────────────────────────────────────────────────────────────
    const telClean = client.telephone.replace(/\D/g, '');
    const formattedPhone = telClean.startsWith('225') ? telClean : `225${telClean}`;

    // A) Meta WhatsApp Cloud API officiel (si configuré)
    if (WHATSAPP_PHONE_NUMBER_ID && WHATSAPP_META_ACCESS_TOKEN) {
      try {
        const resWA = await fetch(`https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${WHATSAPP_META_ACCESS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: formattedPhone,
            type: 'text',
            text: { body: whatsappText },
          }),
        });

        if (resWA.ok) {
          whatsappEnvoye = true;
          whatsappMode = 'meta_cloud_api';
        }
      } catch (waErr) {
        console.warn('Erreur envoi direct Meta WhatsApp Cloud API:', waErr);
      }
    }

    // B) Webhook n8n (Hostinger) si configuré
    if (!whatsappEnvoye && N8N_WEBHOOK_URL) {
      try {
        const resN8n = await fetch(N8N_WEBHOOK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-2cgc-api-key': N8N_RELAY_API_KEY,
          },
          body: JSON.stringify({
            action: 'proforma',
            reference,
            client,
            articles: lignes,
            totalHT: recap.totalHT,
            tva: recap.tva,
            totalTTC: recap.totalTTC,
            whatsappText,
          }),
        });

        if (resN8n.ok) {
          whatsappEnvoye = true;
          whatsappMode = 'n8n_webhook';
        }
      } catch (n8nErr) {
        console.warn('Erreur relais n8n WhatsApp:', n8nErr);
      }
    }

    // Ni Meta ni n8n ne sont configurés : on le signale au lieu de prétendre
    // un envoi. `whatsappEnvoye` reste à false, l'interface peut alors proposer
    // le lien wa.me ci-dessous comme solution de repli manuelle.
    if (!whatsappEnvoye) {
      console.log(`\n💬 [WhatsApp non configuré — aucun envoi] Destinataire visé : +${formattedPhone}`);
      whatsappMode = 'non_configure';
    }

    const whatsappDirectUrl = `https://wa.me/2250707621799?text=${encodeURIComponent(whatsappText)}`;

    return NextResponse.json({
      success: true,
      reference,
      emailClientEnvoye,
      emailDirectionEnvoye,
      whatsappEnvoye,
      whatsappMode,
      whatsappDirectUrl,
      message: isEn
        ? `Quote request ${reference} received.`
        : `Demande de devis ${reference} reçue.`,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    // Le detail reste dans les journaux serveur : renvoyer error.message a
    // l'appelant divulgue des informations internes (chemins, requetes SQL,
    // noms de variables d'environnement) a un point d'entree public.
    console.error('Erreur dans /api/devis/auto-dispatch:', error);
    return NextResponse.json(
      { error: 'Erreur lors du traitement automatique du devis' },
      { status: 500 }
    );
  }
}
