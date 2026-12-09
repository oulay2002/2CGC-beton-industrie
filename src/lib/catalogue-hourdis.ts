// src/lib/catalogue-hourdis.ts — Les quatre hourdis du catalogue 2CGC.
//
// Source : public/catalogue-produits-2cgc.pdf, pages 3 et 4 (releve du
// 27/10/2026). Cotes, poids et prix HT sont recopies tels quels ; le PDF ne
// donne pas le poids du hourdis 20, et rien ici ne l'invente. Les photos
// sont celles que le PDF place en face de chaque ligne : les deux hourdis
// americains y partagent la meme.
//
// Le catalogue en ligne, la page devis, le JSON-LD et le chatbot lisent
// tous cette liste : ils ne peuvent plus diverger.

export interface HourdisCatalogue {
  id: string;
  nom: string;
  nomEn: string;
  type: "francais" | "americain";
  description: string;
  descriptionEn: string;
  image: string;
  /** Cotes du PDF : longueur x epaisseur x hauteur, en millimetres. */
  dimensions: string;
  /** Poids du PDF, ou null quand il n'y figure pas. */
  poidsKg: number | null;
  prix: number;
}

export const HOURDIS_CATALOGUE: HourdisCatalogue[] = [
  {
    id: "8",
    nom: "Hourdis 15 Français",
    nomEn: "Floor block 15 French",
    type: "francais",
    description: "Entrevous de plancher type français, 15 cm d'épaisseur.",
    descriptionEn: "French-type floor infill block, 15 cm thick.",
    image: "/images/produits/page_1_img_15.jpeg",
    dimensions: "500x150x200mm",
    poidsKg: 19,
    prix: 430,
  },
  {
    id: "9",
    nom: "Hourdis 12 Français",
    nomEn: "Floor block 12 French",
    type: "francais",
    description: "Entrevous de plancher type français, 12 cm d'épaisseur.",
    descriptionEn: "French-type floor infill block, 12 cm thick.",
    image: "/images/produits/page_2_img_6.jpeg",
    dimensions: "500x120x200mm",
    poidsKg: 18,
    prix: 380,
  },
  {
    id: "10",
    nom: "Hourdis 16 Américain",
    nomEn: "Floor block 16 American",
    type: "americain",
    description: "Entrevous de plancher type américain, 16 cm d'épaisseur.",
    descriptionEn: "American-type floor infill block, 16 cm thick.",
    image: "/images/produits/page_2_img_2.jpeg",
    dimensions: "500x160x200mm",
    poidsKg: 17,
    prix: 600,
  },
  {
    id: "11",
    nom: "Hourdis 20 Américain",
    nomEn: "Floor block 20 American",
    type: "americain",
    description: "Entrevous de plancher type américain, 20 cm d'épaisseur.",
    descriptionEn: "American-type floor infill block, 20 cm thick.",
    image: "/images/produits/page_2_img_10.jpeg",
    dimensions: "500x200x200mm",
    poidsKg: null,
    prix: 700,
  },
];

/**
 * Poids retenu pour le tonnage quand le PDF ne le donne pas : le plus lourd
 * des hourdis releves. Un hourdis 20 pese sans doute un peu plus, le nombre
 * de camions est donc estime au plus juste, et 2CGC le confirme dans sa
 * reponse. Ce chiffre ne s'affiche jamais comme une fiche technique.
 */
export const POIDS_HOURDIS_ESTIME_KG = Math.max(
  ...HOURDIS_CATALOGUE.flatMap((h) => (h.poidsKg === null ? [] : [h.poidsKg])),
);

/** Les prix extremes des hourdis, pour les phrases qui resument la gamme. */
export const PRIX_HOURDIS = {
  min: Math.min(...HOURDIS_CATALOGUE.map((h) => h.prix)),
  max: Math.max(...HOURDIS_CATALOGUE.map((h) => h.prix)),
};
