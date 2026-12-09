// src/lib/catalogue-paves.ts — Les paves autobloquants du catalogue 2CGC.
//
// Source : public/catalogue-produits-2cgc.pdf, pages 5 a 9 (releve du
// 27/10/2026). Quatre formes, chacune en plusieurs coloris ; le PDF donne
// les cotes par forme et deux prix au m2 : colore et non colore. Chaque
// photo a ete rapprochee de sa ligne du PDF, page par page ; une variante
// que le PDF montre sans photo reste sans photo, on n'en emprunte pas une
// d'un autre coloris.
//
// Les cotes sont ecrites comme celles des agglos (« 240x240x60mm ») pour
// passer par les memes fonctions d'affichage.

export interface VariantePave {
  /** Identifiant stable, celui que la page devis utilise depuis toujours. */
  id: string;
  coloris: string;
  colorisEn: string;
  prix: number;
  /** Photo de ce coloris dans le PDF, ou null s'il n'y en a pas. */
  image: string | null;
}

export interface FormePave {
  id: "z7" | "z13" | "z14" | "z6s";
  nom: string;
  nomEn: string;
  /** La forme telle qu'on la voit sur les photos, et l'epaisseur du PDF. */
  description: string;
  descriptionEn: string;
  /** Longueur x largeur x epaisseur, en millimetres. */
  dimensions: string;
  /** La photo qui represente la forme sur le catalogue en ligne. */
  image: string;
  prixColore: number;
  prixNonColore: number;
  variantes: VariantePave[];
}

export const PAVES_CATALOGUE: FormePave[] = [
  {
    id: "z7",
    nom: "Pavé Z-7",
    nomEn: "Z-7 paver",
    description: "Pavé à trois branches, 6 cm d'épaisseur. Rouge, bleu, vert, jaune, mixte ou non coloré.",
    descriptionEn: "Three-lobed paver, 6 cm thick. Red, blue, green, yellow, mixed or uncoloured.",
    dimensions: "240x240x60mm",
    image: "/images/produits/page_3_img_5.jpeg",
    prixColore: 7500,
    prixNonColore: 6500,
    variantes: [
      { id: "12", coloris: "Rouge", colorisEn: "red", prix: 7500, image: "/images/produits/page_3_img_5.jpeg" },
      { id: "13", coloris: "Bleu", colorisEn: "blue", prix: 7500, image: "/images/produits/page_3_img_4.jpeg" },
      { id: "14", coloris: "Vert", colorisEn: "green", prix: 7500, image: "/images/produits/page_3_img_3.jpeg" },
      { id: "15", coloris: "Jaune", colorisEn: "yellow", prix: 7500, image: "/images/produits/page_4_img_4.jpeg" },
      { id: "24", coloris: "Mixte", colorisEn: "mixed", prix: 7500, image: "/images/produits/page_7_img_4.jpeg" },
      { id: "16", coloris: "Non coloré", colorisEn: "uncoloured", prix: 6500, image: null },
    ],
  },
  {
    id: "z13",
    nom: "Pavé Z-13",
    nomEn: "Z-13 paver",
    description: "Pavé en fleur à quatre lobes, 6 cm d'épaisseur. Bleu, mixte ou non coloré.",
    descriptionEn: "Four-lobed flower paver, 6 cm thick. Blue, mixed or uncoloured.",
    dimensions: "130x130x60mm",
    image: "/images/produits/page_4_img_3.jpeg",
    prixColore: 7500,
    prixNonColore: 6500,
    variantes: [
      { id: "17", coloris: "Bleu", colorisEn: "blue", prix: 7500, image: "/images/produits/page_4_img_3.jpeg" },
      { id: "21", coloris: "Mixte", colorisEn: "mixed", prix: 7500, image: "/images/produits/page_6_img_3.jpeg" },
      { id: "18", coloris: "Non coloré", colorisEn: "uncoloured", prix: 6500, image: "/images/produits/page_5_img_5.jpeg" },
    ],
  },
  {
    id: "z14",
    nom: "Pavé Z-14",
    nomEn: "Z-14 paver",
    description: "Pavé en os, 8 cm d'épaisseur. Jaune ou non coloré.",
    descriptionEn: "Bone-shaped paver, 8 cm thick. Yellow or uncoloured.",
    dimensions: "245x130x80mm",
    image: "/images/produits/page_5_img_3.jpeg",
    prixColore: 7500,
    prixNonColore: 6500,
    variantes: [
      { id: "20", coloris: "Jaune", colorisEn: "yellow", prix: 7500, image: "/images/produits/page_5_img_3.jpeg" },
      { id: "19", coloris: "Non coloré", colorisEn: "uncoloured", prix: 6500, image: "/images/produits/page_5_img_4.jpeg" },
    ],
  },
  {
    id: "z6s",
    nom: "Pavé Z-6-s",
    nomEn: "Z-6-s paver",
    description: "Pavé en zigzag, 8 cm d'épaisseur. Rouge ou non coloré.",
    descriptionEn: "Zigzag paver, 8 cm thick. Red or uncoloured.",
    dimensions: "245x130x80mm",
    image: "/images/produits/page_6_img_4.jpeg",
    prixColore: 7500,
    prixNonColore: 6500,
    variantes: [
      { id: "22", coloris: "Rouge", colorisEn: "red", prix: 7500, image: "/images/produits/page_6_img_4.jpeg" },
      { id: "23", coloris: "Non coloré", colorisEn: "uncoloured", prix: 6500, image: "/images/produits/page_7_img_3.jpeg" },
    ],
  },
];

/** Les deux prix au m2 que le PDF donne, quelle que soit la forme. */
export const PRIX_PAVES = {
  colore: Math.max(...PAVES_CATALOGUE.map((f) => f.prixColore)),
  nonColore: Math.min(...PAVES_CATALOGUE.map((f) => f.prixNonColore)),
};
