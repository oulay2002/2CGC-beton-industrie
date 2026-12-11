"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Scale, Truck, X } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";

const TAUX_TVA = 0.18;

export interface FicheProduitCatalogue {
  id: string;
  famille: "agglos" | "hourdis" | "paves";
  nom: string;
  description: string;
  image: string;
  cotes: string;
  poidsKg: number | null;
  parM2: number | null;
  prixHT: number;
  prixHTAlt?: number; // ex. pavé non coloré
  unite: "unité" | "m²";
  devisHref: string;
}

interface ModalApercuProduitProps {
  produit: FicheProduitCatalogue;
  lang: Locale;
  onClose: () => void;
}

export function ModalApercuProduit({ produit, lang, onClose }: ModalApercuProduitProps) {
  const isFr = lang === "fr";
  const presets = produit.unite === "m²" ? [25, 50, 100, 250] : [200, 500, 1000, 2500];
  const [quantite, setQuantite] = useState<number>(presets[1]);
  const [colore, setColore] = useState<boolean>(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const prixUnitaire =
    produit.famille === "paves" && !colore && produit.prixHTAlt !== undefined
      ? produit.prixHTAlt
      : produit.prixHT;

  const q = Math.max(1, Math.round(quantite || 1));
  const totalHT = q * prixUnitaire;
  const totalTTC = Math.round(totalHT * (1 + TAUX_TVA));
  const poidsTonnes = produit.poidsKg ? (q * produit.poidsKg) / 1000 : null;
  const camions15t = poidsTonnes ? Math.max(1, Math.ceil(poidsTonnes / 15)) : null;

  const fmt = (n: number) => n.toLocaleString(isFr ? "fr-FR" : "en-US");
  const devisAvecQte =
    produit.famille === "paves"
      ? `/${lang}/devis?categorie=paves`
      : `/${lang}/devis?produit=${encodeURIComponent(produit.id)}&quantite=${q}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07162B]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-produit-titre"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-white shadow-2xl">
        {/* Bandeau supérieur sombre */}
        <div className="grain relative flex items-center justify-between gap-4 bg-[#07162B] px-6 py-5 text-white">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#FFD700]">
              {produit.cotes}
              {produit.poidsKg ? ` · ${produit.poidsKg} kg` : ""}
            </span>
            <h2 id="modal-produit-titre" className="mt-1 text-xl font-black sm:text-2xl">
              {produit.nom}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? "Fermer l'aperçu" : "Close preview"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-5">
          {/* Photo + fiche */}
          <div className="sm:col-span-2 flex flex-col gap-3">
            <div className="flex h-48 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <img
                src={produit.image}
                alt={produit.nom}
                className={
                  produit.famille === "paves"
                    ? "h-full w-full rounded-xl object-cover"
                    : "h-full w-full object-contain"
                }
              />
            </div>
            <p className="text-xs leading-relaxed text-[#4B5563]">{produit.description}</p>
            {produit.parM2 && (
              <div className="rounded-xl bg-[#F5F5F0] px-3 py-2 font-mono text-xs text-[#002B5B]">
                ≈ <strong>{produit.parM2}</strong> {isFr ? "unités / m² de mur" : "units / m² of wall"}
              </div>
            )}
          </div>

          {/* Simulateur express */}
          <div className="sm:col-span-3 flex flex-col justify-between rounded-2xl border border-[#002B5B]/15 bg-[#F5F5F0] p-4 sm:p-5">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#002B5B]">
                {isFr ? "Simulateur express chantier" : "Quick site estimator"}
              </p>

              {produit.famille === "paves" && produit.prixHTAlt !== undefined && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setColore(true)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                      colore
                        ? "bg-[#002B5B] text-white"
                        : "border border-slate-200 bg-white text-[#4B5563]"
                    }`}
                  >
                    {isFr ? "Coloré" : "Coloured"} ({fmt(produit.prixHT)} FCFA)
                  </button>
                  <button
                    type="button"
                    onClick={() => setColore(false)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                      !colore
                        ? "bg-[#002B5B] text-white"
                        : "border border-slate-200 bg-white text-[#4B5563]"
                    }`}
                  >
                    {isFr ? "Non coloré" : "Uncoloured"} ({fmt(produit.prixHTAlt)} FCFA)
                  </button>
                </div>
              )}

              <div className="mt-3">
                <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">
                  {produit.unite === "m²"
                    ? isFr
                      ? "Surface souhaitée (m²)"
                      : "Target area (m²)"
                    : isFr
                      ? "Quantité souhaitée (unités)"
                      : "Target quantity (units)"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={quantite}
                  onChange={(e) => setQuantite(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base font-bold text-[#002B5B] focus:border-[#002B5B] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {presets.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setQuantite(val)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition-colors ${
                        q === val
                          ? "bg-[#FFD700] text-[#002B5B]"
                          : "border border-slate-200 bg-white text-[#002B5B] hover:border-[#002B5B]"
                      }`}
                    >
                      {fmt(val)} {produit.unite === "m²" ? "m²" : ""}
                    </button>
                  ))}
                </div>
              </div>

              {/* Récapitulatif chiffré */}
              <div className="mt-4 rounded-xl bg-[#001D3D] p-4 text-white">
                <div className="flex items-center justify-between text-xs text-white/70">
                  <span>{isFr ? "Total HT catalogue" : "Catalogue excl. VAT"}</span>
                  <span className="font-mono font-bold text-white">{fmt(totalHT)} FCFA</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between border-t border-white/15 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
                    {isFr ? "Estimé TTC (TVA 18 %)" : "Est. incl. 18% VAT"}
                  </span>
                  <span className="font-mono text-xl font-black text-[#FFD700]">
                    {fmt(totalTTC)} FCFA
                  </span>
                </div>
                {poidsTonnes !== null && camions15t !== null && (
                  <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2 font-mono text-[11px] text-white/75">
                    <Truck className="h-3.5 w-3.5 text-[#FFD700]" />
                    <span>
                      {poidsTonnes.toLocaleString(isFr ? "fr-FR" : "en-US", {
                        maximumFractionDigits: 1,
                      })}{" "}
                      t · {camions15t} {isFr ? "camion(s) 15 t" : "15 t truck(s)"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <Link
              href={devisAvecQte}
              className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-shadow hover:shadow-lg hover:shadow-[#FFD700]/30"
            >
              <span>{isFr ? "Envoyer vers le devis" : "Send to quote"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BarreComparateurProps {
  selection: FicheProduitCatalogue[];
  lang: Locale;
  onRetirer: (id: string) => void;
  onVider: () => void;
  onOuvrir: () => void;
}

export function BarreComparateur({
  selection,
  lang,
  onRetirer,
  onVider,
  onOuvrir,
}: BarreComparateurProps) {
  if (selection.length === 0) return null;
  const isFr = lang === "fr";

  return (
    <div className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-3xl md:bottom-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFD700]/35 bg-[#001D3D]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#FFD700]">
            <Scale className="h-4 w-4" />
            <span>{selection.length}/3</span>
          </span>
          {selection.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold"
            >
              <span className="max-w-[130px] truncate">{p.nom}</span>
              <button
                type="button"
                onClick={() => onRetirer(p.id)}
                aria-label={`${isFr ? "Retirer" : "Remove"} ${p.nom}`}
                className="text-white/60 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onVider}
            className="rounded-xl px-3 py-2 text-xs font-bold text-white/70 hover:text-white"
          >
            {isFr ? "Vider" : "Clear"}
          </button>
          <button
            type="button"
            disabled={selection.length < 2}
            onClick={onOuvrir}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD700] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#002B5B] transition-opacity disabled:opacity-45"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{isFr ? "Comparer" : "Compare"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ModalComparateurProps {
  selection: FicheProduitCatalogue[];
  lang: Locale;
  onClose: () => void;
}

export function ModalComparateur({ selection, lang, onClose }: ModalComparateurProps) {
  const isFr = lang === "fr";
  const fmt = (n: number) => n.toLocaleString(isFr ? "fr-FR" : "en-US");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07162B]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-comparateur-titre"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-white shadow-2xl">
        <div className="grain flex items-center justify-between bg-[#07162B] px-6 py-5 text-white">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-[#FFD700]" />
            <h2 id="modal-comparateur-titre" className="text-lg font-black sm:text-xl">
              {isFr ? "Comparateur technique 2CGC" : "2CGC Technical Comparator"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? "Fermer le comparateur" : "Close comparator"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-x-auto p-6">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-3 pr-4 font-mono text-xs uppercase tracking-wider text-[#4B5563]">
                  {isFr ? "Critère" : "Spec"}
                </th>
                {selection.map((p) => (
                  <th key={p.id} className="min-w-[180px] px-3 py-3 align-bottom">
                    <div className="mb-2 flex h-24 items-center justify-center rounded-xl bg-slate-50 p-2">
                      <img src={p.image} alt={p.nom} className="h-full w-auto object-contain" />
                    </div>
                    <div className="font-black text-[#002B5B]">{p.nom}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Cotes" : "Dimensions"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 font-mono font-semibold text-[#002B5B]">
                    {p.cotes}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Poids unitaire" : "Unit weight"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 font-mono text-[#002B5B]">
                    {p.poidsKg !== null ? `${p.poidsKg} kg` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Unités / m²" : "Units / m²"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 font-mono text-[#002B5B]">
                    {p.parM2 !== null ? `≈ ${p.parM2}` : "—"}
                  </td>
                ))}
              </tr>
              <tr className="bg-[#F5F5F0]/70">
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Prix HT" : "Price excl. VAT"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 font-mono text-base font-black text-[#002B5B]">
                    {fmt(p.prixHT)} FCFA / {p.unite}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Prix TTC (18 %)" : "Price incl. VAT"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 font-mono font-semibold text-[#4B5563]">
                    {fmt(Math.round(p.prixHT * (1 + TAUX_TVA)))} FCFA
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 text-xs font-bold uppercase text-[#4B5563]">
                  {isFr ? "Usage" : "Use"}
                </td>
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-3 text-xs leading-relaxed text-[#4B5563]">
                    {p.description}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4" />
                {selection.map((p) => (
                  <td key={p.id} className="px-3 py-4">
                    <Link
                      href={p.devisHref}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#002B5B] px-3 py-2 text-xs font-black uppercase tracking-wider text-white hover:bg-[#003D80]"
                    >
                      <span>{isFr ? "Devis" : "Quote"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
