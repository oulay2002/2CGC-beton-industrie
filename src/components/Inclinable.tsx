"use client";

// src/components/Inclinable.tsx — Une carte qui suit le pointeur.
//
// L'enveloppe ne bouge pas : c'est son contenu qui s'incline, de quelques
// degres, vers le coin que le pointeur survole, et un reflet suit la main.
// Un element qui se deplacerait lui-meme sortirait de sous le pointeur a
// son bord et tremblerait. Sans pointeur fin (tactile), rien ne s'incline.

import { useRef, type ReactNode } from "react";

interface InclinableProps {
  children: ReactNode;
  className?: string;
  /** Inclinaison maximale, en degres, atteinte au bord de la carte. */
  degres?: number;
  /** Variante d'apparition au defilement, lue par <Revelateur>. */
  reveal?: string;
}

export default function Inclinable({ children, className = "", degres = 6, reveal }: InclinableProps) {
  const enveloppe = useRef<HTMLDivElement>(null);

  const suivre = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = enveloppe.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * degres).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * degres).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100 + 50).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100 + 50).toFixed(1)}%`);
  };

  const reposer = () => {
    const el = enveloppe.current;
    if (!el) return;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
  };

  return (
    <div
      ref={enveloppe}
      onPointerMove={suivre}
      onPointerLeave={reposer}
      data-reveal={reveal}
      className={`inclinable ${className}`}
    >
      {children}
    </div>
  );
}
