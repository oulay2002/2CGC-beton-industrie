"""Les textures des agglos en volume de la page d'accueil.

Tout part d'une seule photo reelle, bloc-11.jpg (cour de Daloa, agglo 20
double alveoles vu de trois quarts). Les quatre coins de chacune de ses trois
faces visibles, releves a la main, sont ramenes en rectangle par une
homographie : c'est la matiere. Elle habille ensuite tous les formats du
catalogue :

- la face longue et le bout servent tels quels a tous les formats ;
- le dessus du double alveoles est le vrai ;
- le dessus du plein est la face longue, qui n'a pas de trou ;
- le dessus du creux est dessine : trois alveoles sur un rang, aux cotes du
  format, percees dans la meme matiere, avec l'interieur releve sur les
  vraies alveoles.

Les textures sont ramenees a une clarte commune : la teinte propre a chaque
reference (catalogue-agglos.ts) est posee par le CSS en multipliant la
texture par sa couleur.

Sortie : public/images/produits-detoures/faces/agglo-*.webp et une planche
de controle dans le dossier de travail passe en argument.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "public/images/produits/photos-site/bloc-11.jpg"
CIBLE = RACINE / "public/images/produits-detoures/faces"

# Pixels par millimetre dans les textures.
PX_MM = 2
LONGUEUR = 450
HAUTEUR = 200
# Epaisseurs des agglos creux du catalogue, en millimetres.
EPAISSEURS_CREUX = (100, 120, 150, 200)
# Parois d'un creux : en bout et entre les alveoles, et le long des faces.
PAROI_BOUT = 30
PAROI_FACE = 26
# Clarte moyenne visee (0-255) : le CSS multiplie par la teinte du format,
# la texture doit donc rester claire.
CLARTE = 212

# Coins releves sur bloc-11.jpg (x, y). N est le coin le plus proche de
# l'objectif, L le coin gauche du dessus, B et R les deux coins du fond.
L, N, R, B = (402, 312), (632, 432), (948, 192), (690, 154)
N_BAS, R_BAS, L_BAS = (632, 666), (940, 262), (445, 548)
#
# L'ordre des coins suit la facon dont le CSS pose chaque face sur le bloc :
# la face avant telle qu'on la regarde ; le dessus avec son bord avant en
# haut de l'image, puisque la face tourne autour de cette arete ; le petit
# cote gauche avec le bord avant a gauche de l'image, pour la meme raison.
FACES = {
    "avant": ([N, R, R_BAS, N_BAS], (LONGUEUR * PX_MM, HAUTEUR * PX_MM)),
    "dessus-double": ([N, R, B, L], (LONGUEUR * PX_MM, 200 * PX_MM)),
    "bout": ([N, L, L_BAS, N_BAS], (200 * PX_MM, HAUTEUR * PX_MM)),
}
MARGE = 0.02


def redresser(img, coins, taille):
    larg, haut = taille
    cible = [(0, 0), (larg, 0), (larg, haut), (0, haut)]
    A, b = [], []
    for (x, y), (u, v) in zip(cible, coins):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    coef = np.linalg.solve(np.array(A, float), np.array(b, float))
    face = img.transform(taille, Image.PERSPECTIVE, coef, Image.BICUBIC)
    # Les coins sont releves a quelques pixels pres : on rogne une fine marge
    # pour ne jamais emporter un brin d'herbe ou un bout de sol.
    mx, my = round(larg * MARGE), round(haut * MARGE)
    face = face.crop((mx, my, larg - mx, haut - my)).resize(taille, Image.LANCZOS)
    return aplanir(face)


def aplanir(face, fenetre=0.25, gain=(0.82, 1.25)):
    """Ramene l'exposition a plat le long de la face.

    Sur la photo, le bout eloigne du bloc est surexpose et le petit cote
    s'assombrit vers le fond : c'est la prise de vue, pas le beton. On
    divise chaque colonne par sa clarte moyenne, lissee sur un quart de la
    largeur pour garder le grain et les alveoles, et on borne la correction.
    """
    a = np.asarray(face).astype(float)
    lum = a.mean(axis=2).mean(axis=0)
    n = max(3, int(len(lum) * fenetre) | 1)
    noyau = np.ones(n) / n
    lisse = np.convolve(np.pad(lum, n // 2, mode="edge"), noyau, mode="valid")
    facteur = np.clip(lum.mean() / lisse, *gain)
    a = np.clip(a * facteur[None, :, None], 0, 255)
    return Image.fromarray(a.astype(np.uint8))


def eclaircir(face, clarte=CLARTE, contraste=1.0):
    """Ramene la clarte moyenne de la matiere a une valeur commune, et
    retire sa couleur propre : c'est le CSS qui pose la teinte du format.
    `contraste` creuse les ecarts autour de la moyenne : les alveoles de la
    photo, prises a contre-jour, ressortaient pales une fois eclaircies."""
    a = np.asarray(face).astype(float)
    a = a.mean() + (a - a.mean()) * contraste
    gris = a.mean(axis=2, keepdims=True)
    # On garde un peu de la couleur reelle (taches, grains), pas sa dominante.
    a = gris + (a - gris) * 0.5
    # On eclaircit sans ecreter : si les hautes lumieres y passaient, on
    # perdrait le grain. Le gain est borne par le 98e centile.
    gain = min(clarte / max(1.0, float(a.mean())), 250 / max(1.0, float(np.percentile(a, 98))))
    a = a * gain
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def interieur_alveole(dessus):
    """La couleur des vraies alveoles, relevee au centre de l'une d'elles."""
    a = np.asarray(dessus).astype(float)
    h, w = a.shape[:2]
    # La deuxieme alveole du premier rang, loin des bords.
    zone = a[int(h * 0.18):int(h * 0.38), int(w * 0.42):int(w * 0.56)]
    return tuple(int(v) for v in zone.reshape(-1, 3).mean(axis=0))


def grain(taille, force=14, graine=7):
    rng = np.random.default_rng(graine)
    bruit = rng.normal(0, force, (taille[1], taille[0], 1))
    return bruit


def dessus_creux(matiere, epaisseur, interieur):
    """Le dessus d'un creux : trois alveoles sur un rang, percees dans la
    matiere de la face longue, aux cotes du format. L'arete d'une alveole
    de parpaing n'est jamais nette : le masque est deforme par un bruit
    lent avant d'etre tranche."""
    larg, haut = LONGUEUR * PX_MM, epaisseur * PX_MM
    base = matiere.resize((larg, haut), Image.LANCZOS)
    a = np.asarray(base).astype(float)

    # Le fond de l'alveole : la couleur relevee sur les vraies, plus sombre
    # vers l'arriere, et grenue.
    f = np.ones((haut, larg, 3)) * np.array(interieur, float)
    y = np.linspace(0, 1, haut)[:, None, None]
    f = f * (0.72 + 0.3 * y) + grain((larg, haut), 9, 3)

    masque = Image.new("L", (larg, haut), 0)
    d = ImageDraw.Draw(masque)
    long_alv = (LONGUEUR - 4 * PAROI_BOUT) / 3
    larg_alv = epaisseur - 2 * PAROI_FACE
    rayon = min(long_alv, larg_alv) * 0.16 * PX_MM
    for i in range(3):
        x0 = (PAROI_BOUT + i * (long_alv + PAROI_BOUT)) * PX_MM
        y0 = PAROI_FACE * PX_MM
        d.rounded_rectangle(
            [x0, y0, x0 + long_alv * PX_MM, y0 + larg_alv * PX_MM], radius=rayon, fill=255,
        )
    doux = np.asarray(masque.filter(ImageFilter.GaussianBlur(4))).astype(float) / 255
    rng = np.random.default_rng(11)
    lent = rng.normal(0, 1, (haut // 6 + 1, larg // 6 + 1))
    lent = np.asarray(
        Image.fromarray(np.clip(lent * 40 + 128, 0, 255).astype(np.uint8))
        .resize((larg, haut), Image.BICUBIC)
        .filter(ImageFilter.GaussianBlur(3))
    ).astype(float)
    lent = (lent - 128) / 40
    m = (doux + lent * 0.16 > 0.5).astype(float)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9))).astype(float) / 255
    m = m[:, :, None]

    # Une ombre portee sur la paroi du fond, et un liseret clair sur l'arete
    # avant, la ou la presse a lisse le beton.
    ombre = np.asarray(Image.fromarray((m[:, :, 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
    decal = np.roll(ombre, 6, axis=0)
    f = f * (1 - 0.22 * decal[:, :, None])
    a = a * (1 - m) + f * m
    liseret = np.clip(ombre - m[:, :, 0], 0, 1)[:, :, None]
    a = a + liseret * 14
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def main():
    travail = Path(sys.argv[1]) if len(sys.argv) > 1 else CIBLE
    img = Image.open(SOURCE).convert("RGB")
    CIBLE.mkdir(parents=True, exist_ok=True)
    for ancien in CIBLE.glob("agglo-*.webp"):
        ancien.unlink()

    brutes = {nom: redresser(img, coins, taille) for nom, (coins, taille) in FACES.items()}
    sorties = {
        nom: eclaircir(face, contraste=1.45 if nom == "dessus-double" else 1.0)
        for nom, face in brutes.items()
    }
    interieur = interieur_alveole(sorties["dessus-double"])
    # Le plein n'a pas de trou : son dessus est la face longue.
    sorties["dessus-plein"] = sorties["avant"].copy()
    for ep in EPAISSEURS_CREUX:
        sorties[f"dessus-creux-{ep}"] = dessus_creux(sorties["avant"], ep, interieur)

    for nom, face in sorties.items():
        face.save(CIBLE / f"agglo-{nom}.webp", "WEBP", quality=80, method=6)
        moy = np.asarray(face).reshape(-1, 3).mean(axis=0)
        print(f"{nom:18} {face.size[0]}x{face.size[1]}  clarte {moy.mean():.0f}  "
              f"{(CIBLE / f'agglo-{nom}.webp').stat().st_size // 1024} Ko")

    # Planche de controle.
    noms = list(sorties)
    larg = max(f.size[0] for f in sorties.values())
    haut = sum(f.size[1] + 12 for f in sorties.values())
    planche = Image.new("RGB", (larg + 420, haut), (20, 20, 20))
    y = 0
    for nom in noms:
        planche.paste(sorties[nom], (0, y))
        ImageDraw.Draw(planche).text((larg + 12, y + 6), nom, fill=(255, 215, 0))
        y += sorties[nom].size[1] + 12
    planche.save(travail / "planche-faces.png")
    print("interieur des alveoles :", "#%02x%02x%02x" % interieur)


if __name__ == "__main__":
    main()
