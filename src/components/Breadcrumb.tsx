// src/components/Breadcrumb.tsx — Fil d'Ariane visuel.
//
// Chaque maillon fait au moins 44 px de haut pour le pouce, et le gris
// tient le contraste sur le fond creme (#4B5563 sur #F5F5F0 : 7:1).
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  lang?: string;
}

export default function Breadcrumb({ items, lang = "fr" }: BreadcrumbProps) {
  const isEn = lang === "en";
  return (
    <nav aria-label={isEn ? "Breadcrumb" : "Fil d’Ariane"} className="py-1 px-4 sm:px-6">
      <ol className="flex items-center gap-1 text-sm text-[#4B5563] flex-wrap max-w-7xl mx-auto">
        <li className="flex items-center">
          <Link
            href={`/${lang}`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center hover:text-[#002B5B] transition-colors motion-reduce:transition-none"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span className="sr-only">{isEn ? "Home" : "Accueil"}</span>
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-1">
            <ChevronRight className="w-3.5 h-3.5 text-[#4B5563]/50 shrink-0" aria-hidden="true" />
            {item.href ? (
              <Link
                href={item.href}
                className="inline-flex min-h-[44px] items-center px-1 hover:text-[#002B5B] transition-colors motion-reduce:transition-none font-medium"
              >
                {item.label}
              </Link>
            ) : (
              <span className="inline-flex min-h-[44px] items-center px-1 text-[#002B5B] font-semibold" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
