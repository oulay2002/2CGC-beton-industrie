"use client";

// Demande de devis : le visiteur choisit ses produits et ses quantites, dit
// ou livrer, laisse son numero, et 2CGC repond. Rien n'est commande ici, et
// aucun document « officiel » n'est produit : les montants sont des prix
// catalogue HT, le devis definitif vient de l'usine.

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Download, Loader2, Lock, MessageCircle, Plus, X } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { AGGLOS_3D, AGGLOS_CATALOGUE, agglosParM2, analyserCotes } from "@/lib/catalogue-agglos";
import { HOURDIS_CATALOGUE, POIDS_HOURDIS_ESTIME_KG } from "@/lib/catalogue-hourdis";
import { genererPDF, type DevisData } from "@/lib/generer-pdf";
import { TVA_RATE } from "@/lib/utils";
import { ENTREPRISE_INFO } from "@/lib/entreprise-info";
import { dateCourante, maintenant } from "@/lib/horodatage";

interface DevisClientProps {
  lang: Locale;
}

const captureAnalytics = (event: string, properties: Record<string, unknown>) => {
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
    import("posthog-js")
      .then(({ default: ph }) => {
        ph.capture(event, properties);
      })
      .catch(() => {});
  }
};

type Categorie = "agglos" | "hourdis" | "paves";

/** Un produit proposable au devis. */
interface Produit {
  id: string;
  categorie: Categorie;
  nom: string;
  nomEn: string;
  /** Nom tel qu'ecrit au catalogue, pour retrouver un produit passe en URL. */
  nomCatalogue: string;
  usage: string;
  usageEn: string;
  cotes?: string;
  prix: number;
  unite: string;
  uniteEn: string;
  /** Poids unitaire (au m2 pour les paves), pour estimer les camions. */
  poidsKg: number;
  /** Vrai quand le poids vient du catalogue ; sinon il sert au tonnage sans s'afficher. */
  poidsVerifie: boolean;
  image: string;
}

/** Une ligne de la demande : la quantite reste vide tant qu'elle n'est pas saisie. */
interface Ligne {
  id: string;
  quantite: number | null;
}

// Les agglos viennent du catalogue : noms, cotes, poids et prix sont ceux
// que montrent la page catalogue et le hero, et ne peuvent plus diverger.
const CATALOGUE_PAR_ID = new Map(AGGLOS_CATALOGUE.map((p) => [p.id, p]));
const AGGLOS: Produit[] = AGGLOS_3D.flatMap((a) => {
  const source = CATALOGUE_PAR_ID.get(a.id);
  if (!source) return [];
  return [
    {
      id: a.id,
      categorie: "agglos" as const,
      nom: a.nom.charAt(0).toUpperCase() + a.nom.slice(1),
      nomEn: a.nomEn,
      nomCatalogue: source.nom,
      usage: a.usage,
      usageEn: a.usageEn,
      cotes: `${a.longueurMm / 10} × ${a.epaisseurMm / 10} × ${a.hauteurMm / 10} cm`,
      prix: a.prixFcfa,
      unite: "unité",
      uniteEn: "unit",
      poidsKg: a.poidsKg,
      poidsVerifie: true,
      image: source.image,
    },
  ];
});
const AGGLOS_PAR_M2 = AGGLOS_3D.length > 0 ? Math.round(agglosParM2(AGGLOS_3D[0])) : 10;

// Les hourdis viennent du catalogue PDF : cotes, poids et prix y sont lus.
// Le PDF ne donne pas le poids du hourdis 20 : il n'est pas affiche, et le
// tonnage le compte au poids du plus lourd des hourdis releves.
const cotesEnCm = (dimensions: string) => {
  const c = analyserCotes(dimensions);
  return c ? `${c.longueurMm / 10} × ${c.epaisseurMm / 10} × ${c.hauteurMm / 10} cm` : undefined;
};
const HOURDIS: Produit[] = HOURDIS_CATALOGUE.map((h) => ({
  id: h.id,
  categorie: "hourdis" as const,
  nom: h.nom,
  nomEn: h.nomEn,
  nomCatalogue: h.nom,
  usage: "Entrevous de plancher",
  usageEn: "Floor infill between joists",
  cotes: cotesEnCm(h.dimensions),
  prix: h.prix,
  unite: "unité",
  uniteEn: "unit",
  poidsKg: h.poidsKg ?? POIDS_HOURDIS_ESTIME_KG,
  poidsVerifie: h.poidsKg !== null,
  image: h.image,
}));

// Les paves gardent les prix du PDF (7 500 colores, 6 500 non colores).
// Leur poids au m2 n'y figure pas : 140 kg est une estimation pour le
// tonnage (60 mm de beton), jamais affichee.
const PAVES: Produit[] = [
  { id: "12", nom: "Pavé Z-7 Rouge", nomEn: "Z-7 paver, red", prix: 7500, image: "/images/produits/page_3_img_3.jpeg" },
  { id: "13", nom: "Pavé Z-7 Bleu", nomEn: "Z-7 paver, blue", prix: 7500, image: "/images/produits/page_3_img_4.jpeg" },
  { id: "14", nom: "Pavé Z-7 Vert", nomEn: "Z-7 paver, green", prix: 7500, image: "/images/produits/page_3_img_5.jpeg" },
  { id: "15", nom: "Pavé Z-7 Jaune", nomEn: "Z-7 paver, yellow", prix: 7500, image: "/images/produits/page_4_img_3.jpeg" },
  { id: "16", nom: "Pavé Z-7 Gris", nomEn: "Z-7 paver, grey", prix: 6500, image: "/images/produits/page_4_img_4.jpeg" },
  { id: "24", nom: "Pavé Z-7 Mixte", nomEn: "Z-7 paver, mixed", prix: 7500, image: "/images/produits/page_7_img_4.jpeg" },
  { id: "17", nom: "Pavé Z-13 Bleu", nomEn: "Z-13 paver, blue", prix: 7500, image: "/images/produits/page_5_img_3.jpeg" },
  { id: "18", nom: "Pavé Z-13 Gris", nomEn: "Z-13 paver, grey", prix: 6500, image: "/images/produits/page_5_img_3.jpeg" },
  { id: "21", nom: "Pavé Z-13 Mixte", nomEn: "Z-13 paver, mixed", prix: 7500, image: "/images/produits/page_6_img_3.jpeg" },
  { id: "19", nom: "Pavé Z-14 Gris", nomEn: "Z-14 paver, grey", prix: 6500, image: "/images/produits/page_5_img_4.jpeg" },
  { id: "20", nom: "Pavé Z-14 Jaune", nomEn: "Z-14 paver, yellow", prix: 7500, image: "/images/produits/page_5_img_5.jpeg" },
  { id: "22", nom: "Pavé Z-6-s Rouge", nomEn: "Z-6-s paver, red", prix: 7500, image: "/images/produits/page_6_img_4.jpeg" },
  { id: "23", nom: "Pavé Z-6-s Gris", nomEn: "Z-6-s paver, grey", prix: 6500, image: "/images/produits/page_7_img_3.jpeg" },
].map((p) => ({
  ...p,
  categorie: "paves" as const,
  nomCatalogue: p.nom,
  usage: "Allées, cours et parkings",
  usageEn: "Paths, yards and parking areas",
  unite: "m²",
  uniteEn: "sqm",
  poidsKg: 140,
  poidsVerifie: false,
}));

const PRODUITS: Produit[] = [...AGGLOS, ...HOURDIS, ...PAVES];
const PRODUIT_PAR_ID = new Map(PRODUITS.map((p) => [p.id, p]));

const CATEGORIES: { id: Categorie; fr: string; en: string }[] = [
  { id: "agglos", fr: "Agglos", en: "Blocks" },
  { id: "hourdis", fr: "Hourdis", en: "Floor blocks" },
  { id: "paves", fr: "Pavés", en: "Pavers" },
];

/** Camion plateau de 2CGC : 15 tonnes par rotation. */
const CAPACITE_CAMION_KG = 15000;

interface Livraison {
  id: string;
  fr: string;
  en: string;
  detailFr: string;
  detailEn: string;
  tarifParCamion: number;
  retrait?: boolean;
}

const LIVRAISONS: Livraison[] = [
  { id: "retrait_usine", fr: "Retrait à l’usine, Daloa", en: "Pickup at the plant, Daloa", detailFr: "Vous venez avec votre camion.", detailEn: "You come with your own truck.", tarifParCamion: 0, retrait: true },
  { id: "daloa_ville", fr: "Daloa et sa périphérie", en: "Daloa and its outskirts", detailFr: "Livraison offerte.", detailEn: "Free delivery.", tarifParCamion: 0 },
  { id: "zone_proche", fr: "Issia, Vavoua, Gonaté, Bonon, Bédiala", en: "Issia, Vavoua, Gonaté, Bonon, Bédiala", detailFr: "20 à 60 km", detailEn: "20 to 60 km", tarifParCamion: 65000 },
  { id: "zone_moyenne", fr: "Bouaflé, Duékoué, Guiglo, Zuénoula, Séguéla", en: "Bouaflé, Duékoué, Guiglo, Zuénoula, Séguéla", detailFr: "60 à 140 km", detailEn: "60 to 140 km", tarifParCamion: 120000 },
  { id: "zone_eloignee", fr: "Man, Danané, Kani, Bloléquin, Toulépleu, San Pedro", en: "Man, Danané, Kani, Bloléquin, Toulépleu, San Pedro", detailFr: "Grand Ouest et Bas-Sassandra", detailEn: "Far West and Bas-Sassandra", tarifParCamion: 220000 },
  { id: "abidjan", fr: "District d’Abidjan", en: "District of Abidjan", detailFr: "Cocody, Yopougon, Port…", detailEn: "Cocody, Yopougon, Port…", tarifParCamion: 380000 },
];

const CLE_BROUILLON = "devis-brouillon";
const QUANTITE_MAX = 100000;
const WHATSAPP_2CGC = ENTREPRISE_INFO.telephone1.replace(/\D/g, "");

/** La meme table d'erreurs, sans les cles indiquees. */
const sans = (e: Record<string, string>, ...cles: string[]) => {
  const copie = { ...e };
  for (const c of cles) delete copie[c];
  return copie;
};

const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

/** Minuscules sans accents ni ponctuation, pour comparer un nom passe en URL. */
const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function trouverProduit(param: string): Produit | undefined {
  const cle = normaliser(param);
  if (!cle) return undefined;
  return (
    PRODUIT_PAR_ID.get(param.trim()) ??
    PRODUITS.find(
      (p) =>
        normaliser(p.nomCatalogue) === cle ||
        normaliser(p.nom) === cle ||
        normaliser(p.nomEn) === cle,
    ) ??
    PRODUITS.find(
      (p) =>
        normaliser(p.nomCatalogue).includes(cle) ||
        normaliser(p.nom).includes(cle) ||
        normaliser(p.nomEn).includes(cle),
    )
  );
}

interface Brouillon {
  lignes: Ligne[];
  livraisonId: string | null;
  client: ClientInfo;
  categorie: Categorie;
}

interface ClientInfo {
  nom: string;
  telephone: string;
  email: string;
  ville: string;
}

const CLIENT_VIDE: ClientInfo = { nom: "", telephone: "", email: "", ville: "" };

interface Resultat {
  reference: string;
  emailClientEnvoye: boolean;
  email: string;
  telephone: string;
  donneesPdf: DevisData;
}

/**
 * Lit `?produit=` et `?quantite=` une fois monte. Isole dans son propre
 * Suspense pour que le reste de la page se rende cote serveur.
 */
function LecteurParametres({
  onProduit,
  onCategorie,
}: {
  onProduit: (produit: Produit, quantite: number | null) => void;
  onCategorie: (categorie: Categorie) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    // Depuis une carte de famille du catalogue (hourdis, paves) : on ouvre
    // l'onglet, le visiteur choisit la reference et la quantite.
    const cat = searchParams.get("categorie");
    if (cat && CATEGORIES.some((c) => c.id === cat)) onCategorie(cat as Categorie);
    const param = searchParams.get("produit");
    if (!param) return;
    const produit = trouverProduit(param);
    if (!produit) return;
    const quantite = parseInt(searchParams.get("quantite") || "", 10);
    onProduit(produit, Number.isFinite(quantite) && quantite > 0 ? Math.min(quantite, QUANTITE_MAX) : null);
  }, [searchParams, onProduit, onCategorie]);
  return null;
}

export default function DevisClient({ lang }: DevisClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);

  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [livraisonId, setLivraisonId] = useState<string | null>(null);
  const [client, setClient] = useState<ClientInfo>(CLIENT_VIDE);
  const [categorie, setCategorie] = useState<Categorie>("agglos");
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [echec, setEchec] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [annonce, setAnnonce] = useState("");
  const [brouillonLu, setBrouillonLu] = useState(false);

  // Le brouillon survit a un rechargement ou a un aller-retour vers le
  // catalogue : la saisie d'un chantier ne se perd pas sur une fausse manip.
  useEffect(() => {
    try {
      const brut = sessionStorage.getItem(CLE_BROUILLON);
      if (brut) {
        const b = JSON.parse(brut) as Partial<Brouillon>;
        // Restauration unique au montage : l'etat initial ne peut pas lire sessionStorage cote serveur.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLignes((b.lignes ?? []).filter((l) => PRODUIT_PAR_ID.has(l.id)));
        setLivraisonId(b.livraisonId && LIVRAISONS.some((z) => z.id === b.livraisonId) ? b.livraisonId : null);
        setClient({ ...CLIENT_VIDE, ...(b.client ?? {}) });
        if (b.categorie && CATEGORIES.some((c) => c.id === b.categorie)) setCategorie(b.categorie);
      }
    } catch {
      // Un brouillon illisible ne vaut pas une page cassee.
    }
    setBrouillonLu(true);
  }, []);

  useEffect(() => {
    if (!brouillonLu || resultat) return;
    try {
      const b: Brouillon = { lignes, livraisonId, client, categorie };
      sessionStorage.setItem(CLE_BROUILLON, JSON.stringify(b));
    } catch {
      // Stockage plein ou interdit : la page fonctionne sans brouillon.
    }
  }, [lignes, livraisonId, client, categorie, brouillonLu, resultat]);

  const choisirCategorieDepuisUrl = useCallback(
    (c: Categorie) => {
      setCategorie(c);
      setAnnonce(
        isEn
          ? "Category opened from the catalogue. Choose your references and quantities."
          : "Catégorie ouverte depuis le catalogue. Choisissez vos références et vos quantités.",
      );
    },
    [isEn],
  );

  const ajouterDepuisUrl = useCallback(
    (produit: Produit, quantite: number | null) => {
      setCategorie(produit.categorie);
      setLignes((actuelles) =>
        actuelles.some((l) => l.id === produit.id)
          ? actuelles.map((l) => (l.id === produit.id && quantite ? { ...l, quantite } : l))
          : [...actuelles, { id: produit.id, quantite }],
      );
      setAnnonce(
        isEn
          ? `${produit.nomEn} added from the catalogue. Enter the quantity.`
          : `${produit.nom} ajouté depuis le catalogue. Indiquez la quantité.`,
      );
    },
    [isEn],
  );

  const ajouter = (produit: Produit) => {
    if (lignes.some((l) => l.id === produit.id)) return;
    setLignes([...lignes, { id: produit.id, quantite: null }]);
    setErreurs((e) => sans(e, "produits"));
    // La quantite est ce qu'on attend ensuite : on y place le curseur.
    requestAnimationFrame(() => document.getElementById(`qte-${produit.id}`)?.focus());
  };

  const retirer = (id: string) => {
    setLignes(lignes.filter((l) => l.id !== id));
    setErreurs((e) => sans(e, `qte-${id}`));
  };

  const changerQuantite = (id: string, brut: string) => {
    const chiffres = brut.replace(/\D/g, "");
    const valeur = chiffres === "" ? null : Math.min(parseInt(chiffres, 10), QUANTITE_MAX);
    setLignes(lignes.map((l) => (l.id === id ? { ...l, quantite: valeur } : l)));
    if (valeur) setErreurs((e) => sans(e, `qte-${id}`));
  };

  const changerClient = (champ: keyof ClientInfo, valeur: string) => {
    setClient({ ...client, [champ]: valeur });
    setErreurs((e) => sans(e, champ));
  };

  const lignesDetaillees = lignes.flatMap((l) => {
    const p = PRODUIT_PAR_ID.get(l.id);
    return p ? [{ ...l, produit: p, quantite: l.quantite ?? 0 }] : [];
  });
  const sousTotalHT = lignesDetaillees.reduce((s, l) => s + l.quantite * l.produit.prix, 0);
  const poidsKg = lignesDetaillees.reduce((s, l) => s + l.quantite * l.produit.poidsKg, 0);
  const poidsTonnes = Math.round(poidsKg / 100) / 10;
  const camions = poidsKg > 0 ? Math.ceil(poidsKg / CAPACITE_CAMION_KG) : 0;
  const livraison = LIVRAISONS.find((z) => z.id === livraisonId) ?? null;
  const fraisTransport = livraison && !livraison.retrait ? livraison.tarifParCamion * camions : 0;
  const totalHT = sousTotalHT + fraisTransport;
  const tva = totalHT * TVA_RATE;
  const totalTTC = totalHT + tva;

  const nomProduit = (p: Produit) => (isEn ? p.nomEn : p.nom);
  const uniteProduit = (p: Produit) => (isEn ? p.uniteEn : p.unite);
  const nomLivraison = (z: Livraison) => (isEn ? z.en : z.fr);

  const valider = (coordonnees: boolean) => {
    const e: Record<string, string> = {};
    if (lignes.length === 0) e.produits = t("Ajoutez au moins un produit.", "Add at least one product.");
    for (const l of lignesDetaillees) {
      if (!l.quantite || l.quantite < 1) {
        e[`qte-${l.id}`] = t(`Indiquez la quantité pour ${l.produit.nom}.`, `Enter the quantity for ${l.produit.nomEn}.`);
      }
    }
    if (coordonnees) {
      if (!livraisonId) e.livraison = t("Choisissez une livraison ou le retrait à l’usine.", "Choose a delivery option or plant pickup.");
      if (!client.nom.trim()) e.nom = t("Indiquez votre nom ou celui de votre entreprise.", "Enter your name or your company name.");
      const tel = client.telephone.replace(/[\s.\-()]/g, "");
      if (!/^\+?\d{8,15}$/.test(tel)) {
        e.telephone = t("Indiquez un numéro joignable, par exemple 07 00 00 00 00.", "Enter a reachable number, for example 07 00 00 00 00.");
      }
      if (client.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) {
        e.email = t("Cette adresse email ne semble pas complète.", "This email address looks incomplete.");
      }
    }
    return e;
  };

  const premierChampEnErreur = (e: Record<string, string>) => {
    const ordre = [
      "produits",
      ...lignes.map((l) => `qte-${l.id}`),
      "livraison",
      "nom",
      "telephone",
      "email",
    ];
    return ordre.find((cle) => e[cle]);
  };

  const signalerErreurs = (e: Record<string, string>) => {
    setErreurs(e);
    const premier = premierChampEnErreur(e);
    const cible =
      premier === "produits"
        ? document.getElementById("onglets-produits")
        : premier === "livraison"
          ? document.getElementById(`livraison-${LIVRAISONS[0].id}`)
          : premier
            ? document.getElementById(premier.startsWith("qte-") ? premier : `champ-${premier}`)
            : null;
    cible?.focus();
    cible?.scrollIntoView({ block: "center" });
  };

  const construireDonneesPdf = (reference: string): DevisData => ({
    reference,
    date: dateCourante().toISOString(),
    typeDoc: "devis",
    client: {
      nom: client.nom.trim(),
      telephone: client.telephone.trim(),
      email: client.email.trim(),
      codePostal: client.ville.trim(),
      adresse: client.ville.trim() || (livraison ? nomLivraison(livraison) : ""),
    },
    lignes: [
      ...lignesDetaillees.map((l) => ({
        nom: nomProduit(l.produit),
        quantite: l.quantite,
        prix: l.produit.prix,
        unite: uniteProduit(l.produit),
        specification: isEn ? l.produit.usageEn : l.produit.usage,
      })),
      ...(livraison && !livraison.retrait
        ? [
            {
              nom: t(`Transport vers ${livraison.fr}`, `Transport to ${livraison.en}`),
              quantite: camions,
              prix: livraison.tarifParCamion,
              unite: t("camion", "truck"),
              specification: t(`${camions} camion(s) de 15 t, environ ${poidsTonnes} t`, `${camions} truck(s) of 15 t, about ${poidsTonnes} t`),
            },
          ]
        : []),
    ],
    recap: { totalHT, tva, totalTTC },
    conditions: {
      delaiLivraison: livraison
        ? livraison.retrait
          ? t("Retrait à l’usine de Daloa", "Pickup at the Daloa plant")
          : t("Précisé par 2CGC dans sa réponse", "Confirmed by 2CGC in its reply")
        : t("À préciser", "To be confirmed"),
    },
  });

  const telechargerPdf = () => {
    const e = valider(false);
    if (Object.keys(e).length > 0) {
      signalerErreurs(e);
      return;
    }
    genererPDF(construireDonneesPdf(`DEV-${maintenant().toString().slice(-6)}`));
  };

  const lienWhatsApp = () => {
    const entete = t("Bonjour 2CGC, je souhaite un devis pour :", "Hello 2CGC, I would like a quote for:");
    const produits = lignesDetaillees.map(
      (l) => `• ${nomProduit(l.produit)} × ${l.quantite.toLocaleString("fr-FR")} ${uniteProduit(l.produit)}`,
    );
    const lieu = livraison
      ? livraison.retrait
        ? t("Retrait à l’usine, Daloa", "Pickup at the plant, Daloa")
        : t(`Livraison : ${livraison.fr}`, `Delivery: ${livraison.en}`)
      : null;
    const parties = [
      entete,
      ...(produits.length > 0 ? produits : [t("(produits à préciser)", "(products to be specified)")]),
      ...(lieu ? [lieu] : []),
      ...(client.ville.trim() ? [t(`Chantier : ${client.ville.trim()}`, `Site: ${client.ville.trim()}`)] : []),
      ...(sousTotalHT > 0 ? [t(`Total TTC estimé : ${fcfa(totalTTC)}`, `Estimated total incl. VAT: ${fcfa(totalTTC)}`)] : []),
      ...(client.nom.trim() ? [t(`Nom : ${client.nom.trim()}`, `Name: ${client.nom.trim()}`)] : []),
    ];
    return `https://wa.me/${WHATSAPP_2CGC}?text=${encodeURIComponent(parties.join("\n"))}`;
  };

  const envoyer = async (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault();
    if (envoiEnCours) return;
    const e = valider(true);
    if (Object.keys(e).length > 0) {
      signalerErreurs(e);
      return;
    }
    setErreurs({});
    setEchec(false);
    setEnvoiEnCours(true);

    const reference = `DEV-${maintenant().toString().slice(-6)}`;
    const donneesPdf = construireDonneesPdf(reference);
    const zone = livraison!;

    try {
      const res = await fetch("/api/devis/auto-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference,
          typeDoc: "devis",
          client: {
            nom: donneesPdf.client.nom,
            telephone: donneesPdf.client.telephone,
            email: donneesPdf.client.email,
            codePostal: donneesPdf.client.codePostal,
            adresse: donneesPdf.client.adresse,
          },
          lignes: donneesPdf.lignes.filter((l) => !l.unite || (l.unite !== "camion" && l.unite !== "truck")),
          recap: donneesPdf.recap,
          conditions: donneesPdf.conditions,
          optionLivraison: !zone.retrait,
          zoneNom: nomLivraison(zone),
          fraisTransport,
          camionsNecessaires: camions,
          poidsTotalTonnes: poidsTonnes,
          lang,
        }),
      });
      const data = res.ok ? ((await res.json()) as { success?: boolean; emailClientEnvoye?: boolean }) : null;
      if (!res.ok || !data?.success) throw new Error(`HTTP ${res.status}`);

      captureAnalytics("quote_requested", {
        product_count: lignes.length,
        delivery_method: zone.retrait ? "factory_pickup" : "delivery",
        delivery_zone: zone.id,
        total_amount: Math.round(totalTTC),
        currency: "XOF",
      });

      setResultat({
        reference,
        emailClientEnvoye: Boolean(data.emailClientEnvoye),
        email: donneesPdf.client.email,
        telephone: donneesPdf.client.telephone ?? "",
        donneesPdf,
      });
      setAnnonce(t(`Demande ${reference} envoyée.`, `Request ${reference} sent.`));
      // La saisie ne s'efface qu'une fois la demande partie.
      setLignes([]);
      setLivraisonId(null);
      setClient(CLIENT_VIDE);
      try {
        sessionStorage.removeItem(CLE_BROUILLON);
      } catch {
        // Rien a nettoyer si le stockage est indisponible.
      }
      window.scrollTo({ top: 0 });
    } catch {
      setEchec(true);
      setAnnonce(t("L’envoi n’a pas abouti. Votre saisie est conservée.", "Sending failed. Your entries are kept."));
    } finally {
      setEnvoiEnCours(false);
    }
  };

  const nouvelleDemande = () => {
    setResultat(null);
    setEchec(false);
    setAnnonce("");
  };

  const listeErreurs = Object.values(erreurs);
  const bordureChamp = (cle: string) =>
    `w-full min-h-[48px] rounded-xl border-2 bg-white px-4 py-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus-visible:border-[#002B5B] ${
      erreurs[cle] ? "border-red-600" : "border-[#E2E8F0]"
    }`;

  return (
    <main className="min-h-screen bg-[#F5F5F0] pb-40 md:pb-28 lg:pb-16">
      <p role="status" aria-live="polite" className="sr-only">
        {annonce}
      </p>

      <Suspense fallback={null}>
        <LecteurParametres onProduit={ajouterDepuisUrl} onCategorie={choisirCategorieDepuisUrl} />
      </Suspense>

      <section className="bg-[#002B5B] text-white pt-28 pb-10 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-balance">
            {t("Demande de devis", "Quote request")}
          </h1>
          <p className="mt-3 max-w-xl text-base text-white/85 leading-relaxed">
            {t(
              "Choisissez vos produits et vos quantités, dites où livrer et laissez votre numéro WhatsApp. 2CGC vous répond avec un prix ferme et le transport.",
              "Choose your products and quantities, tell us where to deliver and leave your WhatsApp number. 2CGC gets back to you with a firm price and transport.",
            )}
          </p>
        </div>
      </section>

      {resultat ? (
        <section aria-labelledby="titre-confirmation" className="max-w-2xl mx-auto px-4 py-10">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 sm:p-10">
            <CheckCircle2 className="w-12 h-12 text-[#002B5B]" aria-hidden="true" />
            <h2 id="titre-confirmation" className="mt-4 text-2xl font-black text-[#002B5B] text-balance">
              {t("Demande envoyée", "Request sent")}
            </h2>
            <p className="mt-3 text-base text-[#0F172A] leading-relaxed">
              {t("Référence", "Reference")} <span className="chiffre font-bold">{resultat.reference}</span>.{" "}
              {t("2CGC vous répond au", "2CGC will get back to you on")}{" "}
              <span className="chiffre font-bold">{resultat.telephone}</span>{" "}
              {t("aux heures d’ouverture, du lundi au samedi de 7 h à 18 h.", "during opening hours, Monday to Saturday, 7 am to 6 pm.")}
            </p>
            {resultat.email && (
              <p className="mt-2 text-sm text-[#4B5563]">
                {resultat.emailClientEnvoye
                  ? t(`Une copie de votre demande est partie à ${resultat.email}.`, `A copy of your request was sent to ${resultat.email}.`)
                  : t(
                      "La copie par email n’a pas pu partir. La réponse viendra par WhatsApp ou par appel.",
                      "The email copy could not be sent. The reply will come by WhatsApp or by phone.",
                    )}
              </p>
            )}
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => genererPDF(resultat.donneesPdf)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl border-2 border-[#002B5B] text-[#002B5B] font-bold text-sm hover:bg-[#002B5B] hover:text-white transition-colors motion-reduce:transition-none"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {t("Télécharger le récapitulatif PDF", "Download the PDF summary")}
              </button>
              <Link
                href={`/${lang}/catalogue`}
                className="inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl bg-[#F5F5F0] text-[#002B5B] font-bold text-sm hover:bg-[#E2E8F0] transition-colors motion-reduce:transition-none"
              >
                {t("Retour au catalogue", "Back to the catalogue")}
              </Link>
            </div>
            <button
              type="button"
              onClick={nouvelleDemande}
              className="mt-4 min-h-[44px] text-sm font-bold text-[#002B5B] underline underline-offset-4"
            >
              {t("Faire une nouvelle demande", "Make another request")}
            </button>
          </div>
        </section>
      ) : (
        <form id="formulaire-devis" onSubmit={envoyer} noValidate className="max-w-6xl mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              {/* Produits */}
              <section aria-labelledby="titre-produits" className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                <div className="px-5 sm:px-6 pt-5 pb-4">
                  <h2 id="titre-produits" className="text-xl font-black text-[#002B5B]">
                    {t("Vos produits", "Your products")}
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-1">
                    {t("Ajoutez un produit, puis indiquez la quantité.", "Add a product, then enter the quantity.")}
                  </p>
                </div>

                <div id="onglets-produits" role="group" aria-label={t("Catégorie", "Category")} tabIndex={-1} className="flex border-b border-[#E2E8F0]">
                  {CATEGORIES.map((c) => {
                    const actif = categorie === c.id;
                    const nb = lignes.filter((l) => PRODUIT_PAR_ID.get(l.id)?.categorie === c.id).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={actif}
                        onClick={() => setCategorie(c.id)}
                        className={`flex-1 min-h-[48px] px-2 text-sm font-bold border-b-2 -mb-px transition-colors motion-reduce:transition-none ${
                          actif ? "border-[#FFD700] text-[#002B5B]" : "border-transparent text-[#4B5563] hover:text-[#002B5B]"
                        }`}
                      >
                        {isEn ? c.en : c.fr}
                        {nb > 0 && (
                          <span className="chiffre ml-1.5 inline-flex min-w-[1.5rem] justify-center rounded-full bg-[#002B5B] px-1.5 py-0.5 text-xs text-white">
                            {nb}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {erreurs.produits && (
                  <p className="mx-5 sm:mx-6 mt-4 text-sm font-bold text-red-700">{erreurs.produits}</p>
                )}

                <div className="p-4 sm:p-5">
                  <ul className="grid sm:grid-cols-2 gap-3 list-none m-0 p-0">
                    {PRODUITS.filter((p) => p.categorie === categorie).map((p) => {
                      const ligne = lignes.find((l) => l.id === p.id);
                      const erreurQte = erreurs[`qte-${p.id}`];
                      const total = ligne?.quantite ? ligne.quantite * p.prix : 0;
                      return (
                        <li key={p.id} className={ligne ? "sm:col-span-2" : ""}>
                          {ligne ? (
                            <div className="rounded-2xl border-2 border-[#002B5B] bg-white p-3 sm:p-4">
                              <div className="flex items-start gap-3">
                                <img
                                  src={p.image}
                                  alt=""
                                  width={56}
                                  height={56}
                                  loading="lazy"
                                  className="w-14 h-14 rounded-xl object-contain bg-[#F5F5F0] border border-[#E2E8F0] flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-[#002B5B] leading-tight">{nomProduit(p)}</p>
                                  <p className="text-sm text-[#4B5563] mt-0.5">{isEn ? p.usageEn : p.usage}</p>
                                  <p className="chiffre text-sm text-[#4B5563] mt-1">
                                    {p.cotes && <><span className="whitespace-nowrap">{p.cotes}</span> · </>}
                                    {p.poidsVerifie && <><span className="whitespace-nowrap">{p.poidsKg} kg</span> · </>}
                                    <span className="whitespace-nowrap"><span className="font-bold text-[#002B5B]">{fcfa(p.prix)}</span> / {uniteProduit(p)}</span>
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => retirer(p.id)}
                                  aria-label={t(`Retirer ${p.nom}`, `Remove ${p.nomEn}`)}
                                  className="w-11 h-11 -mr-1 -mt-1 flex items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F5F5F0] hover:text-[#002B5B] transition-colors motion-reduce:transition-none flex-shrink-0"
                                >
                                  <X className="w-5 h-5" aria-hidden="true" />
                                </button>
                              </div>
                              <div className="mt-3 flex flex-wrap items-end gap-3 sm:gap-4 border-t border-[#E2E8F0] pt-3">
                                <div>
                                  <label htmlFor={`qte-${p.id}`} className="block text-sm font-bold text-[#002B5B] mb-1">
                                    {t("Quantité", "Quantity")}
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      id={`qte-${p.id}`}
                                      type="text"
                                      inputMode="numeric"
                                      autoComplete="off"
                                      value={ligne.quantite ?? ""}
                                      onChange={(e) => changerQuantite(p.id, e.target.value)}
                                      aria-invalid={erreurQte ? true : undefined}
                                      aria-describedby={erreurQte ? `erreur-qte-${p.id}` : `aide-qte-${p.id}`}
                                      placeholder="0"
                                      className={`chiffre w-28 min-h-[48px] rounded-xl border-2 bg-white px-3 text-lg font-bold text-[#002B5B] text-center placeholder:text-[#94A3B8] focus:outline-none focus-visible:border-[#002B5B] ${
                                        erreurQte ? "border-red-600" : "border-[#E2E8F0]"
                                      }`}
                                    />
                                    <span className="text-sm text-[#4B5563]">{uniteProduit(p)}</span>
                                  </div>
                                </div>
                                <p id={`aide-qte-${p.id}`} className="text-sm text-[#4B5563] flex-1 min-w-[12rem]">
                                  {p.categorie === "agglos"
                                    ? t(`Compter ${AGGLOS_PAR_M2} agglos par m² de mur.`, `Count ${AGGLOS_PAR_M2} blocks per m² of wall.`)
                                    : p.categorie === "paves"
                                      ? t("Quantité en m² à couvrir.", "Quantity in m² to cover.")
                                      : t("Quantité en pièces.", "Quantity in pieces.")}
                                </p>
                                <p className="chiffre text-base font-bold text-[#002B5B] ml-auto">{total > 0 ? fcfa(total) : "—"}</p>
                              </div>
                              {erreurQte && (
                                <p id={`erreur-qte-${p.id}`} className="mt-2 text-sm font-bold text-red-700">
                                  {erreurQte}
                                </p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => ajouter(p)}
                              className="group w-full h-full flex items-center gap-3 text-left p-3 rounded-2xl border-2 border-[#E2E8F0] bg-white hover:border-[#002B5B] transition-colors motion-reduce:transition-none"
                            >
                              <img
                                src={p.image}
                                alt=""
                                width={56}
                                height={56}
                                loading="lazy"
                                className="w-14 h-14 rounded-xl object-contain bg-[#F5F5F0] border border-[#E2E8F0] flex-shrink-0"
                              />
                              <span className="flex-1 min-w-0">
                                <span className="block font-bold text-[#002B5B] leading-tight">{nomProduit(p)}</span>
                                <span className="block text-sm text-[#4B5563] mt-0.5">{isEn ? p.usageEn : p.usage}</span>
                                <span className="chiffre block text-sm text-[#4B5563] mt-1">
                                  {p.cotes && <><span className="whitespace-nowrap">{p.cotes}</span> · </>}
                                  {p.poidsVerifie && <><span className="whitespace-nowrap">{p.poidsKg} kg</span> · </>}
                                  <span className="whitespace-nowrap"><span className="font-bold text-[#002B5B]">{fcfa(p.prix)}</span> / {uniteProduit(p)}</span>
                                </span>
                              </span>
                              <span
                                aria-hidden="true"
                                className="w-11 h-11 flex items-center justify-center rounded-full border-2 border-[#E2E8F0] text-[#002B5B] group-hover:border-[#002B5B] group-hover:bg-[#002B5B] group-hover:text-white transition-colors motion-reduce:transition-none flex-shrink-0"
                              >
                                <Plus className="w-5 h-5" />
                              </span>
                              <span className="sr-only">{t("Ajouter", "Add")}</span>
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>

              {/* Livraison */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
                <fieldset>
                  <legend className="text-xl font-black text-[#002B5B]">{t("Livraison", "Delivery")}</legend>
                  <p className="text-sm text-[#4B5563] mt-1 mb-4">
                    {t("Départ de l’usine de Daloa. Le transport se compte par camion de 15 t.", "From the Daloa plant. Transport is counted per 15 t truck.")}
                  </p>
                  {erreurs.livraison && (
                    <p id="erreur-livraison" className="mb-3 text-sm font-bold text-red-700">
                      {erreurs.livraison}
                    </p>
                  )}
                  <div className="grid sm:grid-cols-2 gap-3">
                    {LIVRAISONS.map((z) => (
                      <label
                        key={z.id}
                        className={`flex items-start gap-3 cursor-pointer rounded-2xl border-2 bg-white p-4 transition-colors motion-reduce:transition-none has-[:checked]:border-[#002B5B] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#FFD700] ${
                          erreurs.livraison ? "border-red-300" : "border-[#E2E8F0] hover:border-[#94A3B8]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="livraison"
                          id={`livraison-${z.id}`}
                          value={z.id}
                          checked={livraisonId === z.id}
                          onChange={() => {
                            setLivraisonId(z.id);
                            setErreurs((e) => sans(e, "livraison"));
                          }}
                          aria-describedby={erreurs.livraison ? "erreur-livraison" : undefined}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                            livraisonId === z.id ? "border-[#002B5B]" : "border-[#94A3B8]"
                          }`}
                        >
                          {livraisonId === z.id && <span className="w-2.5 h-2.5 rounded-full bg-[#002B5B]" />}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-bold text-[#002B5B] leading-tight">{nomLivraison(z)}</span>
                          <span className="block text-sm text-[#4B5563] mt-0.5">{isEn ? z.detailEn : z.detailFr}</span>
                          <span className="chiffre block text-sm font-bold text-[#002B5B] mt-1">
                            {z.retrait
                              ? t("Gratuit", "Free")
                              : z.tarifParCamion === 0
                                ? t("Offert", "Free")
                                : t(`${fcfa(z.tarifParCamion)} par camion`, `${fcfa(z.tarifParCamion)} per truck`)}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="mt-4 text-sm text-[#4B5563] leading-relaxed">
                    {poidsKg === 0 ? (
                      t("Ajoutez des produits et leurs quantités pour estimer le transport.", "Add products and quantities to estimate transport.")
                    ) : (
                      <>
                        {t("Environ", "About")} <span className="chiffre font-bold text-[#002B5B]">{poidsTonnes.toLocaleString(isEn ? "en-GB" : "fr-FR")} t</span>{" "}
                        {t("de matériaux, soit", "of materials, that is")}{" "}
                        <span className="chiffre font-bold text-[#002B5B]">{camions}</span> {t(camions > 1 ? "camions de 15 t." : "camion de 15 t.", camions > 1 ? "trucks of 15 t." : "truck of 15 t.")}{" "}
                        {livraison
                          ? livraison.retrait
                            ? t("Retrait à l’usine : pas de transport.", "Plant pickup: no transport.")
                            : fraisTransport === 0
                              ? t("Livraison offerte.", "Free delivery.")
                              : (
                                  <>
                                    {t("Transport estimé :", "Estimated transport:")}{" "}
                                    <span className="chiffre font-bold text-[#002B5B]">{fcfa(fraisTransport)}</span>.
                                  </>
                                )
                          : t("Choisissez une destination pour le transport.", "Choose a destination for transport.")}{" "}
                        {t("2CGC confirme ce montant dans sa réponse.", "2CGC confirms this amount in its reply.")}
                      </>
                    )}
                  </p>
                </fieldset>
              </section>

              {/* Coordonnees */}
              <section aria-labelledby="titre-coordonnees" className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
                <h2 id="titre-coordonnees" className="text-xl font-black text-[#002B5B]">
                  {t("Vos coordonnées", "Your contact details")}
                </h2>
                <p className="text-sm text-[#4B5563] mt-1 mb-4">
                  {t("Nous vous répondons sur ce numéro, par WhatsApp ou par appel.", "We get back to you on this number, by WhatsApp or by phone.")}
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="champ-nom" className="block text-sm font-bold text-[#002B5B] mb-1.5">
                      {t("Nom ou entreprise", "Name or company")}
                    </label>
                    <input
                      id="champ-nom"
                      name="nom"
                      type="text"
                      autoComplete="name"
                      value={client.nom}
                      onChange={(e) => changerClient("nom", e.target.value)}
                      aria-invalid={erreurs.nom ? true : undefined}
                      aria-describedby={erreurs.nom ? "erreur-nom" : undefined}
                      placeholder={t("Koné Drissa ou Société BTP", "John Doe or BTP Construction")}
                      className={bordureChamp("nom")}
                    />
                    {erreurs.nom && (
                      <p id="erreur-nom" className="mt-1.5 text-sm font-bold text-red-700">
                        {erreurs.nom}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="champ-telephone" className="block text-sm font-bold text-[#002B5B] mb-1.5">
                      {t("Numéro WhatsApp", "WhatsApp number")}
                    </label>
                    <input
                      id="champ-telephone"
                      name="telephone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={client.telephone}
                      onChange={(e) => changerClient("telephone", e.target.value)}
                      aria-invalid={erreurs.telephone ? true : undefined}
                      aria-describedby={erreurs.telephone ? "erreur-telephone" : undefined}
                      placeholder="07 00 00 00 00"
                      className={`chiffre ${bordureChamp("telephone")}`}
                    />
                    {erreurs.telephone && (
                      <p id="erreur-telephone" className="mt-1.5 text-sm font-bold text-red-700">
                        {erreurs.telephone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="champ-email" className="block text-sm font-bold text-[#002B5B] mb-1.5">
                      {t("Email", "Email")} <span className="font-normal text-[#4B5563]">{t("(facultatif)", "(optional)")}</span>
                    </label>
                    <input
                      id="champ-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      value={client.email}
                      onChange={(e) => changerClient("email", e.target.value)}
                      aria-invalid={erreurs.email ? true : undefined}
                      aria-describedby={erreurs.email ? "erreur-email" : "aide-email"}
                      placeholder={t("nom@exemple.com", "name@example.com")}
                      className={bordureChamp("email")}
                    />
                    {erreurs.email ? (
                      <p id="erreur-email" className="mt-1.5 text-sm font-bold text-red-700">
                        {erreurs.email}
                      </p>
                    ) : (
                      <p id="aide-email" className="mt-1.5 text-sm text-[#4B5563]">
                        {t("Pour recevoir une copie de votre demande.", "To receive a copy of your request.")}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="champ-ville" className="block text-sm font-bold text-[#002B5B] mb-1.5">
                      {t("Ville ou quartier du chantier", "Site town or district")}{" "}
                      <span className="font-normal text-[#4B5563]">{t("(facultatif)", "(optional)")}</span>
                    </label>
                    <input
                      id="champ-ville"
                      name="ville"
                      type="text"
                      autoComplete="address-level2"
                      value={client.ville}
                      onChange={(e) => changerClient("ville", e.target.value)}
                      placeholder={t("Quartier Commerce, Daloa", "Commerce district, Daloa")}
                      className={bordureChamp("ville")}
                    />
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm text-[#4B5563]">
                  <Lock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  {t("Vos coordonnées servent uniquement à répondre à cette demande.", "Your details are used only to answer this request.")}
                </p>
              </section>
            </div>

            {/* Recapitulatif */}
            <aside className="lg:col-span-1" aria-labelledby="titre-recap">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] lg:sticky lg:top-24 overflow-hidden">
                <div className="bg-[#002B5B] px-5 py-4 flex items-baseline justify-between gap-3">
                  <h2 id="titre-recap" className="text-lg font-black text-white">
                    {t("Votre demande", "Your request")}
                  </h2>
                  <p className="chiffre text-sm text-white/85">
                    {lignes.length} {t(lignes.length > 1 ? "produits" : "produit", lignes.length > 1 ? "products" : "product")}
                  </p>
                </div>
                <div className="p-5">
                  {lignesDetaillees.length === 0 ? (
                    <p className="text-sm text-[#4B5563]">
                      {t("Aucun produit pour l’instant. Choisissez-en dans la liste.", "No product yet. Pick some from the list.")}
                    </p>
                  ) : (
                    <ul className="space-y-2 list-none m-0 p-0">
                      {lignesDetaillees.map((l) => (
                        <li key={l.id} className="flex justify-between gap-3 text-sm">
                          <span className="text-[#0F172A] min-w-0">
                            {nomProduit(l.produit)}{" "}
                            <span className="chiffre text-[#4B5563]">× {l.quantite ? l.quantite.toLocaleString("fr-FR") : "—"}</span>
                          </span>
                          <span className="chiffre font-bold text-[#002B5B] whitespace-nowrap">{l.quantite ? fcfa(l.quantite * l.produit.prix) : "—"}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <dl className="mt-5 pt-4 border-t border-[#E2E8F0] space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#4B5563]">{t("Matériaux HT", "Materials excl. VAT")}</dt>
                      <dd className="chiffre font-bold text-[#0F172A]">{fcfa(sousTotalHT)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#4B5563]">{t("Transport", "Transport")}</dt>
                      <dd className="chiffre font-bold text-[#0F172A]">
                        {!livraison
                          ? t("à choisir", "to choose")
                          : livraison.retrait
                            ? t("retrait", "pickup")
                            : fraisTransport === 0
                              ? t("offert", "free")
                              : fcfa(fraisTransport)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#4B5563]">{t("TVA 18 %", "VAT 18%")}</dt>
                      <dd className="chiffre font-bold text-[#0F172A]">{fcfa(tva)}</dd>
                    </div>
                    <div className="flex justify-between items-baseline gap-3 pt-3 border-t border-[#E2E8F0]">
                      <dt className="font-black text-[#002B5B]">{t("Total TTC estimé", "Est. total incl. VAT")}</dt>
                      <dd className="chiffre text-xl font-bold text-[#002B5B]">{fcfa(totalTTC)}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs text-[#4B5563] leading-relaxed">
                    {t(
                      "Prix catalogue HT. 2CGC confirme le prix définitif, le transport et le délai dans sa réponse.",
                      "Catalogue prices excl. VAT. 2CGC confirms the final price, transport and lead time in its reply.",
                    )}
                  </p>

                  {listeErreurs.length > 0 && (
                    <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      <p className="font-bold">{t("Il manque quelque chose :", "Something is missing:")}</p>
                      <ul className="mt-1 list-disc pl-5 space-y-0.5">
                        {listeErreurs.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {echec && (
                    <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 leading-relaxed">
                      <p className="font-bold">{t("L’envoi n’a pas abouti.", "Sending failed.")}</p>
                      <p className="mt-1">
                        {t(
                          "Votre saisie est conservée. Réessayez, ou envoyez votre demande par WhatsApp.",
                          "Your entries are kept. Try again, or send your request by WhatsApp.",
                        )}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 space-y-3">
                    <button
                      type="submit"
                      disabled={envoiEnCours}
                      className="w-full min-h-[52px] rounded-xl bg-[#FFD700] text-[#002B5B] font-black text-base hover:bg-[#E6C200] transition-colors motion-reduce:transition-none disabled:opacity-70 disabled:cursor-wait flex items-center justify-center gap-2"
                    >
                      {envoiEnCours ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          {t("Envoi en cours…", "Sending…")}
                        </>
                      ) : (
                        t("Envoyer ma demande", "Send my request")
                      )}
                    </button>
                    <a
                      href={lienWhatsApp()}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-disabled={envoiEnCours || undefined}
                      tabIndex={envoiEnCours ? -1 : undefined}
                      onClick={(e) => {
                        if (envoiEnCours) {
                          e.preventDefault();
                          return;
                        }
                        captureAnalytics("quote_whatsapp_opened", {
                          product_count: lignes.length,
                          delivery_method: livraison?.retrait ? "factory_pickup" : "delivery",
                          total_amount: Math.round(totalTTC),
                          currency: "XOF",
                        });
                      }}
                      className={`w-full min-h-[48px] rounded-xl bg-[#25D366] text-[#07162B] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#1FBE5B] transition-colors motion-reduce:transition-none ${
                        envoiEnCours ? "opacity-70 pointer-events-none" : ""
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      {t("Envoyer par WhatsApp", "Send by WhatsApp")}
                    </a>
                    {lignesDetaillees.length > 0 && (
                      <button
                        type="button"
                        onClick={telechargerPdf}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 text-sm font-bold text-[#002B5B] underline-offset-4 hover:underline"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        {t("Télécharger un récapitulatif PDF", "Download a PDF summary")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* Barre mobile : le total et l'envoi restent a portee de pouce. */}
          {lignes.length > 0 && (
            <div className="lg:hidden fixed inset-x-0 bottom-[60px] md:bottom-0 z-30 bg-white border-t border-[#E2E8F0] shadow-[0_-8px_24px_rgba(0,43,91,0.08)] px-4 pt-3 pb-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">{t("Total TTC estimé", "Est. total incl. VAT")}</p>
                <p className="chiffre text-lg font-bold text-[#002B5B] truncate">{fcfa(totalTTC)}</p>
              </div>
              <button
                type="submit"
                disabled={envoiEnCours}
                className="min-h-[48px] px-5 rounded-xl bg-[#FFD700] text-[#002B5B] font-black text-sm hover:bg-[#E6C200] transition-colors motion-reduce:transition-none disabled:opacity-70 disabled:cursor-wait flex-shrink-0"
              >
                {envoiEnCours ? t("Envoi…", "Sending…") : t("Envoyer ma demande", "Send my request")}
              </button>
            </div>
          )}
        </form>
      )}
    </main>
  );
}
