"""Redresse les trois faces visibles d'un agglo photographie de trois quarts.

La photo bloc-11.jpg (cour de Daloa, agglo 20 double alveoles) montre le
dessus, la face longue et le petit cote. Les quatre coins de chaque face,
releves a la main sur une grille, sont ramenes en rectangle par une
homographie : ces rectangles habillent les blocs en 3D du mur de la page
d'accueil, dont la geometrie reste celle du catalogue.

Sortie : public/images/produits-detoures/faces/agglo-27-{avant,dessus,bout}-{0,1,2}.webp
— trois nuances de clarte par face, car deux blocs sortis de la meme presse
n'ont jamais tout a fait la meme teinte, et un mur uniforme se verrait. Les
nuances sont cuites dans les fichiers plutot qu'appliquees par un filtre CSS :
un filtre par face coutait des images entieres au defilement. Plus une
planche de controle dans le dossier de travail passe en argument.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / "public/images/produits/photos-site/bloc-11.jpg"
CIBLE = RACINE / "public/images/produits-detoures/faces"

# Les trois nuances d'un meme beton, en facteur de clarte.
NUANCES = (0.96, 1.0, 1.04)

# Coins releves sur bloc-11.jpg (x, y), dans l'ordre haut-gauche, haut-droit,
# bas-droit, bas-gauche du rectangle redresse.
# N est le coin le plus proche de l'objectif, L le coin gauche du dessus,
# B et R les deux coins du fond. Verifie sur une superposition (overlay.png).
L, N, R, B = (402, 312), (632, 432), (948, 192), (690, 154)
N_BAS, R_BAS, L_BAS = (632, 666), (940, 262), (445, 548)
#
# L'ordre des coins suit la facon dont le CSS pose chaque face sur le bloc :
# la face avant telle qu'on la regarde ; le dessus avec son bord avant en
# haut de l'image, puisque la face tourne autour de cette arete ; le petit
# cote gauche avec le bord avant a gauche de l'image, pour la meme raison.
FACES = {
    # face longue : 450 x 200 mm
    "avant": ([N, R, R_BAS, N_BAS], (900, 400)),
    # dessus : x le long du bloc, y de l'avant vers l'arriere
    "dessus": ([N, R, B, L], (900, 400)),
    # petit cote gauche : x de l'avant vers l'arriere
    "bout": ([N, L, L_BAS, N_BAS], (400, 400)),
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


def main():
    travail = Path(sys.argv[1]) if len(sys.argv) > 1 else CIBLE
    img = Image.open(SOURCE).convert("RGB")
    CIBLE.mkdir(parents=True, exist_ok=True)
    sorties = {}
    for nom, (coins, taille) in FACES.items():
        face = redresser(img, coins, taille)
        for k, facteur in enumerate(NUANCES):
            nuance = face if facteur == 1 else ImageEnhance.Brightness(face).enhance(facteur)
            nuance.save(CIBLE / f"agglo-27-{nom}-{k}.webp", "WEBP", quality=82, method=6)
        sorties[nom] = face
        moy = np.asarray(face).reshape(-1, 3).mean(axis=0)
        print(nom, taille, "teinte moyenne #%02x%02x%02x" % tuple(int(c) for c in moy))

    # Planche de controle : les trois faces cote a cote.
    planche = Image.new("RGB", (900 + 20 + 400, 400 + 20 + 400), (20, 20, 20))
    planche.paste(sorties["avant"], (0, 0))
    planche.paste(sorties["bout"], (920, 0))
    planche.paste(sorties["dessus"], (0, 420))
    planche.save(travail / "planche-faces.png")
    for f in CIBLE.glob("agglo-27-*.webp"):
        print(f.name, f.stat().st_size // 1024, "Ko")


if __name__ == "__main__":
    main()
