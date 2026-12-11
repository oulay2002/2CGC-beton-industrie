import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verifySessionToken, COOKIE_NAME } from '@/lib/session';
import { getAdminClient } from '@/lib/supabase/admin';
import { LONGUEUR_MIN } from '@/lib/password';

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
const FROM_NAME = process.env.RESEND_FROM_NAME || '2CGC Commercial';

interface PayloadCreationCompte {
  nom: string;
  email: string;
  telephone?: string;
  role?: string;
  entreprise?: string;
  motDePasse?: string;
  envoyerEmail?: boolean;
}

/** Échappe les caractères actifs en HTML pour empêcher toute injection dans l'email. */
function e(valeur: unknown): string {
  return String(valeur ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function genererHTMLBienvenue(data: {
  nom: string;
  email: string;
  role: string;
  motDePasseProvisoire?: string;
}): string {
  const roleLabel: Record<string, string> = {
    client: '👤 Client',
    dirigeant: '👔 Dirigeant',
    chef_usine: '🏭 Chef d\'Usine',
    chauffeur: '🚚 Chauffeur',
  };

  const blocMotDePasse = data.motDePasseProvisoire
    ? `
          <tr>
            <td style="color:rgba(255,255,255,0.6);font-size:12px;padding:6px 0">Mot de passe provisoire</td>
            <td style="color:#FFD700;font-weight:900;font-size:16px;padding:6px 0;letter-spacing:1px">${e(data.motDePasseProvisoire)}</td>
          </tr>`
    : `
          <tr>
            <td style="color:rgba(255,255,255,0.6);font-size:12px;padding:6px 0">Mot de passe</td>
            <td style="color:rgba(255,255,255,0.85);font-size:13px;padding:6px 0">Celui que vous avez défini lors de votre inscription</td>
          </tr>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#F5F5F0;font-family:'Segoe UI',Arial,sans-serif">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,43,91,0.10)">
    
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#002B5B 0%,#003d80 100%);padding:40px;text-align:center">
      <div style="background:#FFD700;display:inline-block;padding:10px 24px;border-radius:10px;margin-bottom:20px">
        <span style="font-size:24px;font-weight:900;color:#002B5B;letter-spacing:1px">2CGC</span>
      </div>
      <div style="color:rgba(255,255,255,0.7);font-size:12px;text-transform:uppercase;letter-spacing:2px">
        Construction &amp; Génie Civil — Daloa, Côte d'Ivoire
      </div>
      <h1 style="color:white;font-size:24px;font-weight:900;margin:20px 0 0 0;">
        ✅ Votre accès est prêt !
      </h1>
    </div>

    <!-- Contenu -->
    <div style="padding:40px">
      <p style="color:#374151;font-size:16px;margin:0 0 8px 0">Bonjour <strong>${e(data.nom)}</strong>,</p>
      <p style="color:#6B7280;font-size:14px;margin:0 0 32px 0">
        Votre compte a été créé sur le portail professionnel 2CGC. Voici le récapitulatif de votre accès :
      </p>

      <!-- Badge rôle -->
      <div style="background:#F5F5F0;border-radius:12px;padding:8px 16px;display:inline-block;margin-bottom:24px">
        <span style="font-size:13px;font-weight:700;color:#002B5B">${e(roleLabel[data.role] || data.role)}</span>
      </div>

      <!-- Identifiants -->
      <div style="background:linear-gradient(135deg,#002B5B,#003d80);border-radius:16px;padding:28px;margin-bottom:28px">
        <div style="color:#FFD700;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:2px;margin-bottom:16px">
          🔐 Vos informations de connexion
        </div>
        <table style="width:100%;border-collapse:collapse">
          <tr>
            <td style="color:rgba(255,255,255,0.6);font-size:12px;padding:6px 0;width:40%">Email</td>
            <td style="color:white;font-weight:700;font-size:13px;padding:6px 0">${e(data.email)}</td>
          </tr>${blocMotDePasse}
        </table>
      </div>

      <!-- CTA -->
      <div style="text-align:center;margin-bottom:28px">
        <a href="${process.env.NEXT_PUBLIC_SITE_URL || 'https://2cgc-industrie.com'}/connexion"
           style="display:inline-block;background:linear-gradient(135deg,#FFD700,#FFA500);color:#002B5B;font-weight:900;text-decoration:none;padding:16px 40px;border-radius:12px;font-size:15px">
          🚀 Accéder au portail
        </a>
      </div>

      <div style="background:#FFF9E6;border:2px solid #FFD700;border-radius:12px;padding:16px">
        <p style="margin:0;color:#92400E;font-size:13px">
          <strong>⚠️ Sécurité :</strong> Conservez votre mot de passe en lieu sûr et ne le partagez avec personne.${
            data.motDePasseProvisoire
              ? ' Un changement de mot de passe vous sera demandé dès votre première connexion.'
              : ''
          }
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div style="height:4px;background:linear-gradient(90deg,#002B5B,#FFD700,#002B5B)"></div>
    <div style="background:#F9FAFB;padding:20px 32px;text-align:center">
      <p style="margin:0 0 6px 0;font-size:13px;color:#002B5B"><strong>CHEICKNA CONSTRUCTION &amp; GÉNIE CIVIL (2CGC SARL Unipersonnel)</strong></p>
      <p style="margin:0 0 4px 0;font-size:11px;color:#6B7280">SARL Unipersonnel au capital de 1.000.000 FCFA • RCCM : CI DAL 2013 B. 20779 • CC N° : 8104005 C</p>
      <p style="margin:0;font-size:11px;color:#9CA3AF">📍 Quartier Commerce non loin de la Pharmacie Appaul, BP 129 Daloa &nbsp;|&nbsp; 📞 Tel : +225 07 07 62 17 99 / +225 07 07 85 76 29</p>
    </div>

  </div>
</body>
</html>`;
}

export async function POST(request: NextRequest) {
  try {
    // 1. Rate Limiting anti-bruteforce (max 5 créations par minute par IP)
    const clientIp = getClientIp(request);
    const rateCheck = checkRateLimit(`register_${clientIp}`, { limit: 5, windowMs: 60 * 1000 });
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Trop de tentatives de création de compte. Veuillez patienter.' },
        { status: 429 }
      );
    }

    const body: PayloadCreationCompte = await request.json();
    const { nom, email, motDePasse, role = 'client', envoyerEmail = true } = body;

    // 2. Vérification d'élévation de privilèges : seuls les dirigeants (sans MDP provisoire) peuvent créer des comptes staff
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const session = await verifySessionToken(token);
    const isDirigeant = Boolean(session && session.role === 'dirigeant' && !session.mdp);

    if (role !== 'client' && !isDirigeant) {
      return NextResponse.json(
        { error: 'Seul un dirigeant authentifié peut créer un compte membre de l\'équipe (dirigeant, usine, chauffeur).' },
        { status: 403 }
      );
    }

    if (!nom || !email) {
      return NextResponse.json({ error: 'Paramètres manquants (nom et email requis)' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return NextResponse.json({ error: 'Adresse email invalide' }, { status: 400 });
    }

    // Quota par destinataire pour empêcher le harcèlement d'une adresse tierce
    const quotaDest = checkRateLimit(`register_to_${cleanEmail}`, { limit: 2, windowMs: 15 * 60 * 1000 });
    if (!quotaDest.success) {
      return NextResponse.json(
        { error: 'Un email de bienvenue a déjà été envoyé récemment à cette adresse.' },
        { status: 429 }
      );
    }

    // Seul un dirigeant peut inclure un mot de passe provisoire dans l'email ;
    // en auto-inscription anonyme, on vérifie que le compte existe bien en base
    // et on n'envoie jamais le mot de passe en clair.
    if (isDirigeant && motDePasse && motDePasse.length < LONGUEUR_MIN) {
      return NextResponse.json(
        { error: `Le mot de passe doit comporter au moins ${LONGUEUR_MIN} caractères` },
        { status: 400 }
      );
    }

    if (!isDirigeant) {
      const admin = getAdminClient();
      if (admin) {
        const { data: profil } = await admin
          .from('profiles')
          .select('email')
          .eq('email', cleanEmail)
          .maybeSingle();
        if (!profil) {
          return NextResponse.json({ error: 'Compte introuvable.' }, { status: 404 });
        }
      }
    }

    const rolesAutorises = ['client', 'dirigeant', 'chef_usine', 'chauffeur'];
    if (!rolesAutorises.includes(role)) {
      return NextResponse.json({ error: 'Rôle spécifié invalide' }, { status: 400 });
    }

    if (!envoyerEmail) {
      return NextResponse.json({ success: true, mode: 'sans_email' });
    }

    const motDePasseProvisoire = isDirigeant && motDePasse ? motDePasse : undefined;

    // Mode simulation si pas de clé (sans jamais journaliser le mot de passe en clair)
    if (!RESEND_API_KEY || RESEND_API_KEY === 're_VOTRE_CLE_ICI') {
      console.log(`[creer-compte] Email de bienvenue simulé pour ${cleanEmail} (rôle: ${role})`);
      return NextResponse.json({ success: true, mode: 'simulation' });
    }

    // Envoi réel via Resend
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${FROM_NAME} <${FROM_EMAIL}>`,
        to: [cleanEmail],
        subject: `✅ Votre accès au portail 2CGC est prêt — ${nom.slice(0, 80)}`,
        html: genererHTMLBienvenue({
          nom: nom.slice(0, 120),
          email: cleanEmail,
          role,
          motDePasseProvisoire,
        }),
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      return NextResponse.json({ error: 'Erreur Resend', details: err }, { status: 500 });
    }

    const data = await res.json();
    return NextResponse.json({ success: true, emailId: data.id, mode: 'reel' });

  } catch (err) {
    console.error('[creer-compte API]', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
