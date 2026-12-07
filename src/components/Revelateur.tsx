"use client";

// src/components/Revelateur.tsx — Les apparitions au defilement, pour tout le site.
//
// Un seul observateur, monte une fois dans la mise en page : tout element
// porteur de `data-reveal` arrive quand il entre dans la fenetre, et les
// enfants d'un `data-reveal-groupe` arrivent a la suite les uns des autres.
// La page est servie entierement visible ; c'est la classe `motion-prete`,
// posee ici, qui autorise le CSS a cacher ce qui n'est pas encore entre.
// Sans script, ou si le visiteur a demande moins d'animation, rien ne
// bouge et rien ne manque.

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

const MOUVEMENT_REDUIT = "(prefers-reduced-motion: reduce)";
/** Au-dela, les retardataires d'un groupe arrivent ensemble. */
const DECALAGE_MAX = 6;

export default function Revelateur() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const racine = document.documentElement;
    if (window.matchMedia(MOUVEMENT_REDUIT).matches || !("IntersectionObserver" in window)) {
      racine.classList.remove("motion-prete");
      return;
    }

    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("est-revele");
          observateur.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const hauteurFenetre = () => window.innerHeight || document.documentElement.clientHeight;
    // Ce que cet observateur suit. Un attribut dans le DOM survivrait au
    // demontage (React remonte les effets en developpement) et le suivant
    // croirait tout deja pris en charge.
    const suivis = new Set<Element>();

    const armer = (premierPassage: boolean) => {
      document.querySelectorAll<HTMLElement>("[data-reveal-groupe]").forEach((groupe) => {
        Array.from(groupe.children).forEach((enfant, i) => {
          (enfant as HTMLElement).style.setProperty("--i", String(Math.min(i, DECALAGE_MAX)));
        });
      });

      document
        .querySelectorAll<HTMLElement>("[data-reveal]:not(.est-revele)")
        .forEach((el) => {
          if (suivis.has(el)) return;
          suivis.add(el);
          // Ce qui est deja sous les yeux du visiteur (page rechargee a
          // mi-hauteur) reste en place : le cacher pour le faire reapparaitre
          // serait un clignotement, pas une entree.
          if (premierPassage) {
            const r = el.getBoundingClientRect();
            if (r.top < hauteurFenetre() && r.bottom > 0) {
              el.classList.add("sans-transition", "est-revele");
              return;
            }
          }
          observateur.observe(el);
        });
    };

    racine.classList.add("motion-prete");
    armer(true);

    // Les pages suivantes arrivent par navigation, sans remontage de ce
    // composant : on surveille le DOM, au rythme d'une image.
    let raf = 0;
    const mutations = new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        armer(false);
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(raf);
      mutations.disconnect();
      observateur.disconnect();
      suivis.clear();
    };
  }, [pathname]);

  return null;
}
