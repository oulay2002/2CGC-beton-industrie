// src/lib/zones-data.ts — Les villes livrees depuis l'usine de Daloa.
//
// Chaque ville se rattache a une zone de livraisons.ts : le tarif du camion
// vient de la, jamais d'ici, pour que la page ville et le devis disent la
// meme chose. Une ville sans zone (livraisonId null) est livree, mais son
// transport se chiffre sur devis.
//
// Les textes ne disent que le verifiable : la geographie, ce que l'usine
// fabrique, comment elle livre. Ni cadence de production, ni flotte, ni
// delai promis : l'usine confirme le delai dans sa reponse au devis.

import { LIVRAISONS } from "./livraisons.ts";

export interface ZoneData {
  slug: string;
  aliases?: string[];
  name: string;
  region: string;
  lat: number;
  lng: number;
  distanceFromDaloa: number; // km
  /** Zone de livraisons.ts ; null = transport chiffre sur devis. */
  livraisonId: string | null;
  description: { fr: string; en: string };
  metaTitle: { fr: string; en: string };
  metaDescription: { fr: string; en: string };
  heroTitle: { fr: string; en: string };
  localContent: { fr: string; en: string };
}

type ZoneBrute = Omit<ZoneData, "metaDescription">;

const fcfaFr = (n: number) => n.toLocaleString("fr-FR");
const fcfaEn = (n: number) => n.toLocaleString("en-US");

/** La zone de livraison d'une ville, ou null si le transport est sur devis. */
export const livraisonDeZone = (zone: Pick<ZoneData, "livraisonId">) =>
  LIVRAISONS.find((l) => l.id === zone.livraisonId) ?? null;

/** La phrase de transport, la meme au devis, en meta et sur la page. */
export function phraseTransport(zone: Pick<ZoneData, "livraisonId">): { fr: string; en: string } {
  const l = livraisonDeZone(zone);
  if (!l) {
    return { fr: "Transport chiffré sur devis", en: "Transport priced on quote" };
  }
  if (l.tarifParCamion === 0) {
    return { fr: "Livraison offerte en ville et sa périphérie", en: "Free delivery in town and its outskirts" };
  }
  return {
    fr: `Transport ${fcfaFr(l.tarifParCamion)} FCFA par camion de 15 t, déchargement compris`,
    en: `Transport ${fcfaEn(l.tarifParCamion)} FCFA per 15 t truck, unloading included`,
  };
}

function metaDescription(z: ZoneBrute): { fr: string; en: string } {
  const t = phraseTransport(z);
  const distanceFr = z.distanceFromDaloa === 0 ? "usine de Daloa" : `à ${z.distanceFromDaloa} km de l’usine de Daloa`;
  const distanceEn = z.distanceFromDaloa === 0 ? "the Daloa plant" : `${z.distanceFromDaloa} km from the Daloa plant`;
  return {
    fr: `Agglos, hourdis et pavés 2CGC livrés à ${z.name}, ${distanceFr}. ${t.fr}. Prix affichés, devis en ligne.`,
    en: `2CGC blocks, floor blocks and pavers delivered to ${z.name}, ${distanceEn}. ${t.en}. Prices shown, online quote.`,
  };
}

const BRUTES: ZoneBrute[] = [
  {
    slug: "daloa",
    name: "Daloa",
    region: "Haut-Sassandra",
    lat: 6.8774,
    lng: -6.4502,
    distanceFromDaloa: 0,
    livraisonId: "daloa_ville",
    description: {
      fr: "Siège et usine de 2CGC au Quartier Commerce de Daloa. Livraison offerte en ville et dans sa périphérie, retrait possible à l’usine.",
      en: "2CGC head office and plant in the Commerce district of Daloa. Free delivery in town and its outskirts, pickup at the plant possible.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Daloa | Agglos, hourdis, pavés — 2CGC",
      en: "Precast concrete in Daloa | Blocks, floor blocks, pavers — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés fabriqués à Daloa",
      en: "Blocks, floor blocks and pavers made in Daloa",
    },
    localContent: {
      fr: "L’usine 2CGC est installée au Quartier Commerce de Daloa depuis 2013. Elle presse les agglos pleins, creux et à double alvéoles, les hourdis français et américains et les pavés autobloquants dont les prix sont affichés au catalogue. À Daloa et dans sa périphérie, la livraison par camion-grue est offerte, déchargement sur chantier compris ; vous pouvez aussi venir retirer votre commande à l’usine avec votre propre camion.",
      en: "The 2CGC plant has operated in the Commerce district of Daloa since 2013. It presses solid, hollow and double-cavity blocks, French and American floor blocks and interlocking pavers, all priced in the catalogue. In Daloa and its outskirts, crane-truck delivery is free, unloading on site included; you can also collect your order at the plant with your own truck.",
    },
  },
  {
    slug: "yamoussoukro",
    name: "Yamoussoukro",
    region: "Bélier",
    lat: 6.8206,
    lng: -5.2764,
    distanceFromDaloa: 130,
    livraisonId: null,
    description: {
      fr: "Capitale politique de la Côte d’Ivoire, à 130 km à l’est de Daloa par Bouaflé. Transport chiffré sur devis.",
      en: "Political capital of Ivory Coast, 130 km east of Daloa via Bouaflé. Transport priced on quote.",
    },
    metaTitle: {
      fr: "Livraison agglos & béton à Yamoussoukro | 2CGC depuis Daloa",
      en: "Block & concrete delivery to Yamoussoukro | 2CGC from Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Yamoussoukro",
      en: "Blocks, floor blocks and pavers delivered to Yamoussoukro",
    },
    localContent: {
      fr: "Yamoussoukro, capitale politique du pays, est à 130 km de l’usine de Daloa par la route de Bouaflé. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. La ville n’est pas dans la grille de transport affichée : le tarif du camion est chiffré sur devis, appelez le 07 07 62 17 99 ou décrivez votre chantier dans le formulaire, et l’usine confirme le délai dans sa réponse.",
      en: "Yamoussoukro, the country’s political capital, is 130 km from the Daloa plant via the Bouaflé road. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. The city is outside the published transport grid: the truck price is quoted on request, call 07 07 62 17 99 or describe your site in the form, and the plant confirms the lead time in its reply.",
    },
  },
  {
    slug: "abidjan",
    name: "Abidjan",
    region: "District Autonome d’Abidjan",
    lat: 5.36,
    lng: -4.0083,
    distanceFromDaloa: 380,
    livraisonId: "abidjan",
    description: {
      fr: "Capitale économique, à 380 km de Daloa. Transport par camion de 15 t vers le District d’Abidjan au tarif affiché.",
      en: "Economic capital, 380 km from Daloa. 15 t truck transport to the District of Abidjan at the published rate.",
    },
    metaTitle: {
      fr: "Préfabriqués béton Abidjan | Livraison agglos & hourdis — 2CGC",
      en: "Precast concrete Abidjan | Block & floor block delivery — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Abidjan depuis Daloa",
      en: "Blocks, floor blocks and pavers delivered to Abidjan from Daloa",
    },
    localContent: {
      fr: "Abidjan est à 380 km de l’usine de Daloa par Yamoussoukro. 2CGC y achemine ses agglos, hourdis et pavés par camion de 15 t, vers Cocody, Yopougon, le Port ou toute autre commune du District, déchargement sur chantier compris. Sur cette distance, le transport pèse dans le prix : remplissez le camion, l’outil de devis compte les rotations et affiche le total, et l’usine confirme le délai dans sa réponse.",
      en: "Abidjan is 380 km from the Daloa plant via Yamoussoukro. 2CGC ships its blocks, floor blocks and pavers there by 15 t truck, to Cocody, Yopougon, the Port or any other commune of the District, unloading on site included. Over this distance transport weighs on the price: fill the truck, the quote tool counts the trips and shows the total, and the plant confirms the lead time in its reply.",
    },
  },
  {
    slug: "bouafle",
    name: "Bouaflé",
    region: "Marahoué",
    lat: 6.9904,
    lng: -5.7445,
    distanceFromDaloa: 85,
    livraisonId: "zone_moyenne",
    description: {
      fr: "Chef-lieu de la Marahoué, sur la route Daloa–Yamoussoukro à 85 km de l’usine.",
      en: "Capital of the Marahoué region, on the Daloa–Yamoussoukro road 85 km from the plant.",
    },
    metaTitle: {
      fr: "Agglos & matériaux béton à Bouaflé | 2CGC Daloa",
      en: "Blocks & concrete materials in Bouaflé | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Bouaflé",
      en: "Blocks, floor blocks and pavers delivered to Bouaflé",
    },
    localContent: {
      fr: "Bouaflé, chef-lieu de la région de la Marahoué, est à 85 km de Daloa sur la route de Yamoussoukro. Les chantiers de la ville reçoivent les agglos pleins et creux, les hourdis et les pavés de l’usine par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Bouaflé, capital of the Marahoué region, is 85 km from Daloa on the Yamoussoukro road. Sites in town receive the plant’s solid and hollow blocks, floor blocks and pavers by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "issia",
    name: "Issia",
    region: "Haut-Sassandra",
    lat: 6.4928,
    lng: -6.5877,
    distanceFromDaloa: 45,
    livraisonId: "zone_proche",
    description: {
      fr: "Ville du Haut-Sassandra à 45 km au sud de Daloa. Livraison par camion de 15 t au tarif de la zone proche.",
      en: "Haut-Sassandra town 45 km south of Daloa. 15 t truck delivery at the near-zone rate.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Issia | Livraison camion-grue — 2CGC",
      en: "Precast concrete in Issia | Crane-truck delivery — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Issia",
      en: "Blocks, floor blocks and pavers delivered to Issia",
    },
    localContent: {
      fr: "Issia est à 45 km au sud de Daloa, dans le même Haut-Sassandra que l’usine. Les agglos pleins et creux, les hourdis français et américains et les pavés autobloquants y sont livrés par camion de 15 t, déchargement sur chantier compris. C’est la zone de transport la moins chère après Daloa ; le tarif du camion est affiché sur cette page et l’usine confirme le délai dans sa réponse au devis.",
      en: "Issia is 45 km south of Daloa, in the same Haut-Sassandra region as the plant. Solid and hollow blocks, French and American floor blocks and interlocking pavers are delivered there by 15 t truck, unloading on site included. It is the cheapest transport zone after Daloa; the truck rate is shown on this page and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "vavoua",
    name: "Vavoua",
    region: "Haut-Sassandra",
    lat: 7.3779,
    lng: -6.4735,
    distanceFromDaloa: 60,
    livraisonId: "zone_proche",
    description: {
      fr: "Ville du Haut-Sassandra à 60 km au nord de Daloa, sur la route de Séguéla.",
      en: "Haut-Sassandra town 60 km north of Daloa, on the Séguéla road.",
    },
    metaTitle: {
      fr: "Matériaux béton à Vavoua | Livraison depuis Daloa — 2CGC",
      en: "Concrete materials in Vavoua | Delivery from Daloa — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Vavoua",
      en: "Blocks, floor blocks and pavers delivered to Vavoua",
    },
    localContent: {
      fr: "Vavoua est à 60 km au nord de Daloa, sur la route de Séguéla. 2CGC y livre les agglos, hourdis et pavés de son catalogue par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif de la zone proche, affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Vavoua is 60 km north of Daloa, on the Séguéla road. 2CGC delivers the blocks, floor blocks and pavers of its catalogue there by 15 t truck, unloading on site included. Transport is counted per truck at the near-zone rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "san-pedro",
    name: "San Pedro",
    region: "Bas-Sassandra",
    lat: 4.7485,
    lng: -6.6363,
    distanceFromDaloa: 280,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Port du Bas-Sassandra, à 280 km au sud de Daloa. Transport par camion de 15 t au tarif de la zone éloignée.",
      en: "Port of Bas-Sassandra, 280 km south of Daloa. 15 t truck transport at the far-zone rate.",
    },
    metaTitle: {
      fr: "Agglos & béton à San Pedro | Livraison 2CGC depuis Daloa",
      en: "Blocks & concrete in San Pedro | 2CGC delivery from Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à San Pedro",
      en: "Blocks, floor blocks and pavers delivered to San Pedro",
    },
    localContent: {
      fr: "San Pedro, port du sud-ouest ivoirien, est à 280 km de l’usine de Daloa par Issia et Soubré. 2CGC y achemine ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif affiché sur cette page ; sur cette distance, un camion complet revient moins cher à l’agglo, et l’outil de devis compte les rotations pour vous.",
      en: "San Pedro, the port of south-western Ivory Coast, is 280 km from the Daloa plant via Issia and Soubré. 2CGC ships its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page; over this distance a full truck costs less per block, and the quote tool counts the trips for you.",
    },
  },
  {
    slug: "bouake",
    name: "Bouaké",
    region: "Gbêkê",
    lat: 7.6939,
    lng: -5.0308,
    distanceFromDaloa: 200,
    livraisonId: null,
    description: {
      fr: "Deuxième ville du pays, dans le Gbêkê, à 200 km de Daloa. Transport chiffré sur devis.",
      en: "Second city of the country, in Gbêkê, 200 km from Daloa. Transport priced on quote.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Bouaké | Livraison 2CGC depuis Daloa",
      en: "Precast concrete in Bouaké | 2CGC delivery from Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Bouaké",
      en: "Blocks, floor blocks and pavers delivered to Bouaké",
    },
    localContent: {
      fr: "Bouaké, deuxième ville de Côte d’Ivoire, est à 200 km de l’usine de Daloa. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. La ville n’est pas dans la grille de transport affichée : le tarif du camion est chiffré sur devis, appelez le 07 07 62 17 99 ou décrivez votre chantier dans le formulaire, et l’usine confirme le délai dans sa réponse.",
      en: "Bouaké, Ivory Coast’s second city, is 200 km from the Daloa plant. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. The city is outside the published transport grid: the truck price is quoted on request, call 07 07 62 17 99 or describe your site in the form, and the plant confirms the lead time in its reply.",
    },
  },
  {
    slug: "guiglo",
    aliases: ["gioglo"],
    name: "Guiglo",
    region: "Cavally",
    lat: 6.5439,
    lng: -7.4939,
    distanceFromDaloa: 135,
    livraisonId: "zone_moyenne",
    description: {
      fr: "Chef-lieu du Cavally, à 135 km à l’ouest de Daloa par Duékoué.",
      en: "Capital of the Cavally region, 135 km west of Daloa via Duékoué.",
    },
    metaTitle: {
      fr: "Agglos & préfabriqués béton à Guiglo | 2CGC Daloa",
      en: "Concrete blocks & precast in Guiglo | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Guiglo",
      en: "Blocks, floor blocks and pavers delivered to Guiglo",
    },
    localContent: {
      fr: "Guiglo, chef-lieu de la région du Cavally, est à 135 km de Daloa par la route de Duékoué. Les chantiers de la ville reçoivent les agglos, hourdis et pavés de l’usine par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Guiglo, capital of the Cavally region, is 135 km from Daloa via the Duékoué road. Sites in town receive the plant’s blocks, floor blocks and pavers by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "duekoue",
    name: "Duékoué",
    region: "Guémon",
    lat: 6.7417,
    lng: -7.3497,
    distanceFromDaloa: 100,
    livraisonId: "zone_moyenne",
    description: {
      fr: "Chef-lieu du Guémon, à 100 km à l’ouest de Daloa sur la route de Man.",
      en: "Capital of the Guémon region, 100 km west of Daloa on the Man road.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Duékoué | Livraison depuis Daloa — 2CGC",
      en: "Precast concrete in Duékoué | Delivery from Daloa — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Duékoué",
      en: "Blocks, floor blocks and pavers delivered to Duékoué",
    },
    localContent: {
      fr: "Duékoué, chef-lieu de la région du Guémon, est à 100 km à l’ouest de Daloa sur la route de Man. 2CGC y livre les agglos pleins et creux, les hourdis et les pavés de son catalogue par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif affiché sur cette page ; l’usine confirme le délai dans sa réponse au devis.",
      en: "Duékoué, capital of the Guémon region, is 100 km west of Daloa on the Man road. 2CGC delivers the solid and hollow blocks, floor blocks and pavers of its catalogue there by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page; the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "danane",
    name: "Danané",
    region: "Tonkpi",
    lat: 7.2596,
    lng: -8.155,
    distanceFromDaloa: 270,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Ville frontalière du Tonkpi, à 270 km de Daloa par Man, aux portes du Libéria et de la Guinée.",
      en: "Border town of Tonkpi, 270 km from Daloa via Man, near Liberia and Guinea.",
    },
    metaTitle: {
      fr: "Agglos & matériaux béton à Danané | 2CGC Daloa",
      en: "Concrete blocks & materials in Danané | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Danané",
      en: "Blocks, floor blocks and pavers delivered to Danané",
    },
    localContent: {
      fr: "Danané, dans le Tonkpi, est à 270 km de l’usine de Daloa par Duékoué et Man, près des frontières du Libéria et de la Guinée. 2CGC y achemine ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif de la zone éloignée, affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Danané, in Tonkpi, is 270 km from the Daloa plant via Duékoué and Man, near the Liberian and Guinean borders. 2CGC ships its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the far-zone rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "man",
    name: "Man",
    region: "Tonkpi",
    lat: 7.4125,
    lng: -7.5538,
    distanceFromDaloa: 190,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Chef-lieu du Tonkpi et du district des Montagnes, à 190 km à l’ouest de Daloa.",
      en: "Capital of Tonkpi and of the Montagnes district, 190 km west of Daloa.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Man | Agglos & hourdis — 2CGC",
      en: "Precast concrete in Man | Blocks & floor blocks — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Man",
      en: "Blocks, floor blocks and pavers delivered to Man",
    },
    localContent: {
      fr: "Man, chef-lieu du Tonkpi, est à 190 km à l’ouest de Daloa par Duékoué. Les chantiers de la ville reçoivent les agglos pleins et creux, les hourdis français et américains et les pavés autobloquants de l’usine par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Man, capital of Tonkpi, is 190 km west of Daloa via Duékoué. Sites in town receive the plant’s solid and hollow blocks, French and American floor blocks and interlocking pavers by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "blolequin",
    name: "Bloléquin",
    region: "Cavally",
    lat: 6.5714,
    lng: -8.0033,
    distanceFromDaloa: 195,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Ville du Cavally à l’ouest de Guiglo, à 195 km de Daloa.",
      en: "Cavally town west of Guiglo, 195 km from Daloa.",
    },
    metaTitle: {
      fr: "Matériaux béton à Bloléquin | 2CGC depuis Daloa",
      en: "Concrete materials in Bloléquin | 2CGC from Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Bloléquin",
      en: "Blocks, floor blocks and pavers delivered to Bloléquin",
    },
    localContent: {
      fr: "Bloléquin, dans le Cavally, est à 195 km de l’usine de Daloa par Duékoué et Guiglo. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif de la zone éloignée, affiché sur cette page ; l’usine confirme le délai dans sa réponse au devis.",
      en: "Bloléquin, in Cavally, is 195 km from the Daloa plant via Duékoué and Guiglo. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the far-zone rate shown on this page; the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "zouan-hounien",
    aliases: ["zouan-hein"],
    name: "Zouan-Hounien",
    region: "Tonkpi",
    lat: 6.9192,
    lng: -8.2131,
    distanceFromDaloa: 300,
    livraisonId: null,
    description: {
      fr: "Ville du Tonkpi au sud de Danané, à 300 km de Daloa. Transport chiffré sur devis.",
      en: "Tonkpi town south of Danané, 300 km from Daloa. Transport priced on quote.",
    },
    metaTitle: {
      fr: "Béton préfabriqué à Zouan-Hounien | 2CGC Daloa",
      en: "Precast concrete in Zouan-Hounien | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Zouan-Hounien",
      en: "Blocks, floor blocks and pavers delivered to Zouan-Hounien",
    },
    localContent: {
      fr: "Zouan-Hounien, dans le Tonkpi, est à 300 km de l’usine de Daloa, au sud de Danané. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. La ville n’est pas dans la grille de transport affichée : le tarif du camion est chiffré sur devis, appelez le 07 07 62 17 99 ou décrivez votre chantier dans le formulaire, et l’usine confirme le délai dans sa réponse.",
      en: "Zouan-Hounien, in Tonkpi, is 300 km from the Daloa plant, south of Danané. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. The town is outside the published transport grid: the truck price is quoted on request, call 07 07 62 17 99 or describe your site in the form, and the plant confirms the lead time in its reply.",
    },
  },
  {
    slug: "toulepleu",
    name: "Toulépleu",
    region: "Cavally",
    lat: 6.5794,
    lng: -8.4314,
    distanceFromDaloa: 245,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Ville frontalière du Cavally, à 245 km à l’ouest de Daloa.",
      en: "Border town of Cavally, 245 km west of Daloa.",
    },
    metaTitle: {
      fr: "Livraison agglos & béton à Toulépleu | 2CGC Daloa",
      en: "Concrete & block delivery to Toulépleu | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Toulépleu",
      en: "Blocks, floor blocks and pavers delivered to Toulépleu",
    },
    localContent: {
      fr: "Toulépleu, dans le Cavally près de la frontière du Libéria, est à 245 km de l’usine de Daloa par Guiglo. 2CGC y achemine ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Toulépleu, in Cavally near the Liberian border, is 245 km from the Daloa plant via Guiglo. 2CGC ships its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "seguela",
    name: "Séguéla",
    region: "Worodougou",
    lat: 7.9611,
    lng: -6.6731,
    distanceFromDaloa: 140,
    livraisonId: "zone_moyenne",
    description: {
      fr: "Chef-lieu du Worodougou, à 140 km au nord de Daloa par Vavoua.",
      en: "Capital of the Worodougou region, 140 km north of Daloa via Vavoua.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Séguéla | 2CGC depuis Daloa",
      en: "Precast concrete in Séguéla | 2CGC from Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Séguéla",
      en: "Blocks, floor blocks and pavers delivered to Séguéla",
    },
    localContent: {
      fr: "Séguéla, chef-lieu de la région du Worodougou, est à 140 km au nord de Daloa par Vavoua. Les chantiers de la ville reçoivent les agglos, hourdis et pavés de l’usine par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif affiché sur cette page ; l’usine confirme le délai dans sa réponse au devis.",
      en: "Séguéla, capital of the Worodougou region, is 140 km north of Daloa via Vavoua. Sites in town receive the plant’s blocks, floor blocks and pavers by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page; the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "gonate",
    aliases: ["konate"],
    name: "Gonaté",
    region: "Haut-Sassandra",
    lat: 6.9833,
    lng: -6.2833,
    distanceFromDaloa: 22,
    livraisonId: "zone_proche",
    description: {
      fr: "Sous-préfecture du Haut-Sassandra à 22 km de Daloa sur la route de Bouaflé.",
      en: "Haut-Sassandra sub-prefecture 22 km from Daloa on the Bouaflé road.",
    },
    metaTitle: {
      fr: "Agglos & béton à Gonaté | À 22 km de l’usine — 2CGC",
      en: "Blocks & concrete in Gonaté | 22 km from the plant — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Gonaté",
      en: "Blocks, floor blocks and pavers delivered to Gonaté",
    },
    localContent: {
      fr: "Gonaté est à 22 km de l’usine de Daloa, sur la route de Bouaflé. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif de la zone proche, affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Gonaté is 22 km from the Daloa plant, on the Bouaflé road. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the near-zone rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "bonon",
    name: "Bonon",
    region: "Marahoué",
    lat: 6.9272,
    lng: -6.0467,
    distanceFromDaloa: 55,
    livraisonId: "zone_proche",
    description: {
      fr: "Ville de la Marahoué entre Daloa et Bouaflé, à 55 km de l’usine.",
      en: "Marahoué town between Daloa and Bouaflé, 55 km from the plant.",
    },
    metaTitle: {
      fr: "Agglos & matériaux béton à Bonon | 2CGC Daloa",
      en: "Concrete blocks & materials in Bonon | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Bonon",
      en: "Blocks, floor blocks and pavers delivered to Bonon",
    },
    localContent: {
      fr: "Bonon, dans la Marahoué, est à 55 km de Daloa sur la route de Bouaflé. Les chantiers de la ville reçoivent les agglos pleins et creux, les hourdis et les pavés de l’usine par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif de la zone proche, affiché sur cette page ; l’usine confirme le délai dans sa réponse au devis.",
      en: "Bonon, in Marahoué, is 55 km from Daloa on the Bouaflé road. Sites in town receive the plant’s solid and hollow blocks, floor blocks and pavers by 15 t truck, unloading on site included. Transport is counted per truck at the near-zone rate shown on this page; the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "bediala",
    name: "Bédiala",
    region: "Haut-Sassandra",
    lat: 7.1511,
    lng: -6.2978,
    distanceFromDaloa: 40,
    livraisonId: "zone_proche",
    description: {
      fr: "Sous-préfecture du Haut-Sassandra à 40 km au nord-est de Daloa.",
      en: "Haut-Sassandra sub-prefecture 40 km north-east of Daloa.",
    },
    metaTitle: {
      fr: "Préfabriqués béton à Bédiala | Livraison depuis Daloa — 2CGC",
      en: "Precast concrete in Bédiala | Delivery from Daloa — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Bédiala",
      en: "Blocks, floor blocks and pavers delivered to Bédiala",
    },
    localContent: {
      fr: "Bédiala est à 40 km au nord-est de Daloa, dans le Haut-Sassandra. 2CGC y livre ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif de la zone proche, affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Bédiala is 40 km north-east of Daloa, in Haut-Sassandra. 2CGC delivers its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the near-zone rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "zuenoula",
    aliases: ["zenoula"],
    name: "Zuénoula",
    region: "Marahoué",
    lat: 7.4267,
    lng: -6.0494,
    distanceFromDaloa: 100,
    livraisonId: "zone_moyenne",
    description: {
      fr: "Ville de la Marahoué au nord de Bouaflé, à 100 km de Daloa.",
      en: "Marahoué town north of Bouaflé, 100 km from Daloa.",
    },
    metaTitle: {
      fr: "Agglos & béton à Zuénoula | 2CGC Daloa",
      en: "Concrete & blocks in Zuénoula | 2CGC Daloa",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Zuénoula",
      en: "Blocks, floor blocks and pavers delivered to Zuénoula",
    },
    localContent: {
      fr: "Zuénoula, dans la Marahoué, est à 100 km de l’usine de Daloa. 2CGC y livre les agglos, hourdis et pavés de son catalogue par camion de 15 t, déchargement sur chantier compris. Le transport est compté par camion au tarif affiché sur cette page ; l’usine confirme le délai dans sa réponse au devis.",
      en: "Zuénoula, in Marahoué, is 100 km from the Daloa plant. 2CGC delivers the blocks, floor blocks and pavers of its catalogue there by 15 t truck, unloading on site included. Transport is counted per truck at the rate shown on this page; the plant confirms the lead time in its reply to your quote.",
    },
  },
  {
    slug: "kani",
    name: "Kani",
    region: "Worodougou",
    lat: 8.4828,
    lng: -6.6025,
    distanceFromDaloa: 200,
    livraisonId: "zone_eloignee",
    description: {
      fr: "Ville du Worodougou au nord de Séguéla, à 200 km de Daloa.",
      en: "Worodougou town north of Séguéla, 200 km from Daloa.",
    },
    metaTitle: {
      fr: "Matériaux béton à Kani | Livraison depuis Daloa — 2CGC",
      en: "Concrete materials in Kani | Delivery from Daloa — 2CGC",
    },
    heroTitle: {
      fr: "Agglos, hourdis et pavés livrés à Kani",
      en: "Blocks, floor blocks and pavers delivered to Kani",
    },
    localContent: {
      fr: "Kani, dans le Worodougou au nord de Séguéla, est à 200 km de l’usine de Daloa par Vavoua. 2CGC y achemine ses agglos, hourdis et pavés par camion de 15 t, déchargement sur chantier compris. Le transport se compte par camion au tarif de la zone éloignée, affiché sur cette page, et l’usine confirme le délai dans sa réponse au devis.",
      en: "Kani, in Worodougou north of Séguéla, is 200 km from the Daloa plant via Vavoua. 2CGC ships its blocks, floor blocks and pavers there by 15 t truck, unloading on site included. Transport is counted per truck at the far-zone rate shown on this page, and the plant confirms the lead time in its reply to your quote.",
    },
  },
];

export const ZONES: ZoneData[] = BRUTES.map((z) => ({ ...z, metaDescription: metaDescription(z) }));

export const getZoneBySlug = (slug: string): ZoneData | undefined => {
  const normalized = slug.toLowerCase().trim();
  return ZONES.find(
    (z) => z.slug === normalized || z.aliases?.some((a) => a.toLowerCase() === normalized)
  );
};

export const getZoneSlugs = (): string[] => {
  const slugs: string[] = [];
  for (const z of ZONES) {
    slugs.push(z.slug);
    if (z.aliases) {
      slugs.push(...z.aliases);
    }
  }
  return slugs;
};
