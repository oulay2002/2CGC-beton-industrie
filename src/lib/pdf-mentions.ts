// src/lib/pdf-mentions.ts — Les mentions du PDF selon sa nature.
//
// Module pur, teste : generer-pdf.ts (jsPDF, navigateur) ne fait que dessiner
// ce qui est decide ici. Un devis estimatif compose en ligne par le visiteur
// n'engage pas 2CGC : il ne porte ni validite, ni RIB, ni « net a payer »,
// ni cachet, ni « bon pour accord ». La facture proforma d'une commande deja
// passee (espace client) garde ses modalites, sans promettre de delai.

export type TypeDocPDF = 'proforma' | 'devis';

export interface MentionsPDF {
  titre: string;
  /** Deuxieme ligne du cadre document : libelle et valeur. */
  nature: { libelle: string; valeur: string };
  conditions: string[];
  libelleTotal: string;
  arrete: (montantLettres: string) => string;
  /** Le client signe « bon pour accord » et 2CGC appose son cachet. */
  blocSignature: boolean;
  /** Le RIB n'a sa place que sur un document qui appelle un reglement. */
  ribVisible: boolean;
  /** Ligne de pied de page a la place de la signature, pour un devis. */
  piedDevis?: string;
  prefixeFichier: string;
}

const RIB = 'BSIC Daloa — RIB : CI154 08521 029041500015 04';
const FISCAL = '• CC N° : 8104005 C • Régime : RÉEL SIMPLIFIÉ Daloa 2';
const MANUTENTION = '• Transport par camion de 15 t, déchargement sur chantier compris.';

export function mentionsPDF(
  typeDoc: TypeDocPDF | undefined,
  options: { delaiLivraison?: string; validiteJours?: number; dateValidite: string },
): MentionsPDF {
  if (typeDoc === 'devis') {
    return {
      titre: 'DEVIS ESTIMATIF',
      nature: { libelle: 'Nature :', valeur: 'Estimation, sans engagement' },
      conditions: [
        '• Montants aux prix catalogue HT ; TVA 18 % comprise dans le total TTC.',
        '• Le devis définitif, le transport et le délai sont confirmés par 2CGC.',
        `• Livraison : ${options.delaiLivraison || 'à préciser'}.`,
        MANUTENTION,
        '• Document composé en ligne : il ne vaut ni devis signé ni facture.',
      ],
      libelleTotal: 'TOTAL ESTIMÉ TTC :',
      arrete: (m) => `« Arrêté le présent devis estimatif à la somme de : ${m} Francs CFA TTC. »`,
      blocSignature: false,
      ribVisible: false,
      piedDevis: 'Pour un devis signé, 2CGC vous répond à partir de cette demande, par téléphone ou par email.',
      prefixeFichier: 'Devis',
    };
  }
  return {
    titre: 'FACTURE PROFORMA',
    nature: { libelle: 'Validité offre :', valeur: `${options.dateValidite} (${options.validiteJours || 30} jours)` },
    conditions: [
      '• Modalité : Acompte 50% à la commande, solde avant déchargement.',
      `• Domiciliation : ${RIB}`,
      FISCAL,
      '• Délai de livraison : convenu à la commande.',
      MANUTENTION,
    ],
    libelleTotal: 'NET À PAYER TTC :',
    arrete: (m) => `« Arrêtée la présente facture proforma à la somme de : ${m} Francs CFA TTC. »`,
    blocSignature: true,
    ribVisible: true,
    prefixeFichier: 'Proforma',
  };
}
