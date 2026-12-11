"use client";

// Estimateur de temps de chantier : une regle de trois, rien de plus.
// Les anciennes « cadences constatees » (12, 20, 15, 25 m2 par jour et par
// ouvrier) n'avaient aucune source : la cadence est maintenant saisie par le
// visiteur, qui connait son equipe. L'outil ne promet rien au nom de l'usine.

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/dictionaries";
import posthog from "posthog-js";
import { ArrowRight, Calculator } from "lucide-react";

interface TempsChantierClientProps {
  lang: Locale;
}

const nombre = (v: string) => {
  const n = parseFloat(v.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function TempsChantierClient({ lang }: TempsChantierClientProps) {
  const isEn = lang === "en";
  const t = (fr: string, en: string) => (isEn ? en : fr);

  const [surface, setSurface] = useState("");
  const [cadence, setCadence] = useState("");
  const [ouvriers, setOuvriers] = useState("2");
  const [heuresParJour, setHeuresParJour] = useState("8");

  const resultat = useMemo(() => {
    const S = nombre(surface);
    const C = nombre(cadence);
    const N = Math.max(1, Math.floor(nombre(ouvriers)));
    const H = nombre(heuresParJour);
    if (S === 0 || C === 0 || H === 0) return null;
    const joursBruts = S / (C * N);
    const jours = Math.ceil(joursBruts * 10) / 10;
    const heuresMainOeuvre = Math.round(joursBruts * N * H);
    return { jours, heuresMainOeuvre, N, parJour: C * N };
  }, [surface, cadence, ouvriers, heuresParJour]);

  const champ =
    "w-full border border-slate-200 rounded-xl px-4 py-3 text-base text-slate-800 focus:border-[#002B5B] focus:ring-2 focus:ring-[#002B5B]/10 focus:outline-none min-h-[44px]";

  return (
    <main className="min-h-screen bg-[#F5F5F0]">
      <section className="relative bg-brand-gradient text-white pt-10 sm:pt-14 pb-16 px-4 border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none" />
        <div className="max-w-4xl mx-auto relative z-10">
          <Link
            href={`/${lang}/calculateurs`}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#FFD700] hover:text-amber-300 transition-colors mb-2"
          >
            <span aria-hidden="true">←</span>
            {t("Tous les calculateurs", "All calculators")}
          </Link>

          <div className="flex items-center gap-3.5 mb-4">
            <Image
              src="/logo-2cgc.png"
              alt="Logo 2CGC"
              width={140}
              height={94}
              unoptimized
              className="h-12 w-auto object-contain filter drop-shadow-[0_2px_8px_rgba(255,215,0,0.25)]"
            />
            <div className="text-sm text-white/80">{t("Calculateur 2CGC", "2CGC calculator")}</div>
          </div>

          <h1 className="text-balance text-3xl md:text-5xl font-black text-white tracking-tight mb-4">
            {t("Estimateur de temps de chantier", "Worksite time estimator")}
          </h1>
          <p className="text-white/80 text-base md:text-lg max-w-2xl leading-relaxed text-pretty">
            {t(
              "Entrez la surface, la cadence de votre équipe et son effectif : l’outil fait la règle de trois. La cadence est la vôtre, celle que vous constatez sur vos chantiers ; l’usine n’en fixe aucune.",
              "Enter the surface, your crew’s pace and headcount: the tool does the arithmetic. The pace is yours, the one you see on your own sites; the plant sets none.",
            )}
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form className="lg:col-span-7 bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-sm" onSubmit={(e) => e.preventDefault()}>
            <h2 className="text-xl font-bold text-slate-900 mb-6 pb-4 border-b border-slate-100">
              {t("Votre chantier", "Your site")}
            </h2>

            <div className="space-y-6">
              <div>
                <label htmlFor="surface" className="block text-sm font-semibold text-slate-700 mb-2">
                  {t("Surface à réaliser (m²)", "Surface to build (m²)")}
                </label>
                <input id="surface" type="number" inputMode="decimal" min="0" step="1" value={surface} onChange={(e) => setSurface(e.target.value)} className={champ} placeholder={t("Ex. : 120", "E.g. 120")} />
                <p className="text-xs text-[#4B5563] mt-1.5">
                  {t("Mur en agglos ou surface à paver, en mètres carrés.", "Block wall or surface to pave, in square metres.")}
                </p>
              </div>

              <div>
                <label htmlFor="cadence" className="block text-sm font-semibold text-slate-700 mb-2">
                  {t("Cadence de votre équipe (m² par ouvrier et par jour)", "Your crew’s pace (m² per worker per day)")}
                </label>
                <input id="cadence" type="number" inputMode="decimal" min="0" step="0.5" value={cadence} onChange={(e) => setCadence(e.target.value)} className={champ} placeholder={t("Votre chiffre", "Your figure")} />
                <p className="text-xs text-[#4B5563] mt-1.5">
                  {t(
                    "Ce que pose un ouvrier de votre équipe dans une journée. Elle dépend du chantier, des accès et du mortier : seul vous la connaissez.",
                    "What one worker of your crew lays in a day. It depends on the site, access and mortar: only you know it.",
                  )}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="ouvriers" className="block text-sm font-semibold text-slate-700 mb-2">
                    {t("Ouvriers sur la pose", "Workers laying")}
                  </label>
                  <input id="ouvriers" type="number" inputMode="numeric" min="1" max="50" step="1" value={ouvriers} onChange={(e) => setOuvriers(e.target.value)} className={champ} />
                </div>
                <div>
                  <label htmlFor="heures" className="block text-sm font-semibold text-slate-700 mb-2">
                    {t("Heures par jour", "Hours per day")}
                  </label>
                  <input id="heures" type="number" inputMode="decimal" min="1" max="12" step="0.5" value={heuresParJour} onChange={(e) => setHeuresParJour(e.target.value)} className={champ} />
                </div>
              </div>
            </div>
          </form>

          <section className="lg:col-span-5 bg-[#002B5B] text-white rounded-2xl p-6 md:p-8 shadow-xl flex flex-col justify-between" aria-live="polite" aria-label={t("Résultat", "Result")}>
            <div>
              <h2 className="text-xl font-bold text-white mb-6 pb-4 border-b border-white/15">{t("Durée estimée", "Estimated duration")}</h2>

              {resultat ? (
                <div className="space-y-4">
                  <div className="py-5 text-center bg-white/5 rounded-2xl border border-white/10">
                    <div className="chiffre text-5xl font-black text-[#FFD700] tracking-tight">
                      {resultat.jours.toLocaleString(isEn ? "en-US" : "fr-FR")}{" "}
                      <span className="text-2xl font-bold text-white/80">{t(resultat.jours > 1 ? "jours" : "jour", resultat.jours > 1 ? "days" : "day")}</span>
                    </div>
                    <div className="chiffre text-xs text-white/70 mt-1">
                      {t(
                        `soit ${resultat.heuresMainOeuvre.toLocaleString("fr-FR")} heures de main-d’œuvre`,
                        `that is ${resultat.heuresMainOeuvre.toLocaleString("en-US")} labour hours`,
                      )}
                    </div>
                  </div>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between items-center py-2 border-b border-white/10">
                      <dt className="text-white/70">{t("Surface par jour, équipe entière", "Surface per day, whole crew")}</dt>
                      <dd className="chiffre font-semibold">{resultat.parJour.toLocaleString(isEn ? "en-US" : "fr-FR")} m²</dd>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/10">
                      <dt className="text-white/70">{t("Effectif retenu", "Headcount used")}</dt>
                      <dd className="chiffre font-semibold">{resultat.N}</dd>
                    </div>
                  </dl>
                  <p className="text-xs text-white/70 leading-relaxed text-pretty">
                    {t(
                      "Règle de trois sur vos chiffres, hors séchage, hors intempéries et hors approvisionnement. Elle n’engage pas l’usine.",
                      "Arithmetic on your figures, excluding curing, weather and supply. It does not bind the plant.",
                    )}
                  </p>
                </div>
              ) : (
                <p className="py-8 px-4 text-center text-white/75 text-sm rounded-2xl bg-white/5 border border-white/10 text-pretty">
                  {t("Renseignez la surface et la cadence de votre équipe pour obtenir une durée.", "Fill in the surface and your crew’s pace to get a duration.")}
                </p>
              )}
            </div>

            <div className="mt-8 space-y-3">
              <Link
                href={`/${lang}/calculateurs/blocs-m2`}
                className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/30 text-white py-3 rounded-xl font-bold text-sm transition-colors motion-reduce:transition-none"
              >
                <Calculator className="w-4 h-4" aria-hidden="true" />
                <span>{t("Compter les agglos pour cette surface", "Count the blocks for this surface")}</span>
              </Link>
              <Link
                href={`/${lang}/devis`}
                onClick={() => {
                  if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
                    posthog.capture("calculator_quote_started", { calculator: "worksite_time", estimated_days: resultat?.jours ?? null });
                  }
                }}
                className="w-full inline-flex min-h-[48px] items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#FFE34D] text-[#002B5B] py-3 rounded-xl font-black text-sm transition-colors motion-reduce:transition-none"
              >
                <span>{t("Composer le devis", "Build the quote")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
