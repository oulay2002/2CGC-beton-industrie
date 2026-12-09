// src/lib/faq-data.ts — Données FAQ partagées (affichage + Schema.org FAQPage)

import { ZONES_TARIFEES } from "./livraisons";

// Les tarifs de transport sont recites depuis la liste du devis.
const fcfa = (n: number) => n.toLocaleString("fr-FR");
const ZONES_FR = ZONES_TARIFEES.map((z) => `${z.fr} : ${fcfa(z.tarifParCamion)} FCFA`).join(" ; ");
const ZONES_EN = ZONES_TARIFEES.map((z) => `${z.en}: ${fcfa(z.tarifParCamion)} CFA`).join("; ");

export interface FaqItem {
  cat: string;
  q: { fr: string; en: string };
  a: { fr: string; en: string };
}

// Les categories nommaient leur icone par un emoji. Le projet dispose de
// lucide-react : une icone dessinee, d'un trait et d'une graisse constants,
// tient le role que douze glyphes empruntes a douze polices systeme ne
// tiennent pas. On garde ici le NOM de l'icone ; le rendu est dans FaqClient.
export const FAQ_CATEGORIES = [
  { id: "toutes", label: { fr: "Toutes les questions", en: "All questions" }, icone: "recherche" },
  { id: "produits", label: { fr: "Produits", en: "Products" }, icone: "produits" },
  { id: "devis", label: { fr: "Devis & Commandes", en: "Quotes & Orders" }, icone: "devis" },
  { id: "livraison", label: { fr: "Livraison & Chantier", en: "Delivery & Site" }, icone: "livraison" },
  { id: "paiement", label: { fr: "Paiement & B2B", en: "Payment & B2B" }, icone: "paiement" },
] as const;

export const FAQ_ITEMS: FaqItem[] = [
  {
    cat: "livraison",
    q: {
      fr: "Quels sont les délais de livraison sur chantier ?",
      en: "What are the delivery lead times to construction sites?",
    },
    a: {
      fr: "Le délai dépend de la destination et du volume commandé. 2CGC le confirme dans sa réponse au devis, avec le prix du transport. Vous pouvez aussi enlever votre commande à l'usine de Daloa avec votre propre camion.",
      en: "Lead time depends on the destination and the volume ordered. 2CGC confirms it in its reply to the quote, together with the transport price. You can also collect your order at the Daloa plant with your own truck.",
    },
  },
  {
    cat: "produits",
    q: {
      fr: "Quelle est la résistance mécanique des agglos 2CGC ?",
      en: "What is the mechanical strength of 2CGC concrete blocks?",
    },
    a: {
      fr: "Le catalogue donne les agglos pleins (20, 15 et 12 cm d'épaisseur) pour les murs porteurs et les fondations, et les agglos creux pour les cloisons et les élévations. Nous n’affichons pas de valeur de résistance sans rapport d’essai : demandez-nous la fiche de la référence qui vous intéresse.",
      en: "The catalogue lists solid blocks (20, 15 and 12 cm thick) for load-bearing walls and foundations, and hollow blocks for partitions and elevation walls. We do not publish a strength figure without a test report: ask us for the sheet of the reference you need.",
    },
  },
  {
    cat: "devis",
    q: {
      fr: "Comment obtenir un devis et le télécharger en PDF ?",
      en: "How do I get a quote and download it as a PDF?",
    },
    a: {
      fr: "Remplissez notre demande de devis en ligne en sélectionnant vos produits, quantités et zone de livraison : vous recevez une estimation aux prix catalogue hors taxes, par e-mail ou WhatsApp. 2CGC vous confirme ensuite le devis définitif, avec la TVA (18 %).",
      en: "Fill in our online quote request with your products, quantities and delivery area: you receive an estimate at pre-tax catalogue prices by e-mail or WhatsApp. 2CGC then confirms the final quote, including 18% VAT.",
    },
  },
  {
    cat: "produits",
    q: {
      fr: "Quelle est la différence entre les hourdis français et américains ?",
      en: "What is the difference between French and American type floor blocks (hourdis)?",
    },
    a: {
      fr: "Ce sont deux profils d'entrevous pour planchers à poutrelles. Au catalogue 2CGC, les hourdis français font 12 et 15 cm d'épaisseur (50 × 12 × 20 et 50 × 15 × 20 cm, 18 et 19 kg) et les américains 16 et 20 cm (50 × 16 × 20 et 50 × 20 × 20 cm). L'épaisseur à retenir est celle du plancher prévu par votre maçon ou votre bureau d'études.",
      en: "They are two profiles of infill block for joist floors. In the 2CGC catalogue, French-type blocks are 12 and 15 cm thick (50 × 12 × 20 and 50 × 15 × 20 cm, 18 and 19 kg) and American-type blocks 16 and 20 cm (50 × 16 × 20 and 50 × 20 × 20 cm). The thickness to choose is the one your mason or design office specified for the floor.",
    },
  },
  {
    cat: "livraison",
    q: {
      fr: "Livrez-vous en dehors de Daloa et à l'intérieur du pays ?",
      en: "Do you deliver outside Daloa and nationwide across Ivory Coast?",
    },
    a: {
      fr: `Oui. Le transport se compte par camion de 15 t au départ de l'usine de Daloa, déchargement sur chantier compris. Livraison offerte à Daloa et sa périphérie ; ensuite, par camion : ${ZONES_FR}. Pour une autre destination, demandez un devis : 2CGC répond avec le prix du transport.`,
      en: `Yes. Transport is charged per 15 t truck from the Daloa plant, unloading on site included. Delivery is free in Daloa and its outskirts; beyond that, per truck: ${ZONES_EN}. For any other destination, request a quote: 2CGC replies with the transport price.`,
    },
  },
  {
    cat: "paiement",
    q: {
      fr: "Quels sont les moyens de paiement acceptés ?",
      en: "What payment methods are accepted?",
    },
    a: {
      fr: "Le règlement se fait par virement sur le compte BSIC Daloa de 2CGC (RIB CI154 08521 029041500015 04, celui qui figure sur le catalogue). Les autres modalités, acompte compris, sont précisées avec le devis définitif.",
      en: "Payment is made by bank transfer to the 2CGC account at BSIC Daloa (RIB CI154 08521 029041500015 04, the one printed in the catalogue). Other terms, including any deposit, are set out with the final quote.",
    },
  },
  {
    cat: "paiement",
    q: {
      fr: "Les factures comportent-elles la TVA déductible ?",
      en: "Do your invoices include deductible VAT?",
    },
    a: {
      fr: "Oui. 2CGC est une SARL au régime du Réel Simplifié (Centre des impôts de Daloa 2, compte contribuable 8104005 C, RCCM CI DAL 2013 B. 20779). Les factures mentionnent la TVA de 18 %, que les entreprises assujetties peuvent déduire.",
      en: "Yes. 2CGC is a limited company under the simplified tax regime (Daloa 2 tax centre, taxpayer account 8104005 C, trade register CI DAL 2013 B. 20779). Invoices state the 18% VAT, which VAT-registered companies can deduct.",
    },
  },
  {
    cat: "devis",
    q: {
      fr: "Vendez-vous aux particuliers ou uniquement aux entreprises ?",
      en: "Do you sell to private homeowners or exclusively to businesses?",
    },
    a: {
      fr: "Les deux. Les particuliers achètent à l'unité aux prix du catalogue ; les entreprises de BTP et les promoteurs disposent en plus d'un espace client pour suivre leurs commandes et commander à nouveau.",
      en: "Both. Private individuals buy by the unit at catalogue prices; construction companies and developers also have a customer area to track their orders and reorder.",
    },
  },
];
