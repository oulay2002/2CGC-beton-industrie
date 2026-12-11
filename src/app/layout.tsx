// src/app/layout.tsx
// Layout racine minimal — sert uniquement aux routes non-traduites (connexion, dashboard privés).
// Les pages publiques (/fr/, /en/) utilisent leur propre layout dans app/[lang]/layout.tsx
// qui pose <html lang={lang}>.

import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#002B5B",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com"),
  verification: {
    google: "Qrr3mxC-Wemf3WRqx6klnx4VE093QI4iHmOdheppW9s",
  },
  title: "2CGC - Cheickna Construction et Génie Civil | Daloa",
  description:
    "Agglos, hourdis et pavés fabriqués à Daloa. Calculateurs de chantier, demande de devis en ligne et livraison en Côte d'Ivoire.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "2CGC BTP",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased bg-[#F5F5F0]`}
      >
        {children}
      </body>
    </html>
  );
}