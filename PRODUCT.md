# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Deux publics à parts égales, confirmés par le dirigeant :

- **Les professionnels du BTP** : entreprises de construction, promoteurs, chefs de chantier. Ils commandent en volume, se font livrer sur chantier, reviennent pour du réassort. Ils ont un espace client (commandes, bons de commande et de livraison, fidélité, réassort rapide).
- **Les particuliers qui bâtissent** : personnes qui construisent leur maison et achètent au détail ou par petits lots. Ils comparent les formats, veulent un prix clair à l'unité et savoir combien d'agglos il faut pour un mur.

Les deux arrivent souvent depuis un téléphone, en Côte d'Ivoire, parfois sur une connexion lente. Le site est en français d'abord, avec une version anglaise.

Autres usagers, internes : l'équipe 2CGC (dirigeant, commercial, chauffeur) via un accès équipe (CRM, utilisateurs, identifiants, livraisons).

## Product Purpose

Le site de 2CGC — Cheickna Construction & Génie Civil, fabricant de préfabriqués béton à Daloa (Haut-Sassandra, Côte d'Ivoire) depuis 2013. Il montre ce que l'usine produit, à quel prix, dans quels formats, et permet de demander un devis ou de commander, puis de suivre la livraison.

Le succès : un visiteur comprend en une minute quel format il lui faut et à quel prix, demande un devis ou appelle, et un client professionnel revient commander sans repasser par le téléphone.

## Positioning

Ce qu'un autre briquetier de la région ne peut pas dire aussi facilement (confirmé par le dirigeant, à formuler sans chiffre non prouvé) :

- **Livraison par camion-grue, déchargement compris** : le bloc arrive posé sur le chantier, pas au bord de la route.
- **Usine à presse vibrante, production régulière** : constance et capacité, pas une fabrication artisanale au sol.
- **Ancrage à Daloa et dans le Grand Ouest** : proximité des chantiers de la région, livraison vers les villes desservies (pages zones : Daloa, Yamoussoukro, Abidjan, Bouaflé, Issia, Vavoua, San-Pédro, Bouaké, Guiglo, Duékoué, Danané, Man, Bloléquin).
- **Prix** : des tarifs plus bas que les concurrents sur des volumes comparables. À avancer avec les prix affichés, pas avec un superlatif.

## Operating Context

- Les clients regardent les formats, les cotes et les prix, puis demandent un devis ou appellent le standard. Les professionnels passent ensuite par l'espace client.
- Les délais de livraison annoncés par zone : 48 à 72 h depuis l'usine de Daloa, selon la ville.
- Horaires : lundi à samedi, 7 h à 18 h.
- Identité légale et coordonnées : `src/lib/entreprise-info.ts` (raison sociale, RCCM, CC, adresse, téléphones, banque). C'est la seule source pour ces faits.
- Outils en ligne : calculateur d'agglos au m², estimateur de cadence de chantier, configurateur de devis, catalogue PDF.
- Canaux : site, téléphone, WhatsApp (intégration Meta en cours de configuration côté entreprise), Google Business (fiche en cours de vérification).

## Capabilities and Constraints

**Ce que 2CGC produit ou fait réellement aujourd'hui (confirmé) :**

- Agglos : briques pleines, creuses et double alvéoles, en épaisseurs 10, 12, 15 et 20 cm, longueur 450 mm, hauteur 200 mm. Dix références au catalogue en ligne, avec prix unitaire en F CFA et poids.
- Hourdis de plancher : produits en usine, pas encore au catalogue en ligne.
- Pavés autobloquants et bordures : produits en usine, pas encore au catalogue en ligne. Les formats de pavés (Z-7, Z-13, Z-14, Z-6-s) n'ont pas été mesurés sur pièce.
- Électrification et forage : prestations de génie civil réellement proposées.

**Contraintes :**

- Le dépôt est public : aucun secret, aucune donnée client dans le code.
- Trois rôles d'accès : client, équipe (commercial, chauffeur), dirigeant. Les opérations en production (comptes, devis, stock) ne se testent pas avec de vraies données.
- Terminologie : « agglo » et « brique » désignent le même produit ; le catalogue dit « brique », le défilé des formats dit « agglo ». Épaisseur en cm dans le nom commercial (« Agglo 15 creux »), cotes en mm dans les fiches.
- Les prix affichés sont ceux du catalogue ; le programme de fidélité et les remises existent dans l'espace client.

**Décisions ouvertes :**

- Mettre hourdis, pavés et bordures au catalogue en ligne, avec photos et cotes réelles, après la séance photo et les mesures.

## Brand Commitments

- Nom : 2CGC, sigle de Cheickna Construction & Génie Civil. Logo existant (`public/`, `src/lib/logo-base64.ts`).
- Couleurs installées dans le code : bleu marine (#002B5B, #07162B) et or (#FFD700). Ce sont des faits du site actuel, pas une charte formelle.
- Voix : directe, concrète, en français de chantier et de commerce, sans superlatif non prouvé. Les commentaires du code s'écrivent sans accents, les textes vus par le client en portent.
- Visuels produit : uniquement de vraies photos de produits 2CGC, ou des volumes construits à partir de ces photos. Pas d'images de synthèse montrant une usine ou des marques étrangères.

## Evidence on Hand

**Réel, utilisable :**

- Dix photos de catalogue des agglos sur fond blanc (`public/images/produits/page_*_img_*.jpeg`, `agglo-double-*.jpg`), détourées dans `public/images/produits-detoures/`.
- Trois photos de blocs réels posés au sol dans la cour de Daloa (`public/images/produits/photos-site/bloc-10..12.jpg`) : un creux sur la terre, un double alvéoles dans l'herbe, un creux mince sur le gravier. Aucune photo de bloc plein au sol.
- Faces de bloc redressées depuis ces photos (`public/images/produits-detoures/faces/`, pipeline `scripts/redresser-faces.py`).
- Catalogue PDF, prix, poids et cotes des dix agglos (`src/lib/catalogue-agglos.ts`).
- Identité légale complète (`src/lib/entreprise-info.ts`).

**Absent, à ne pas fabriquer (confirmé par le dirigeant) :**

- Aucun témoignage client documenté. Les trois témoignages affichés sur l'accueil (M. Koné, Mme Traoré, M. Diallo) ne correspondent à aucun client identifié : ils doivent être retirés ou remplacés par de vrais avis avec accord.
- Aucun rapport d'essai de résistance. La mention « Rc ≥ 4.0 MPa » et « normes UEMOA » (hero, pied de page, pages zones) n'est appuyée par aucun document : à retirer ou reformuler jusqu'à preuve.
- Aucune certification, aucun chiffre de production, aucun nombre de clients ou de chantiers vérifié.
- Les images `usine-bg`, `agglos`, `bordures` et `paves.jpg` sont des images de synthèse avec filigrane ou marque étrangère : à ne pas utiliser comme preuve.
- Photos d'usine, de camion-grue, de livraison, d'hourdis et de pavés : à faire lors de la séance photo prévue.

## Product Principles

1. **Seulement le vérifiable.** Un chiffre, une norme, un avis ne s'affichent que s'il existe une pièce qui les appuie. Sinon on dit ce qu'on sait faire, sans le quantifier.
2. **Le produit réel d'abord.** Vraies photos, vraies cotes, vrais prix. Le visiteur doit reconnaître sur le chantier ce qu'il a vu à l'écran.
3. **Deux publics, un même parcours.** Le particulier et le professionnel doivent tous deux trouver format, prix et moyen de commander sans détour ; le professionnel gagne en plus un espace qui lui évite le téléphone.
4. **Daloa et le Grand Ouest, assumés.** La proximité et la livraison posée sur chantier sont l'argument, pas une prétention nationale.
5. **Léger et lisible sur téléphone.** Le visiteur type est sur mobile, parfois en connexion lente : chaque page doit rester utile sans animation ni image lourde.

## Accessibility & Inclusion

- Deux langues : français (défaut) et anglais, dictionnaires `src/dictionaries/`.
- Respect de `prefers-reduced-motion` : les animations se figent et restent pilotables (rail des formats, etc.).
- Cibles tactiles d'au moins 44 px sur les actions principales.
