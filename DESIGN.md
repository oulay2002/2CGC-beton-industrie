---
name: 2CGC — Cheickna Construction & Génie Civil
description: Le béton réel de Daloa, présenté comme sur le chantier, de nuit sous la lumière or.
colors:
  navy: "#002B5B"
  navy-deep: "#001D3D"
  navy-night: "#07162B"
  navy-light: "#003D80"
  navy-abyss: "#000F24"
  gold: "#FFD700"
  gold-dark: "#E6C200"
  gold-deep: "#D4AF37"
  amber: "#F59E0B"
  amber-text: "#D97706"
  white: "#FFFFFF"
  cream: "#F5F5F0"
  cream-light: "#FAF9F6"
  slate-light: "#F8FAFC"
  border: "#E2E8F0"
  text-muted: "#4B5563"
  whatsapp: "#25D366"
typography:
  display:
    fontFamily: "Geist, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3.75rem)"
    fontWeight: 900
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "clamp(1.875rem, 4vw, 3rem)"
    fontWeight: 900
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 900
    lineHeight: 1.3
  body:
    fontFamily: "Geist, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Geist, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.05em"
  data:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1.5rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  section: "80px"
  section-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "10px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.navy}"
  button-navy:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 24px"
  button-navy-hover:
    backgroundColor: "{colors.navy-deep}"
    textColor: "{colors.white}"
  button-outline-dark:
    backgroundColor: "transparent"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "10px 20px"
    height: "44px"
  chip-label:
    backgroundColor: "rgba(0, 43, 91, 0.05)"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "6px 12px"
  chip-dark:
    backgroundColor: "rgba(255, 255, 255, 0.10)"
    textColor: "rgba(255, 255, 255, 0.85)"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.lg}"
    padding: "24px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
    height: "44px"
  cote:
    backgroundColor: "{colors.navy-deep}"
    textColor: "{colors.gold}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
---

# Design System: 2CGC — Cheickna Construction & Génie Civil

## Overview

**Creative North Star: "La cour de l'usine à l'heure bleue"**

Le site montre du béton réel, comme on le voit dans la cour de Daloa en fin de journée : la nuit bleu marine tombe sur la terre et le gravier, et une lumière or, celle des projecteurs de chantier, vient frapper le produit. Tout ce qui est produit est vrai, photographié ou reconstruit à partir de photographies, et tout ce qui est information, prix, cotes, poids, se lit comme sur un bon de livraison : en chiffres nets, en capitales serrées, sur des étiquettes sombres.

Le système a deux registres qui alternent de section en section. Les scènes sombres, en bleu marine profond avec un grain de béton, portent le produit, le hero et les grands moments ; l'or y est rare et net, réservé aux chiffres, aux actions et aux cotes. Les pages claires, en crème et blanc, portent la lecture et les formulaires : cartes blanches, bordures fines, ombres bleutées très légères. Les titres sont lourds, en graisse noire, courts, souvent coupés sur deux lignes ; les libellés sont en capitales espacées ; les données sont en chasse fixe.

La densité est généreuse sur ordinateur et compacte sur téléphone, où vit le visiteur type. Le mouvement est continu et lent, jamais par paliers, et se fige entièrement quand le visiteur demande moins d'animation.

**Key Characteristics:**
- Deux voix seulement : bleu marine et or. Le reste est blanc, crème et gris de bordure.
- Le produit est photographique : vraies faces de bloc, vraie cour, pas d'image de synthèse ni de pictogramme à la place d'un produit.
- Hiérarchie par la graisse : titres en 900, libellés en 700 capitales espacées, jamais de dégradé sur le texte.
- Données en chasse fixe sur étiquette sombre : cotes, prix, poids, compteurs.
- Coins généreux et constants : 0,75 rem pour les contrôles, 1 rem pour les cartes et les gros boutons, pilules pour les étiquettes.
- Verre et grain sur le sombre, ombres bleutées discrètes sur le clair.

## Colors

Une marque à deux couleurs, le marine profond du sérieux industriel et l'or des chiffres qui comptent, posées sur du blanc et du crème.

### Primary
- **Marine 2CGC** (#002B5B): couleur de texte par défaut sur fond clair, fond des sections institutionnelles, des boutons secondaires et des icônes. Toujours plein, jamais en dégradé sur du texte.
- **Marine profond** (#001D3D): pied de page, barre de navigation mobile, étiquettes de cotes. Le marine au repos, un cran plus sombre.
- **Nuit de la cour** (#07162B): fond des scènes produit (hero, défilé des formats), là où la photo de la cour passe sous un voile de nuit.
- **Marine éclairé** (#003D80): second arrêt des dégradés de fond marine (`.bg-brand-gradient`), jamais seul.
- **Abysse** (#000F24): fin des dégradés les plus sombres, derrière le verre foncé.

### Secondary
- **Or 2CGC** (#FFD700): l'action et le chiffre. Bouton principal, cotes, prix, surtitres sur fond sombre, focus visible, point actif de la navigation mobile. Jamais en fond de section entière.
- **Or sombre** (#E6C200) et **Or patiné** (#D4AF37): nuances pour les lueurs et les bordures or atténuées ; ne remplacent pas l'or sur un bouton.
- **Ambre** (#F59E0B) et **Ambre texte** (#D97706): survol des liens texte sur fond clair, fin du dégradé or subtil. Usage de détail.

### Neutral
- **Blanc** (#FFFFFF): fond des cartes et des formulaires, texte sur fond sombre.
- **Crème** (#F5F5F0): fond de page par défaut, fond des champs au repos, survol des lignes de menu.
- **Crème clair** (#FAF9F6) et **Ardoise claire** (#F8FAFC): variantes de fond quand deux surfaces claires se touchent.
- **Bordure** (#E2E8F0): filets des cartes et séparateurs sur fond clair ; sur fond sombre, le filet est blanc à 10 à 20 %.
- **Texte atténué** (#4B5563): paragraphes courants sur fond clair ; sur fond sombre, blanc à 60 à 75 %.
- **WhatsApp** (#25D366): couleur fonctionnelle du canal WhatsApp uniquement.

### Named Rules
**The Two Voices Rule.** Le marine parle, l'or ponctue. Sur n'importe quel écran, l'or couvre moins de dix pour cent de la surface : boutons, chiffres, cotes, un filet. Dès qu'il devient fond, il n'est plus un signal.
**The Night Veil Rule.** Une photo de la cour ne s'affiche jamais nue derrière du texte : elle passe sous un dégradé de nuit (#07162B opaque en haut, 70 à 80 % en bas) qui garde la lecture et laisse voir le sol.
**The Flat Brand Rule.** Pas de dégradé sur les glyphes, pas de dégradé or sur les boutons. Le relief vient de la graisse, de l'ombre et de la photo.

## Typography

**Display Font:** Geist (avec -apple-system, Segoe UI, Roboto, Helvetica, Arial)
**Body Font:** Geist (même pile)
**Label/Mono Font:** Geist Mono (avec ui-monospace, monospace)

**Character:** Une seule famille, poussée à ses deux extrêmes : noire et serrée pour les titres, régulière et aérée pour le texte courant. La chasse fixe arrive dès qu'un nombre doit être lu ou comparé, comme sur un relevé.

### Hierarchy
- **Display** (900, clamp 2 rem à 3,75 rem, interligne 1,02, approche -0,025 em): titre du hero et nom du format en place dans le défilé. Blanc sur nuit, marine sur clair. `text-balance`, deux lignes maximum.
- **Headline** (900, 1,875 rem à 3 rem, interligne 1,1, approche serrée): titres de section (« Produits Phares »), marine sur clair.
- **Title** (900, 1,125 rem, interligne 1,3): titres de carte et de produit.
- **Body** (400, 0,875 rem sur mobile à 1 rem sur bureau, interligne 1,625): paragraphes, 65 à 75 caractères par ligne au plus (`max-w-md` dans les fiches).
- **Label** (700 à 900, 0,625 rem à 0,75 rem, approche 0,05 à 0,1 em, capitales): surtitres, chips, liens de navigation, boutons. Le badge « luxe » monte à 0,08 em d'approche et 800 de graisse.
- **Data** (Geist Mono, 400 à 700, 0,75 rem à 1 rem): cotes, prix, poids, compteurs « 01 / 10 », badges de version. Avec `font-variant-numeric: tabular-nums` quand les chiffres défilent.

### Named Rules
**The Weight-Not-Color Rule.** L'emphase passe par la graisse et la taille, jamais par une seconde couleur de texte ni un dégradé. L'or sur du texte est réservé aux données et aux surtitres.
**The Monospace Number Rule.** Toute mesure, tout prix et tout compteur s'écrivent en Geist Mono ; un nombre en police de texte est un nombre qu'on ne veut pas que le lecteur compare.

## Layout

Conteneur de 80 rem (`max-w-7xl`) centré, marges latérales de 1 rem sur mobile et 1,5 rem à partir de 768 px. Les sections respirent de 5 rem en haut et en bas (7 rem à partir de 768 px). Les sections produit sombres occupent au moins 92 svh et placent la fiche à gauche sur 5/11 de la largeur, le produit à droite sur 6/11, à partir de 1024 px ; en dessous, elles empilent fiche puis produit.

Les grilles de cartes vont de une colonne (mobile) à trois (768 px et plus) avec des gouttières de 1,5 à 2 rem. Le rythme vertical interne suit l'échelle Tailwind de 4 px : 0,75 rem entre un titre et sa ligne de données, 1,5 rem entre blocs, 2 rem avant une rangée d'actions.

Sur téléphone, une barre de navigation fixe en bas (marine profond, verre) occupe environ 60 px et respecte `safe-area-inset-bottom` ; toute section en bas de page prévoit cet espace. Les cibles tactiles font 44 px minimum. Les champs restent à 16 px de corps sous 768 px pour empêcher le zoom iOS.

## Elevation & Depth

Système hybride : sur fond clair, des ombres bleutées très diffuses (teintées #002B5B à 4 à 22 %) soulèvent les cartes au survol ; sur fond sombre, la profondeur vient du verre (flou d'arrière-plan 16 à 24 px, fond blanc à 5 à 10 %, filet blanc à 15 %) et d'un grain de béton posé sur la surface. Les surfaces sont plates au repos ; la lueur or (`--shadow-gold-glow`) n'apparaît qu'autour du bouton principal au survol.

### Shadow Vocabulary
- **Carte au repos** (`box-shadow: 0 4px 20px -2px rgba(0,43,91,0.08), 0 2px 6px -1px rgba(0,43,91,0.04)`): cartes de produit et de contenu sur fond clair.
- **Carte survolée** (`box-shadow: 0 24px 50px -12px rgba(0,43,91,0.22), 0 8px 24px -4px rgba(0,43,91,0.12)` avec `translateY(-5px)`): réponse au survol des cartes cliquables.
- **Lueur or** (`box-shadow: 0 0 35px -5px rgba(255,215,0,0.5)` ou `shadow-lg shadow-[#FFD700]/30`): bouton principal au survol, uniquement.
- **Lueur marine** (`box-shadow: 0 20px 40px -10px rgba(0,43,91,0.4)`): panneaux sombres flottants, menus déroulants sur fond sombre.
- **Menu déroulant** (`shadow-2xl` + filet #E2E8F0, `rounded-2xl`): sous-menus de navigation sur fond blanc.

### Named Rules
**The Blue Shadow Rule.** Aucune ombre grise neutre : toute ombre sur fond clair est teintée du marine de la marque, à moins de 25 % d'opacité.
**The Flat-At-Rest Rule.** Les surfaces sont plates au repos ; l'élévation est une réponse (survol, focus, menu ouvert), jamais un état permanent, sauf la carte au repos à 8 %.

## Shapes

Coins arrondis partout, à quatre rayons fixes : 0,5 rem pour les petites étiquettes et les champs compacts, 0,75 rem pour les contrôles (champs, boutons de navigation, icônes carrées), 1 rem pour les cartes, les gros boutons et les panneaux, 1,5 rem pour les grandes cartes vitrines, et la pilule pleine pour les chips et les puces de format. Les bordures sont fines (1 px) sur les cartes et doubles (2 px) sur les champs et les boutons contour, pour rester visibles sur le crème. Les icônes vivent dans des carrés de 2 à 3,5 rem au rayon 0,75 rem, fond marine à 10 % sur clair ou blanc à 10 % sur sombre.

Le produit lui-même échappe à la forme système : il est un volume en perspective (le bloc 3D) ou une photo détourée sur blanc, sans cadre, sans coin.

## Components

### Buttons
- **Shape:** coins de 1 rem pour les appels à l'action (`rounded-2xl`), 0,75 rem dans la navigation (`rounded-xl`).
- **Primary:** fond or plein (#FFD700), texte marine (#002B5B) en 900, 0,875 rem, 0,625 rem × 1,25 rem de remplissage, 44 px de haut minimum, icône de 1 rem à gauche. Au survol : ombre or (`shadow-xl shadow-[#FFD700]/30`), pas de changement de couleur.
- **Navy:** fond marine (#002B5B), texte blanc en 700, capitales espacées à 0,75 rem, coins 0,75 rem ; survol en marine profond (#001D3D). Pour les actions secondaires sur fond clair.
- **Outline on dark:** fond transparent, filet 2 px blanc à 25 %, texte blanc 700 ; survol : filet blanc à 60 %, fond blanc à 10 %. Pour la seconde action à côté du bouton or sur une scène sombre.
- **Ghost nav:** fond blanc à 5 %, filet blanc à 15 %, texte blanc 700 à 0,75 rem ; survol blanc à 10 %. Les liens de navigation sur la barre marine.
- **Focus:** contour or 2 px décalé de 3 px (`:focus-visible` global), coins 6 px.

### Chips
- **Style:** pilule pleine, libellé 700 à 900 en capitales, 0,6875 à 0,75 rem, approche 0,08 à 0,1 em. Sur clair : fond marine à 5 à 8 %, texte marine, filet marine à 10 % optionnel. Sur sombre : fond blanc à 10 %, filet blanc à 20 %, texte blanc à 85 %.
- **State:** la puce de format active passe en or plein avec texte marine ; les autres restent translucides.

### Cards / Containers
- **Corner Style:** 1 rem (`rounded-2xl`), 1,5 rem pour les grandes vitrines.
- **Background:** blanc sur page crème ; verre blanc à 92 % (`.glass-card-luxe`) quand la carte flotte sur une photo ; verre marine à 85 % sur scène sombre.
- **Shadow Strategy:** carte au repos, carte survolée (voir Elevation), filet or à 40 % au survol des cartes « luxe ».
- **Border:** 1 px #E2E8F0 ou ardoise 200 ; blanc à 10 à 15 % sur sombre.
- **Internal Padding:** 1,5 rem ; zone image de 14 rem de haut en tête de carte produit, le produit détouré centré sur blanc.

### Inputs / Fields
- **Style:** fond blanc (ou crème au repos pour la recherche), filet 2 px gris 300, coins 0,75 rem, 0,75 rem × 1 rem de remplissage, 44 px de haut minimum, texte marine.
- **Focus:** le filet passe à l'or (#FFD700), pas de contour supplémentaire ; le fond crème redevient blanc.
- **Error / Disabled:** erreur en rouge 600 avec fond rouge 50 ; désactivé à 75 % d'opacité avec curseur d'attente pendant un envoi.

### Navigation
- **Style:** barre marine (#002B5B à 95 %, verre) avec filet or de 1 px en bas ; logo dans un carré de verre au rayon 1 rem ; liens en capitales 700 à 0,75 rem, approche 0,05 em, coins 0,75 rem, fond blanc à 10 % quand actif ou survolé ; sélecteur FR/EN en chip or ; bouton « Espace client » en primary réduit (38 px). Sous-menus en cartes blanches 1 rem avec `shadow-2xl`.
- **Mobile:** menu hamburger en haut, barre fixe en bas en marine profond à 95 % avec cinq entrées (icône 1 rem + libellé 10 px), point or sous l'entrée active.

### Cote (signature)
L'étiquette de mesure : pilule sombre (#001D3D à 80 %, verre léger), texte or en Geist Mono 700 à 0,625 à 0,75 rem, coins 0,5 rem, posée au bout d'un trait or de 1 px le long de l'arête mesurée. Sert aussi de badge de spécification en coin de photo produit (« 10 · 12 · 15 · 20 cm »).

### Bloc 3D (signature)
Le produit en volume : trois faces CSS en millimètres (longueur, hauteur, épaisseur) habillées de textures redressées depuis une vraie photo et teintées de la couleur relevée sur chaque référence, posées sur un halo chaud de sol, vues d'une caméra légèrement au-dessus (-15°) et de trois quarts (16° à 34°). Il se morphe d'un format à l'autre en continu ; il ne saute jamais.

## Do's and Don'ts

### Do:
- **Do** montrer le produit en vraie photo ou en volume reconstruit à partir d'une vraie photo ; un pictogramme n'est jamais un produit.
- **Do** mettre chaque chiffre (prix, cote, poids, compteur) en Geist Mono, or sur sombre et marine sur clair.
- **Do** réserver l'or au bouton principal, aux données et aux surtitres ; une section n'a jamais plus d'un bouton or visible à la fois.
- **Do** passer toute photo de fond sous le voile de nuit avant d'y poser du texte blanc.
- **Do** garder 44 px de haut sur les actions et prévoir la barre basse mobile (safe-area) en bas des sections.
- **Do** piloter le mouvement en continu (lerp, fondu) et le figer complètement sous `prefers-reduced-motion`.

### Don't:
- **Don't** mettre de dégradé sur du texte ni de dégradé or sur un bouton ; les deux ont été retirés du système.
- **Don't** utiliser les images de synthèse d'usine, d'agglos ou de pavés avec filigrane ou marque étrangère ; elles ne sont pas des preuves.
- **Don't** afficher un chiffre, une norme ou un témoignage sans pièce qui l'appuie ; le produit se vend par ce qui est vrai.
- **Don't** poser une empreinte, une silhouette ou un halo dérivé du produit en fond ; une photo entière de la cour, ou rien.
- **Don't** introduire une troisième couleur de marque ; le vert WhatsApp est fonctionnel et reste sur ce canal.
- **Don't** faire avancer une animation par paliers ou par états discrets ; tout mouvement du produit est lisse image par image.
