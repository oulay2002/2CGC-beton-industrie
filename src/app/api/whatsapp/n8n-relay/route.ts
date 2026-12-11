import { SeverityNumber } from '@opentelemetry/api-logs';
import { after, NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { enregistrerLeadWhatsApp } from '@/lib/crm-server';
import { descriptionProduits, lireDemandeN8n, texteJournal } from '@/lib/n8n-relay-payload';
import { loggerProvider, posthogLogExporterLogger } from '@/instrumentation';

// Clé d'API partagée entre le Workflow n8n (Hostinger) et la plateforme 2CGC.
// Aucun repli en dur : une clé présente dans le dépôt n'authentifie personne.
const API_KEY_AUTORISEE = process.env.N8N_RELAY_API_KEY || '';

/**
 * Comparaison sécurisée à temps constant pour prévenir les attaques temporelles
 */
function isKeyValid(providedKey: string | null): boolean {
  if (!providedKey) return false;
  if (!API_KEY_AUTORISEE || API_KEY_AUTORISEE.length < 16) {
    console.error('[n8n-relay] N8N_RELAY_API_KEY non configurée : accès refusé.');
    return false;
  }
  try {
    const a = Buffer.from(providedKey);
    const b = Buffer.from(API_KEY_AUTORISEE);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * POST /api/whatsapp/n8n-relay
 * Recoit les demandes qualifiees par l'agent IA de n8n et les consigne au CRM.
 *
 * Cette route creait une commande pour le chef d'usine et passait le prospect
 * « gagne » des que l'agent lisait « je confirme » dans un message libre. Elle
 * ne fait plus que journaliser : une demande de commande est un prospect a
 * rappeler, et seul l'appel d'un responsable engage l'usine.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Vérification sécurisée à temps constant de la clé d'API
    const apiKey = req.headers.get('x-2cgc-api-key') || req.headers.get('authorization')?.replace('Bearer ', '') || null;

    if (!isKeyValid(apiKey)) {
      console.warn('⚠️ Tentative d\'accès non autorisée à /api/whatsapp/n8n-relay');
      return NextResponse.json({ error: 'Accès non autorisé. Clé API invalide.' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Corps de requête invalide.' }, { status: 400 });
    }

    const demande = lireDemandeN8n(body);
    if ('erreur' in demande) {
      return NextResponse.json({ error: demande.erreur }, { status: 400 });
    }

    // Un simple echange d'information ne fait pas un prospect.
    let leadId: string | null = null;
    if (demande.action !== 'information') {
      const lead = await enregistrerLeadWhatsApp({
        nom: demande.nom,
        telephone: demande.telephone,
        valeurEstimee: demande.totalHT > 0 ? demande.totalHT : undefined,
        produit: descriptionProduits(demande),
        action: texteJournal(demande),
      });
      leadId = lead.id;
    }

    if (posthogLogExporterLogger) {
      posthogLogExporterLogger.emit({
        body: 'n8n relay request processed',
        severityNumber: SeverityNumber.INFO,
        attributes: {
          endpoint: '/api/whatsapp/n8n-relay',
          intention: demande.action,
          article_count: demande.articles.length,
        },
      });
      after(async () => {
        await loggerProvider?.forceFlush();
      });
    }

    const message =
      demande.action === 'commande'
        ? 'Demande de commande consignée au CRM : un responsable rappelle le client pour confirmer. Aucune commande n’est créée automatiquement.'
        : demande.action === 'devis'
          ? 'Demande de prix consignée au CRM ; l’usine confirme le devis.'
          : 'Message d’information, rien à consigner.';

    return NextResponse.json({
      success: true,
      actionProcessed: demande.action,
      leadId,
      message,
      timestamp: new Date().toISOString(),
    }, { status: 200 });

  } catch (error: unknown) {
    console.error('❌ Erreur lors du traitement du relais n8n :', error);
    return NextResponse.json({
      error: 'Erreur interne lors de la prise en compte de la demande n8n',
    }, { status: 500 });
  }
}
