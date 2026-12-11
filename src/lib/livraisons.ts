// src/lib/livraisons.ts — Les zones de livraison de 2CGC et le tarif du camion.
//
// La page devis les propose au choix, la FAQ les recite, les pages villes
// s'y rattachent : une seule liste, pour qu'un tarif change partout a la fois.
// Le camion-grue de 2CGC emporte 15 tonnes par rotation (confirme par le
// dirigeant le 11 dec 2026) ; le transport se
// compte par camion, pas au kilometre ni au cubage.

export interface Livraison {
  id: string;
  fr: string;
  en: string;
  detailFr: string;
  detailEn: string;
  tarifParCamion: number;
  retrait?: boolean;
}

export const LIVRAISONS: Livraison[] = [
  { id: "retrait_usine", fr: "Retrait à l’usine, Daloa", en: "Pickup at the plant, Daloa", detailFr: "Vous venez avec votre camion.", detailEn: "You come with your own truck.", tarifParCamion: 0, retrait: true },
  { id: "daloa_ville", fr: "Daloa et sa périphérie", en: "Daloa and its outskirts", detailFr: "Livraison offerte.", detailEn: "Free delivery.", tarifParCamion: 0 },
  { id: "zone_proche", fr: "Issia, Vavoua, Gonaté, Bonon, Bédiala", en: "Issia, Vavoua, Gonaté, Bonon, Bédiala", detailFr: "20 à 60 km", detailEn: "20 to 60 km", tarifParCamion: 65000 },
  { id: "zone_moyenne", fr: "Bouaflé, Duékoué, Guiglo, Zuénoula, Séguéla", en: "Bouaflé, Duékoué, Guiglo, Zuénoula, Séguéla", detailFr: "60 à 140 km", detailEn: "60 to 140 km", tarifParCamion: 120000 },
  { id: "zone_eloignee", fr: "Man, Danané, Kani, Bloléquin, Toulépleu, San Pedro", en: "Man, Danané, Kani, Bloléquin, Toulépleu, San Pedro", detailFr: "Grand Ouest et Bas-Sassandra", detailEn: "Far West and Bas-Sassandra", tarifParCamion: 220000 },
  { id: "abidjan", fr: "District d’Abidjan", en: "District of Abidjan", detailFr: "Cocody, Yopougon, Port…", detailEn: "Cocody, Yopougon, Port…", tarifParCamion: 380000 },
];

/** Les zones livrees a un tarif, hors retrait et hors livraison offerte. */
export const ZONES_TARIFEES = LIVRAISONS.filter((l) => !l.retrait && l.tarifParCamion > 0);
