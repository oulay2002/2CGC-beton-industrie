import type { Metadata } from "next";
import { ViewTransition } from "react";
import { AuthProvider } from "@/lib/auth-context";
import ChatBot from "@/components/ChatBot";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import AnalyticsScripts from "@/components/Analytics";
import PwaRegister from "@/components/PwaRegister";
import MobileBottomNav from "@/components/MobileBottomNav";
import SyncLang from "@/components/SyncLang";
import JsonLd from "@/components/JsonLd";
import ReviewPrompt from "@/components/ReviewPrompt";
import Revelateur from "@/components/Revelateur";
import ConsentBanner from "@/components/ConsentBanner";
import ScrollProgress from "@/components/ScrollProgress";
import { locales, type Locale, getDictionary, hasLocale } from "@/lib/dictionaries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  const dict = await getDictionary(locale);
  const isFr = locale === "fr";

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com";
  const ogTitle = isFr
    ? "2CGC Cheickna Construction | Préfabriqués Béton & Génie Civil Daloa"
    : "2CGC Cheickna Construction | Precast Concrete & Civil Engineering Daloa";
  const ogDesc = isFr
    ? "Fabricant d'agglos pleins et creux, hourdis de plancher et pavés autobloquants à Daloa (Côte d'Ivoire). Devis en ligne, calculateurs de chantier, livraison par camion-grue."
    : "Manufacturer of solid and hollow blocks, floor blocks and interlocking pavers in Daloa (Côte d'Ivoire). Online quote, site calculators, crane-truck delivery.";

  return {
    title: {
      default: dict.meta.title,
      template: "%s | 2CGC BTP Daloa",
    },
    description: dict.meta.description,
    keywords: isFr
      ? [
          "2cgc industrie",
          "2cgc-industrie.com",
          "2CGC Cheickna Construction",
          "préfabriqués béton Daloa",
          "centrale à béton Daloa",
          "briques agglos Côte d'Ivoire",
          "brique 20 creuse Daloa",
          "brique 15 pleine Daloa",
          "hourdis plancher béton CI",
          "pavés autobloquants prix Daloa",
          "matériaux de construction Haut-Sassandra",
          "achat brique béton Côte d'Ivoire",
          "devis béton en ligne Daloa",
          "fournisseur béton BTP Côte d'Ivoire",
          "usine fabrication briques Daloa",
          "livraison camion grue chantier Daloa",
          "bordures de trottoir béton CI",
        ]
      : [
          "2cgc industrie",
          "2cgc-industrie.com",
          "2CGC Cheickna Construction",
          "precast concrete Ivory Coast",
          "concrete batching plant Daloa",
          "concrete blocks Daloa",
          "hollow block 20 Daloa",
          "solid block 15 Daloa",
          "floor blocks concrete Ivory Coast",
          "interlocking pavers Daloa",
          "building materials Haut-Sassandra",
          "construction quote Daloa",
          "concrete supplier Ivory Coast",
          "truck crane delivery Daloa",
        ],
    authors: [{ name: "2CGC - Cheickna Construction et Génie Civil", url: siteUrl }],
    creator: "2CGC - Cheickna Construction et Génie Civil",
    publisher: "2CGC Industrie",
    category: "construction",
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: `/${locale}`,
      languages: {
        fr: "/fr",
        en: "/en",
        "x-default": "/fr",
      },
    },
    openGraph: {
      type: "website",
      locale: isFr ? "fr_CI" : "en_US",
      alternateLocale: isFr ? ["en_US"] : ["fr_CI"],
      url: `${siteUrl}/${locale}`,
      title: ogTitle,
      description: ogDesc,
      siteName: "2CGC - Cheickna Construction & Génie Civil",
      emails: ["cheicknaconstruction@gmail.com", "directeur@2cgc-industrie.com"],
      phoneNumbers: ["+225 07 07 62 17 99", "+225 07 07 85 76 29"],
      countryName: "Côte d'Ivoire",
      images: [
        {
          url: "/logo-2cgc.png",
          width: 800,
          height: 600,
          alt: "Logo officiel 2CGC - Cheickna Construction et Génie Civil Daloa",
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDesc,
      images: ["/logo-2cgc.png"],
    },
    verification: {
      google: "Qrr3mxC-Wemf3WRqx6klnx4VE093QI4iHmOdheppW9s",
    },
    other: {
      "geo.region": "CI-13",
      "geo.placename": "Daloa, Haut-Sassandra, Côte d'Ivoire",
      "geo.position": "6.8774;-6.4502",
      "ICBM": "6.8774, -6.4502",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = (hasLocale(lang) ? lang : "fr") as Locale;
  const dict = await getDictionary(locale);

  return (
    <AuthProvider>
      <JsonLd lang={locale} />
      <SyncLang lang={locale} />
      <ScrollProgress />
      {/* Premier element focalisable de la page : au clavier, un Tab puis
          Entree saute la barre de navigation et ses menus. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-[#FFD700] focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-[#07162B] focus:outline-none focus:ring-4 focus:ring-[#07162B]/30"
      >
        {locale === "en" ? "Skip to content" : "Aller au contenu"}
      </a>
      <Navigation lang={locale} dict={dict.nav} entrepriseLinks={dict.entrepriseLinks} />
      <Revelateur />
      <div id="contenu" tabIndex={-1} className="pt-20 pb-16 md:pb-0 min-h-screen flex flex-col justify-between outline-none">
        {/* D'une page a l'autre, le contenu se fond ; la barre de navigation
            et le pied de page, eux, ne bougent pas. */}
        <ViewTransition default="vt-page">
          <div>{children}</div>
        </ViewTransition>
        <Footer lang={locale} dict={dict.footer} />
      </div>
      <ChatBot />
      <ReviewPrompt delayMs={45000} />
      <ConsentBanner lang={locale} />
      <MobileBottomNav />
      <PwaRegister />
      <AnalyticsScripts />
    </AuthProvider>
  );
}
