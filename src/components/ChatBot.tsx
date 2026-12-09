"use client";

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Bot, Lightbulb, Mail, MessageCircle, Phone, Send, X, Zap } from 'lucide-react';
import { dateCourante, delaiEntre, maintenant } from '@/lib/horodatage';
import { HOURDIS_CATALOGUE, PRIX_HOURDIS } from '@/lib/catalogue-hourdis';
import { PAVES_CATALOGUE, PRIX_PAVES } from '@/lib/catalogue-paves';

interface Message {
  id: number;
  text: string;
  sender: 'bot' | 'user';
  timestamp: Date;
}

const SUGGESTIONS = [
  "Contacter les dirigeants",
  "Quels sont vos produits ?",
  "Tarifs des agglos & pavés",
  "Télécharger Catalogue PDF",
  "Comment obtenir un devis ?",
];

// Base de connaissances : correspondance par mots-cles, sans modele de langage
// Les lignes hourdis et paves sont ecrites depuis les modules du catalogue :
// le chatbot ne peut pas dire autre chose que la page catalogue.
const fcfa = (n: number) => n.toLocaleString('fr-FR');
const cotesCm = (d: string) => d.replace(/mm$/, '').split('x').map((v) => (Number(v) / 10).toLocaleString('fr-FR')).join(' × ') + ' cm';
const LIGNES_HOURDIS = HOURDIS_CATALOGUE.map(
  (h) => `• ${h.nom}, ${cotesCm(h.dimensions)}${h.poidsKg !== null ? `, ${h.poidsKg} kg` : ''} - **${fcfa(h.prix)} FCFA**`,
).join('\n');
const LIGNES_PAVES = PAVES_CATALOGUE.map((f) => {
  const coloris = f.variantes.filter((v) => v.prix === f.prixColore).map((v) => v.coloris.toLowerCase()).join(', ');
  return `• ${f.nom}, ${cotesCm(f.dimensions)} : ${coloris} **${fcfa(f.prixColore)} FCFA**, non coloré **${fcfa(f.prixNonColore)} FCFA**`;
}).join('\n');

const CONNAISSANCES: { motsCles: string[]; reponse: string }[] = [
  {
    motsCles: ['bonjour', 'salut', 'hello', 'hi', 'coucou'],
    reponse: "Bonjour et bienvenue chez 2CGC ! Je suis votre conseiller technique et commercial à Daloa. Comment puis-je vous accompagner aujourd'hui ? Dimensions des agglos, demande de devis, disponibilité des stocks ou livraison sur votre chantier ?",
  },
  {
    motsCles: ['pdf', 'télécharger', 'telecharger', 'brochure', 'fiche technique', 'document', 'fiche'],
    reponse: "**Catalogue 2CGC (PDF) :**\n\nVous pouvez télécharger notre brochure avec les dimensions, poids et tarifs HT des agglos, hourdis et pavés :\n\n [Télécharger le catalogue PDF (8 pages)](/catalogue-produits-2cgc.pdf)\n\nBesoin d'un prix ? Utilisez notre [demande de devis en ligne](/devis).",
  },
  {
    motsCles: ['produit', 'catalogue', 'gamme', 'matériaux', 'matériau'],
    reponse: `**Notre gamme 2CGC :**\n\n• **Agglos** (260 à 570 FCFA HT/unité) - dix références mesurées à l'usine : formats 10, 12, 15 et 20, pleins, creux et double alvéoles\n• **Hourdis de plancher** (${fcfa(PRIX_HOURDIS.min)} à ${fcfa(PRIX_HOURDIS.max)} FCFA HT/unité) - 12, 15, 16 et 20 cm, types français et américain\n• **Pavés autobloquants** (${fcfa(PRIX_PAVES.nonColore)} à ${fcfa(PRIX_PAVES.colore)} FCFA HT/m²) - formes Z-7, Z-13, Z-14 et Z-6-s, colorés ou non\n\n [Consulter le catalogue en ligne](/catalogue)\n [Télécharger le catalogue PDF](/catalogue-produits-2cgc.pdf)`,
  },
  {
    motsCles: ['brique', 'briques', 'agglo', 'aggloméré', 'parpaing', 'bloc'],
    reponse: "**Nos agglos (poids et prix HT) :**\n\n• Agglo 20 plein (36 kg) - **570 FCFA**\n• Agglo 20 creux (18 kg) - **470 FCFA**\n• Agglo 15 plein (28 kg) - **460 FCFA**\n• Agglo 15 creux (16 kg) - **330 FCFA**\n• Agglo 12 plein (20 kg) - **430 FCFA**\n• Agglo 12 creux (14 kg) - **300 FCFA**\n• Agglo 10 creux (12 kg) - **260 FCFA**\n• Agglo 12 Double Alvéoles (14 kg) - **285 FCFA**\n• Agglo 15 Double Alvéoles (16 kg) - **320 FCFA**\n• Agglo 20 Double Alvéoles (20 kg) - **485 FCFA**\n\n Fabriqués à notre usine de Daloa.\n [Télécharger les fiches techniques PDF](/catalogue-produits-2cgc.pdf)",
  },
  {
    motsCles: ['hourdis', 'plancher'],
    reponse: `**Hourdis de plancher (prix HT / unité) :**\n\n${LIGNES_HOURDIS}\n\nTypes français (12 et 15 cm) et américain (16 et 20 cm), fabriqués à Daloa.\n\n [Voir les hourdis](/catalogue?cat=hourdis)\n [Demander un devis hourdis](/devis?categorie=hourdis)`,
  },
  {
    motsCles: ['pavé', 'pave', 'autobloquant', 'terrasse', 'voirie'],
    reponse: `**Pavés autobloquants (prix HT au m²) :**\n\n${LIGNES_PAVES}\n\nLe coloris se choisit dans la demande de devis.\n\n [Voir les pavés](/catalogue?cat=paves)\n [Demander un devis pavés](/devis?categorie=paves)`,
  },
  {
    motsCles: ['prix', 'tarif', 'coût', 'cout', 'combien', 'fcfa'],
    reponse: `**Tarifs 2CGC (HT) :**\n\n• Agglos : de **260 à 570 FCFA / unité**, dix références mesurées\n• Hourdis : de **${fcfa(PRIX_HOURDIS.min)} à ${fcfa(PRIX_HOURDIS.max)} FCFA / unité**\n• Pavés : **${fcfa(PRIX_PAVES.colore)} FCFA / m²** colorés, **${fcfa(PRIX_PAVES.nonColore)} FCFA / m²** non colorés\n• TVA 18 % en sus\n\n [Demander un devis en ligne](/devis)\n [Télécharger le catalogue PDF](/catalogue-produits-2cgc.pdf)`,
  },
  {
    motsCles: ['devis', 'estimation', 'calculer'],
    reponse: "**Obtenir un devis est simple et gratuit !**\n\n3 étapes :\n1. Rendez-vous sur notre [demande de devis en ligne](/devis)\n2. Sélectionnez vos produits, quantités et zone de livraison\n3. Vous recevez une estimation aux prix catalogue, puis 2CGC vous confirme le devis définitif\n\n **Alternative rapide :** Utilisez nos calculateurs gratuits :\n• [Calculateur de blocs/m²](/calculateurs/blocs-m2)\n• [Estimateur de temps de chantier](/calculateurs/temps-chantier)\n\n **Client B2B ?** Connectez-vous pour bénéficier de tarifs négociés !",
  },
  {
    motsCles: ['livraison', 'délai', 'delai', 'transport', 'camion'],
    reponse: "**Livraison sur chantier depuis l'usine de Daloa :**\n\n• Daloa et sa périphérie : **livraison offerte**\n• Issia, Vavoua, Gonaté, Bonon, Bédiala : **65 000 FCFA** par camion\n• Bouaflé, Duékoué, Guiglo, Zuénoula, Séguéla : **120 000 FCFA** par camion\n• Man, Danané, Kani, Bloléquin, Toulépleu, San Pedro : **220 000 FCFA** par camion\n• District d'Abidjan : **380 000 FCFA** par camion\n• Retrait à l'usine avec votre camion : gratuit\n\nLe délai est confirmé avec le devis.\n\n [Estimer ma livraison](/devis)",
  },
  {
    motsCles: ['fidélité', 'fidelite', 'point', 'réduction', 'reduction', 'remise'],
    reponse: "**Programme de Fidélité B2B :**\n\n **Comment ça marche :**\n• 100 FCFA achetés = 1 point fidélité\n• 1 000 points = 10 000 FCFA de réduction\n• Parrainage = 500 points bonus\n\n **Avantages clients B2B :**\n• Remise permanente de -10%\n• Livraison prioritaire\n• Réassort en 1 clic\n• Suivi personnalisé\n\n [Créer un compte professionnel](/connexion)",
  },
  {
    motsCles: ['contact', 'téléphone', 'telephone', 'email', 'adresse', 'joindre', 'dirigeant', 'dirigeants', 'dg', 'directeur', 'whatsapp', 'mail', 'appel', 'appeler', 'keita'],
    reponse: "**Coordonnées Officielles 2CGC :**\n\n• **Lignes Directes Dirigeants :**\n [Appeler : +225 07 07 62 17 99](tel:+2250707621799) (KEITA BOUBACAR - DG)\n [Appeler : +225 07 07 85 76 29](tel:+2250707857629) (Direction Commerciale)\n [Écrire sur WhatsApp](https://wa.me/2250707621799?text=Bonjour%202CGC%2C%20je%20souhaite%20obtenir%20un%20devis%20rapide)\n\n• **Email officiel :**\n [cheicknaconstruction@gmail.com](mailto:cheicknaconstruction@gmail.com?subject=Demande%20d%27information%202CGC%20Daloa)\n\n• **Adresse Siège & Usine :** Quartier Commerce non loin de la Pharmacie Appaul, BP 129 Daloa\n• **Statut :** SARL Unipersonnel • Capital 1.000.000 FCFA • RCCM : CI DAL 2013 B. 20779 • CC N° : 8104005 C\n• **Banque :** BSIC Daloa — RIB : CI154 08521 029041500015 04\n• **Horaires :** Lun-Sam : 7h-18h",
  },

  {
    motsCles: ['paiement', 'payer', 'facture', 'modalité', 'rib', 'banque', 'bsic'],
    reponse: "**Modalités de paiement & Coordonnées Bancaires :**\n\n• **Banque Officielle :** BSIC Daloa (Banque Sahélo-Saharienne)\n• **RIB / Compte Bancaire :** `CI154 08521 029041500015 04`\n• **Ordre pour chèques :** 2CGC SARL\n• **Régime fiscal :** REEL SIMPLIFIE Centre des impôts de Daloa 2 (CC N° 8104005 C)\n• **Acompte standard :** 50% à la commande + solde avant déchargement\n\nLe devis définitif est établi par 2CGC après votre demande en ligne.",
  },

  {
    motsCles: ['qualité', 'norme', 'certification', 'iso'],
    reponse: "**Notre fabrication :**\n\n• **Presse vibrante** - dosage constant du ciment et des agrégats\n• **Séchage en usine** avant livraison\n• **Fiches techniques** sur demande pour chaque référence\n\n **Traçabilité :**\n• Bordereau officiel à chaque livraison\n\n Usine implantée à Daloa depuis 2013 (RCCM CI DAL 2013 B. 20779)",
  },
  {
    motsCles: ['merci', 'thanks', 'super', 'parfait', 'génial'],
    reponse: "Avec plaisir ! N'hésitez pas si vous avez d'autres questions. Je suis disponible 24h/24 pour vous aider.\n\n **Bonne journée et bon chantier !**",
  },
  {
    motsCles: ['au revoir', 'bye', 'à bientôt'],
    reponse: "À bientôt ! N'oubliez pas : pour tout devis urgent, appelez-nous au +225 07 07 62 17 99.\n\n **2CGC - Votre partenaire de confiance !**",
  },
];

function trouverReponse(message: string): string {
  const messageLower = message.toLowerCase();
  
  for (const connaissance of CONNAISSANCES) {
    const correspond = connaissance.motsCles.some(mot => messageLower.includes(mot));
    if (correspond) {
      return connaissance.reponse;
    }
  }
  
  return "Je n'ai pas bien compris votre question. Voici ce que je peux vous aider à faire :\n\n• Renseignements sur nos **produits** (agglos, pavés, bordures)\n• Informations sur les **tarifs**\n• Détails sur la **livraison**\n• Création d'un **devis**\n• **Programme de fidélité**\n\n Posez-moi une question plus précise ou consultez notre [catalogue](/catalogue) !";
}

function formaterTexte(texte: string): string {
  if (!texte) return '';

  // 1. Échappement strict des caractères HTML dangereux pour neutraliser les injections XSS
  const escaped = texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  // 2. Transformation sécurisée du Markdown en HTML (en interdisant les schémas javascript: et data:)
  return escaped
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.*?)\]\((.*?)\)/g, (_match, label, url) => {
      const cleanUrl = url.trim();
      if (/^(javascript|data|vbscript):/i.test(cleanUrl)) {
        return label; // Rejeter l'URL malveillante
      }
      return `<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer" class="text-[#FFD700] underline font-bold hover:text-yellow-300">${label}</a>`;
    })
    .replace(/\n/g, '<br/>');
}

export default function ChatBot() {
  const pathname = usePathname();

  // Le conseiller (BetoBot) ne s'affiche que sur la page d'accueil (/, /fr, /en).
  // Le `return null` qui se trouvait ICI, AVANT les hooks ci-dessous, etait un
  // bug : les hooks de React doivent etre appeles dans le meme ordre a chaque
  // rendu. A la premiere navigation depuis l'accueil vers une autre page, le
  // composant passait de 8 hooks a 0 et React levait « Rendered fewer hooks
  // than expected », ecran blanc a la cle. La sortie anticipee est donc
  // deplacee APRES les hooks, juste avant le rendu.
  const isHomePage = pathname === '/' || pathname === '/fr' || pathname === '/en';

  const [isOpen, setIsOpen] = useState(false);
  const [showDirigeantsPanel, setShowDirigeantsPanel] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: "Bonjour ! Bienvenue au service commercial et technique de **2CGC (Cheickna Construction & Génie Civil)** à Daloa.\n\nPosez-moi votre question sur nos matériaux, nos délais de livraison ou **échangez en direct avec la Direction** via les touches d'appel et WhatsApp ci-dessus.",
      sender: 'bot',
      timestamp: dateCourante(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const envoyerMessage = (texte: string) => {
    if (!texte.trim()) return;

    const userMessage: Message = {
      id: maintenant(),
      text: texte,
      sender: 'user',
      timestamp: dateCourante(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Court délai avant reponse, pour un echange plus naturel
    setTimeout(() => {
      const reponse = trouverReponse(texte);
      const botMessage: Message = {
        id: maintenant() + 1,
        text: reponse,
        sender: 'bot',
        timestamp: dateCourante(),
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, delaiEntre(800, 1500));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    envoyerMessage(inputValue);
  };

  // Sortie anticipée placée après tous les hooks : leur nombre et leur ordre
  // restent identiques quelle que soit la page.
  if (!isHomePage) return null;

  return (
    <>
      {/* Bouton flottant */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="hidden md:block fixed bottom-6 right-6 z-40 group focus:outline-none"
        aria-label="Ouvrir le support client 2CGC"
      >
        {/* Pulse glow luxueux */}
        <span className="absolute inset-0 rounded-full bg-[#FFD700] opacity-25 animate-ping"></span>
        
        {/* Bouton principal avec Tête de Robot Animée */}
        <div className="relative w-14 h-14 md:w-16 md:h-16 bg-[#002B5B] rounded-2xl shadow-2xl flex items-center justify-center border-2 border-[#FFD700] group-hover:scale-105 transition-all duration-300 p-1.5 overflow-hidden animate-robot-pulse">
          {/* Tête de Robot SVG Stylisée & Animée */}
          <svg className="w-10 h-10 md:w-11 md:h-11" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Antenne avec signal radio */}
            <line x1="24" y1="9" x2="24" y2="4" stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="24" cy="3" r="2.5" fill="#FFD700" className="animate-pulse" />
            <path d="M19 3C19 3 21 1 24 1C27 1 29 3 29 3" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />

            {/* Oreilles écouteurs BTP */}
            <rect x="5" y="18" width="4" height="12" rx="2" fill="#FFD700" />
            <rect x="39" y="18" width="4" height="12" rx="2" fill="#FFD700" />

            {/* Tête principale */}
            <rect x="8" y="9" width="32" height="30" rx="8" fill="#001D3D" stroke="#FFD700" strokeWidth="2" />

            {/* Écran des yeux */}
            <rect x="12" y="15" width="24" height="13" rx="4" fill="#002B5B" stroke="#004080" strokeWidth="1" />

            {/* Yeux lumineux animés (clignement automatique) */}
            <g className="animate-robot-blink">
              <circle cx="18" cy="21.5" r="3" fill="#00E5FF" />
              <circle cx="18" cy="20.5" r="1" fill="#FFFFFF" />
              <circle cx="30" cy="21.5" r="3" fill="#00E5FF" />
              <circle cx="30" cy="20.5" r="1" fill="#FFFFFF" />
            </g>

            {/* Sourire technologique / Grille micro */}
            <line x1="18" y1="33" x2="30" y2="33" stroke="#FFD700" strokeWidth="2" strokeLinecap="round" />
            <line x1="21" y1="31" x2="21" y2="35" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <line x1="24" y1="31" x2="24" y2="35" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <line x1="27" y1="31" x2="27" y2="35" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          </svg>
          <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
        </div>

        {/* Bulle d'invite discrète desktop */}
        {!isOpen && (
          <div className="hidden lg:flex items-center gap-2 absolute right-full top-1/2 -translate-y-1/2 mr-3 bg-[#002B5B] text-white px-3.5 py-2 rounded-xl shadow-xl border border-white/15 text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
            <span className="font-bold text-[#FFD700]">Assistant 2CGC</span>
            <span className="text-white/70">· Réponses automatiques</span>
          </div>
        )}

        {/* Une pastille « 1 » s'affichait ici au chargement, alors qu'aucun
            message n'attendait : un compteur code en dur, destine a provoquer
            le clic. On ne fabrique pas une urgence qui n'existe pas. */}
      </button>

     {/* Fenêtre de chat */}
{isOpen && (
  <div className="fixed bottom-20 md:bottom-24 right-2 left-2 sm:left-auto sm:right-6 z-50 w-auto sm:w-[410px] h-[520px] max-h-[calc(100vh-6rem)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 animate-[fadeInUp_0.3s_ease-out]">
    <style>{`
      @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `}</style>

    {/* Header */}
    <div className="bg-[#002B5B] text-white p-3.5 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="w-11 h-11 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center p-1 shadow-lg border border-[#FFD700]/50 overflow-hidden flex-shrink-0">
            <svg className="w-8 h-8" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <line x1="24" y1="9" x2="24" y2="4" stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="24" cy="3" r="2.5" fill="#FFD700" className="animate-pulse" />
              <rect x="5" y="18" width="4" height="12" rx="2" fill="#FFD700" />
              <rect x="39" y="18" width="4" height="12" rx="2" fill="#FFD700" />
              <rect x="8" y="9" width="32" height="30" rx="8" fill="#001D3D" stroke="#FFD700" strokeWidth="2" />
              <rect x="12" y="15" width="24" height="13" rx="4" fill="#002B5B" />
              <g className="animate-robot-blink">
                <circle cx="18" cy="21.5" r="3" fill="#00E5FF" />
                <circle cx="18" cy="20.5" r="1" fill="#FFFFFF" />
                <circle cx="30" cy="21.5" r="3" fill="#00E5FF" />
                <circle cx="30" cy="20.5" r="1" fill="#FFFFFF" />
              </g>
              <line x1="18" y1="33" x2="30" y2="33" stroke="#FFD700" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-[#002B5B] animate-pulse"></span>
        </div>
        <div>
          <div className="font-bold text-base flex items-center gap-2">
            <span>Assistant 2CGC</span>
            <span className="text-[10px] bg-[#FFD700] text-[#002B5B] px-1.5 py-0.5 rounded-full font-black">2CGC</span>
          </div>
          <div className="text-[11px] text-white/70 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
            Usine Daloa • En direct
          </div>
        </div>
      </div>
      <button
        onClick={() => setIsOpen(false)}
        className="w-8 h-8 hover:bg-white/10 rounded-full flex items-center justify-center transition-colors text-white/80 hover:text-white font-bold"
        aria-label="Fermer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>

    {/* Barre de boutons d'action rapide : WhatsApp, Appel, Mail aux Dirigeants */}
    <div className="bg-[#001f42] text-white px-3 py-2 border-b border-white/10 flex-shrink-0">
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] text-[#FFD700] font-black uppercase tracking-wider flex items-center gap-1">
          <Zap className="w-3 h-3 animate-pulse" /> Direction 2CGC :
        </div>
        <button
          type="button"
          onClick={() => setShowDirigeantsPanel(!showDirigeantsPanel)}
          className="text-[10px] text-white/70 hover:text-[#FFD700] underline font-semibold flex items-center gap-1 transition-colors"
        >
          <span>{showDirigeantsPanel ? '▲ Masquer' : '▼ Détails dirigeants'}</span>
        </button>
      </div>

      {/* 3 boutons principaux : WhatsApp, Appel, Mail */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* WhatsApp */}
        <a
          href="https://wa.me/2250707621799?text=Bonjour%202CGC%2C%20je%20souhaite%20obtenir%20un%20devis%20rapide"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1 bg-[#25D366] hover:bg-[#20bd5a] text-white py-1.5 px-2 rounded-xl font-bold text-xs transition-all shadow-sm hover:scale-[1.02] active:scale-95"
          title="Écrire sur WhatsApp à 2CGC"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </a>

        {/* Appel */}
        <a
          href="tel:+2250707621799"
          className="flex items-center justify-center gap-1 bg-[#FFD700] hover:bg-yellow-400 text-[#002B5B] py-1.5 px-2 rounded-xl font-black text-xs transition-all shadow-sm hover:scale-[1.02] active:scale-95"
          title="Appeler directement le DG (+225 07 07 62 17 99)"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Appeler</span>
        </a>

        {/* Mail */}
        <a
          href="mailto:cheicknaconstruction@gmail.com?subject=Demande%20devis%20ou%20information%202CGC%20Daloa"
          className="flex items-center justify-center gap-1 bg-white/15 hover:bg-white/25 text-white py-1.5 px-2 rounded-xl font-bold text-xs transition-all hover:scale-[1.02] active:scale-95"
          title="Envoyer un email officiel à 2CGC (cheicknaconstruction@gmail.com)"

        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email</span>
        </a>
      </div>


      {/* Panneau déroulant de sélection des 2 dirigeants */}
      {showDirigeantsPanel && (
        <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5 text-xs">
          {/* Dirigeant 1 - DG */}
          <div className="bg-white/10 hover:bg-white/15 rounded-xl p-2 flex items-center justify-between gap-2 transition-colors">
            <div className="min-w-0">
              <div className="font-black text-[#FFD700] text-xs truncate">KEITA BOUBACAR (DG)</div>
              <div className="text-[10px] text-white/80 font-mono">07 07 62 17 99</div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <a
                href="https://wa.me/2250707621799?text=Bonjour%20M.%20KEITA%20BOUBACAR%20(DG)%2C%20je%20vous%20contacte%20depuis%20le%20site%202CGC"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 bg-[#25D366] hover:bg-emerald-500 rounded-xl text-[10px] font-bold text-white transition-colors flex items-center gap-0.5"
                title="WhatsApp DG"
              >
                <MessageCircle className="w-3 h-3" />WA
              </a>
              <a
                href="tel:+2250707621799"
                className="px-2 py-1 bg-[#FFD700] hover:bg-yellow-400 rounded-xl text-[10px] font-black text-[#002B5B] transition-colors flex items-center gap-0.5"
                title="Appeler DG"
              >
                <Phone className="w-3 h-3" />Appel
              </a>
            </div>
          </div>

          {/* Dirigeant 2 */}
          <div className="bg-white/10 hover:bg-white/15 rounded-xl p-2 flex items-center justify-between gap-2 transition-colors">
            <div className="min-w-0">
              <div className="font-black text-white text-xs truncate">Keita Dambou (Direction)</div>
              <div className="text-[10px] text-white/80 font-mono">07 07 85 76 29</div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <a
                href="https://wa.me/2250707857629?text=Bonjour%20M.%20Keita%20Dambou%2C%20je%20vous%20contacte%20depuis%20le%20site%202CGC"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 bg-[#25D366] hover:bg-emerald-500 rounded-xl text-[10px] font-bold text-white transition-colors flex items-center gap-0.5"
                title="WhatsApp Keita Dambou"
              >
                <MessageCircle className="w-3 h-3" />WA
              </a>
              <a
                href="tel:+2250707857629"
                className="px-2 py-1 bg-[#FFD700] hover:bg-yellow-400 rounded-xl text-[10px] font-black text-[#002B5B] transition-colors flex items-center gap-0.5"
                title="Appeler Keita Dambou"
              >
                <Phone className="w-3 h-3" />Appel
              </a>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Messages */}
    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.sender === 'bot' && (
                  <div className="w-8 h-8 bg-[#FFD700] rounded-full flex items-center justify-center mr-2 flex-shrink-0">
                    <Bot className="w-4 h-4 text-[#002B5B]" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                    message.sender === 'user'
                      ? 'bg-[#002B5B] text-white rounded-br-sm'
                      : 'bg-white text-gray-800 rounded-bl-sm border border-gray-200'
                  }`}
                >
                  <div
                    className="text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: formaterTexte(message.text) }}
                  />
                  <div className={`text-[10px] mt-1 ${message.sender === 'user' ? 'text-white/60' : 'text-gray-400'}`}>
                    {message.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {/* Indicateur de frappe */}
            {isTyping && (
              <div className="flex justify-start">
                <div className="w-8 h-8 bg-[#FFD700] rounded-full flex items-center justify-center mr-2 flex-shrink-0">
                  <Bot className="w-4 h-4 text-[#002B5B]" />
                </div>
                <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm border border-gray-200">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div className="px-4 py-2 bg-white border-t border-gray-100">
              <div className="text-xs text-gray-500 mb-2 font-bold flex items-center gap-1.5"><Lightbulb className="w-3.5 h-3.5" />Questions fréquentes :</div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => envoyerMessage(suggestion)}
                    className="text-xs bg-[#F5F5F0] hover:bg-[#FFD700] hover:text-[#002B5B] text-[#002B5B] px-3 py-2 rounded-full border border-gray-200 transition-colors min-h-[36px]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-200 flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Posez votre question..."
              className="flex-1 border-2 border-gray-300 rounded-full px-4 py-3 text-sm focus:border-[#FFD700] focus:outline-none min-h-[44px]"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="w-12 h-12 bg-[#002B5B] hover:bg-[#003d80] disabled:bg-gray-300 text-white rounded-full flex items-center justify-center transition-colors flex-shrink-0"
              aria-label="Envoyer"
            >
              <Send className="w-4 h-4 text-[#FFD700]" />
            </button>
          </form>

          {/* Footer */}
          <div className="bg-gray-50 px-4 py-2 text-center border-t border-gray-100">
            <div className="text-[10px] text-gray-400">
              BetoBot • 2CGC CHEICKNA Daloa © 2026
            </div>
          </div>
        </div>
      )}
    </>
  );
}