import { Locale } from "@/lib/dictionaries";
import { ZONES } from "@/lib/zones-data";
import { HOURDIS_CATALOGUE } from "@/lib/catalogue-hourdis";
import { PAVES_CATALOGUE } from "@/lib/catalogue-paves";

interface JsonLdProps {
  lang: Locale;
}

export default function JsonLd({ lang }: JsonLdProps) {
  const isFr = lang === "fr";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://2cgc-industrie.com";

  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["LocalBusiness", "GeneralContractor"],
        "@id": `${siteUrl}/#organization`,
        "name": "2CGC - Cheickna Construction et Génie Civil",
        "alternateName": "2CGC BTP Daloa",
        "legalName": "Cheickna Construction et Génie Civil SARL Unipersonnel",
        "url": siteUrl,
        "logo": `${siteUrl}/logo-2cgc.png`,
        "image": `${siteUrl}/images/produits/photos-site/bloc-10.jpg`,
        "description": isFr
          ? "Fabricant de préfabriqués béton à Daloa, Côte d'Ivoire : agglos pleins et creux, hourdis de plancher, pavés autobloquants, livrés par camion-grue."
          : "Precast concrete manufacturer in Daloa, Côte d'Ivoire: solid and hollow blocks, floor blocks, interlocking pavers, delivered by crane truck.",
        "telephone": ["+2250707621799", "+2250707857629"],
        "email": "cheicknaconstruction@gmail.com",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Quartier Commerce, Réf. Pharmacie Appaul, BP 129",
          "addressLocality": "Daloa",
          "addressRegion": "Haut-Sassandra",
          "addressCountry": "CI"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": 6.8774,
          "longitude": -6.4502
        },
        "openingHoursSpecification": [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday"
            ],
            "opens": "07:00",
            "closes": "18:00"
          }
        ],
        "priceRange": "FCFA",
        "currenciesAccepted": "XOF",
        "paymentAccepted": "Cash, Bank Transfer, Mobile Money",
        "areaServed": [
          { "@type": "AdministrativeArea", "name": "Côte d'Ivoire" },
          { "@type": "AdministrativeArea", "name": "Haut-Sassandra" },
          ...ZONES.map((z) => ({ "@type": "City", "name": z.name })),
        ],
        "hasOfferCatalog": {
          "@type": "OfferCatalog",
          "name": isFr ? "Gamme Préfabriqués Béton 2CGC" : "2CGC Precast Concrete Products",
          "itemListElement": [
            {
              "@type": "OfferCatalog",
              "name": isFr ? "Agglos béton" : "Concrete blocks",
              "itemListElement": [
                {
                  "@type": "Product",
                  "name": "Agglo 20 Plein",
                  "image": `${siteUrl}/images/produits/page_0_img_12.jpeg`,
                  "brand": { "@type": "Brand", "name": "2CGC" },
                  "description": "Agglo plein 450x200x200 mm pour murs porteurs et fondations",
                  "offers": {
                    "@type": "Offer",
                    "price": "570",
                    "priceCurrency": "XOF",
                    "priceValidUntil": "2027-12-31"
                  }
                },
                {
                  "@type": "Product",
                  "name": "Agglo 20 Creux",
                  "image": `${siteUrl}/images/produits/page_0_img_13.jpeg`,
                  "brand": { "@type": "Brand", "name": "2CGC" },
                  "description": "Agglo creux 450x200x200 mm pour murs d'élévation",
                  "offers": {
                    "@type": "Offer",
                    "price": "470",
                    "priceCurrency": "XOF",
                    "priceValidUntil": "2027-12-31"
                  }
                },
                {
                  "@type": "Product",
                  "name": "Agglo 15 Creux",
                  "image": `${siteUrl}/images/produits/page_0_img_15.jpeg`,
                  "brand": { "@type": "Brand", "name": "2CGC" },
                  "description": "Agglo creux 450x150x200 mm, léger",
                  "offers": {
                    "@type": "Offer",
                    "price": "330",
                    "priceCurrency": "XOF",
                    "priceValidUntil": "2027-12-31"
                  }
                }
              ]
            },
            {
              "@type": "OfferCatalog",
              "name": isFr ? "Hourdis de plancher" : "Floor blocks (hourdis)",
              "itemListElement": HOURDIS_CATALOGUE.map((h) => ({
                "@type": "Product",
                "name": isFr ? h.nom : h.nomEn,
                "image": `${siteUrl}${h.image}`,
                "brand": { "@type": "Brand", "name": "2CGC" },
                "description": `${isFr ? h.description : h.descriptionEn} ${h.dimensions.replace("mm", " mm")}${h.poidsKg !== null ? `, ${h.poidsKg} kg` : ""}.`,
                "offers": {
                  "@type": "Offer",
                  "price": String(h.prix),
                  "priceCurrency": "XOF",
                  "priceValidUntil": "2027-12-31"
                }
              }))
            },
            {
              "@type": "OfferCatalog",
              "name": isFr ? "Pavés autobloquants" : "Interlocking pavers",
              "itemListElement": PAVES_CATALOGUE.map((f) => ({
                "@type": "Product",
                "name": isFr ? f.nom : f.nomEn,
                "image": `${siteUrl}${f.image}`,
                "brand": { "@type": "Brand", "name": "2CGC" },
                "description": `${isFr ? f.description : f.descriptionEn} ${f.dimensions.replace("mm", " mm")}.`,
                "offers": {
                  "@type": "AggregateOffer",
                  "lowPrice": String(f.prixNonColore),
                  "highPrice": String(f.prixColore),
                  "priceCurrency": "XOF",
                  "offerCount": f.variantes.length
                }
              }))
            }
          ]
        }
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        "url": siteUrl,
        "name": "2CGC - Cheickna Construction et Génie Civil",
        "description": isFr
          ? "Site officiel de 2CGC : préfabriqués béton, devis en ligne, calculateurs de chantier et suivi de commandes."
          : "Official 2CGC website: precast concrete, online quotes, construction calculators and order tracking.",
        "publisher": { "@id": `${siteUrl}/#organization` },
        "inLanguage": [
          { "@type": "Language", "name": "French", "alternateName": "fr" },
          { "@type": "Language", "name": "English", "alternateName": "en" }
        ]
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        "name": "2CGC - Cheickna Construction et Génie Civil",
        "url": siteUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${siteUrl}/logo-2cgc.png`,
          "width": 800,
          "height": 600
        },
        "sameAs": [
          "https://wa.me/2250707621799",
          "https://facebook.com",
          "https://tiktok.com"
        ],
        "contactPoint": [
          {
            "@type": "ContactPoint",
            "telephone": "+2250707621799",
            "contactType": "customer service",
            "areaServed": "CI",
            "availableLanguage": ["French", "English"]
          },
          {
            "@type": "ContactPoint",
            "telephone": "+2250707857629",
            "contactType": "sales",
            "areaServed": "CI",
            "availableLanguage": ["French"]
          }
        ]
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
    />
  );
}
