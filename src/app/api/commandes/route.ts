// src/app/api/commandes/route.ts — Persistance serveur des commandes.
//
// Remplace les upserts Supabase qui etaient emis depuis le navigateur dans
// commandes-store.ts. L'autorisation repose sur le cookie de session verifie.

import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase/admin';
import { verifySessionToken, COOKIE_NAME } from '@/lib/session';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { Commande } from '@/lib/commandes-store';

const STATUTS = ['nouvelle', 'preparation', 'en_cours', 'livree', 'annulee'];
const STATUTS_PROD = ['a_preparer', 'en_cours', 'prete', 'terminee'];

function texte(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/**
 * POST /api/commandes — enregistre un lot de commandes (upsert) et leurs articles.
 *
 * Autorisation : toute session valide. Un client ne peut pousser que des
 * commandes qui lui sont rattachees.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`commandes_${ip}`, { limit: 30, windowMs: 60 * 1000 }).success) {
    return NextResponse.json({ error: 'Trop de requetes.' }, { status: 429 });
  }

  const session = await verifySessionToken(req.cookies.get(COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (session.mdp) {
    return NextResponse.json({ error: 'Changement de mot de passe requis avant tout acces.' }, { status: 403 });
  }

  let body: { commandes?: Commande[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Corps de requete invalide.' }, { status: 400 });
  }

  const commandes = Array.isArray(body.commandes) ? body.commandes : [];
  if (commandes.length === 0) {
    return NextResponse.json({ error: 'Aucune commande fournie.' }, { status: 400 });
  }
  if (commandes.length > 200) {
    return NextResponse.json({ error: 'Lot trop volumineux (max 200).' }, { status: 400 });
  }

  // Un client ne peut pas ecrire les commandes d'un tiers.
  if (session.role === 'client') {
    const intrus = commandes.find(
      (c) => (c.client?.email ?? '').toLowerCase() !== session.email.toLowerCase()
    );
    if (intrus) {
      return NextResponse.json(
        { error: 'Ecriture non autorisee sur une commande d un autre client.' },
        { status: 403 }
      );
    }
  }

  const admin = getAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: 'Persistance indisponible : SUPABASE_SERVICE_ROLE_KEY non configuree.' },
      { status: 503 }
    );
  }

  const ids = commandes.map((c) => texte(c.id, 40)).filter(Boolean);
  if (ids.length === 0) {
    return NextResponse.json({ error: 'Identifiant de commande requis.' }, { status: 400 });
  }

  // Cloisonnement strict par role :
  // - Un client ne peut QUE creer une nouvelle commande (jamais ecraser un ID
  //   existant, meme le sien, ni falsifier le statut, le chauffeur ou le total).
  // - Un chauffeur ne peut QUE mettre a jour le statut de livraison, la date
  //   effective et la signature d'une commande qui lui est deja affectee.
  if (session.role === 'client') {
    const { data: existantes, error: errExist } = await admin
      .from('commandes')
      .select('id')
      .in('id', ids);

    if (errExist) {
      console.error('[api/commandes] verification id client', errExist.message);
      return NextResponse.json({ error: 'Echec de l enregistrement des commandes.' }, { status: 500 });
    }
    if (existantes && existantes.length > 0) {
      return NextResponse.json(
        { error: 'Modification interdite : une commande avec cet identifiant existe deja.' },
        { status: 409 }
      );
    }

    const lignesClient = [];
    for (const c of commandes) {
      const id = texte(c.id, 40);
      if (!id) continue;
      if (!Array.isArray(c.articles) || c.articles.length === 0) {
        return NextResponse.json({ error: 'Une commande doit contenir au moins un article.' }, { status: 400 });
      }
      let totalHT = 0;
      for (const a of c.articles.slice(0, 100)) {
        const q = Math.round(Number(a.quantite));
        const p = Number(a.prix);
        if (!Number.isFinite(q) || q <= 0 || q > 1_000_000 || !Number.isFinite(p) || p <= 0 || p > 10_000_000) {
          return NextResponse.json({ error: 'Quantite ou prix article invalide.' }, { status: 400 });
        }
        totalHT += q * p;
      }
      const totalTTC = Math.round(totalHT * 1.18);

      lignesClient.push({
        id,
        date: new Date().toISOString().split('T')[0],
        statut: 'nouvelle',
        statut_production: 'a_preparer',
        total: totalTTC,
        client_nom: texte(c.client?.nom) || session.nom || '',
        client_entreprise: texte(c.client?.entreprise),
        client_email: session.email.toLowerCase(),
        client_telephone: texte(c.client?.telephone, 40),
        client_adresse: texte(c.client?.adresse, 400),
        chauffeur: null,
        chauffeur_email: null,
        signature: null,
        date_livraison_effective: null,
      });
    }

    const { error: errIns } = await admin.from('commandes').insert(lignesClient);
    if (errIns) {
      console.error('[api/commandes] insert client', errIns.message);
      return NextResponse.json({ error: 'Echec de l enregistrement des commandes.' }, { status: 500 });
    }

    for (const cmd of commandes) {
      const id = texte(cmd.id, 40);
      if (!id || !Array.isArray(cmd.articles) || cmd.articles.length === 0) continue;
      const { error: errArt } = await admin.from('commande_articles').insert(
        cmd.articles.slice(0, 100).map((a) => ({
          commande_id: id,
          produit_id: texte(a.produitId, 40) || null,
          nom: texte(a.nom),
          quantite: Math.round(Number(a.quantite)),
          prix: Number(a.prix),
        }))
      );
      if (errArt) console.error('[api/commandes] articles client', id, errArt.message);
    }

    return NextResponse.json({ success: true, enregistrees: lignesClient.length });
  }

  if (session.role === 'chauffeur') {
    const { data: existantes, error: errExist } = await admin
      .from('commandes')
      .select('id, chauffeur, chauffeur_email')
      .in('id', ids);

    if (errExist) {
      console.error('[api/commandes] verification chauffeur', errExist.message);
      return NextResponse.json({ error: 'Echec de la mise a jour.' }, { status: 500 });
    }

    const parId = new Map((existantes ?? []).map((e) => [e.id, e]));
    const emailChauffeur = session.email.toLowerCase();
    let maj = 0;

    for (const c of commandes) {
      const id = texte(c.id, 40);
      const existante = parId.get(id);
      if (!existante) {
        return NextResponse.json({ error: 'Commande introuvable.' }, { status: 404 });
      }
      const affectee =
        (existante.chauffeur_email ?? '').toLowerCase() === emailChauffeur ||
        (!existante.chauffeur_email && existante.chauffeur === session.nom);
      if (!affectee) {
        return NextResponse.json({ error: 'Livraison non affectee a ce chauffeur.' }, { status: 403 });
      }

      const statutAutorise = c.statut === 'en_cours' || c.statut === 'livree' ? c.statut : undefined;
      const champs: Record<string, unknown> = {};
      if (statutAutorise) champs.statut = statutAutorise;
      if (typeof c.signature === 'string' && c.signature.startsWith('data:image/') && c.signature.length <= 400_000) {
        champs.signature = c.signature;
      }
      if (typeof c.dateLivraisonEffective === 'string' && c.dateLivraisonEffective.length <= 40) {
        champs.date_livraison_effective = c.dateLivraisonEffective;
      }
      if (Object.keys(champs).length === 0) continue;

      const { error: errUpd } = await admin.from('commandes').update(champs).eq('id', id);
      if (errUpd) {
        console.error('[api/commandes] update chauffeur', id, errUpd.message);
        return NextResponse.json({ error: 'Echec de la mise a jour.' }, { status: 500 });
      }
      maj += 1;
    }

    return NextResponse.json({ success: true, enregistrees: maj });
  }

  // Dirigeant et chef_usine : gestion complete du carnet de commandes.
  const lignes = commandes
    .filter((c) => texte(c.id))
    .map((c) => ({
      id: texte(c.id, 40),
      date: texte(c.date, 40),
      statut: STATUTS.includes(c.statut) ? c.statut : 'nouvelle',
      statut_production: STATUTS_PROD.includes(c.statutProduction) ? c.statutProduction : 'a_preparer',
      total: Number(c.total) || 0,
      client_nom: texte(c.client?.nom),
      client_entreprise: texte(c.client?.entreprise),
      client_email: texte(c.client?.email).toLowerCase(),
      client_telephone: texte(c.client?.telephone, 40),
      client_adresse: texte(c.client?.adresse, 400),
      chauffeur: texte(c.chauffeur) || null,
      chauffeur_email: texte(c.chauffeurEmail, 160).toLowerCase() || null,
      signature: c.signature ?? null,
      date_livraison_effective: c.dateLivraisonEffective || null,
    }));

  const { error: errCmd } = await admin.from('commandes').upsert(lignes, { onConflict: 'id' });
  if (errCmd) {
    console.error('[api/commandes] upsert', errCmd.message);
    return NextResponse.json({ error: 'Echec de l enregistrement des commandes.' }, { status: 500 });
  }

  // Articles : remplacement integral par commande (une commande fait autorite
  // sur sa propre liste d'articles).
  for (const cmd of commandes) {
    const id = texte(cmd.id, 40);
    if (!id || !Array.isArray(cmd.articles) || cmd.articles.length === 0) continue;

    await admin.from('commande_articles').delete().eq('commande_id', id);
    const { error: errArt } = await admin.from('commande_articles').insert(
      cmd.articles.slice(0, 100).map((a) => ({
        commande_id: id,
        produit_id: texte(a.produitId, 40) || null,
        nom: texte(a.nom),
        quantite: Number(a.quantite) || 0,
        prix: Number(a.prix) || 0,
      }))
    );
    if (errArt) console.error('[api/commandes] articles', id, errArt.message);
  }

  return NextResponse.json({ success: true, enregistrees: lignes.length });
}

/**
 * GET /api/commandes — liste les commandes visibles par la session courante.
 * Un client ne recoit que les siennes ; l'equipe recoit tout.
 */
export async function GET(req: NextRequest) {
  const session = await verifySessionToken(req.cookies.get(COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }
  if (session.mdp) {
    return NextResponse.json({ error: 'Changement de mot de passe requis avant tout acces.' }, { status: 403 });
  }

  const admin = getAdminClient();
  if (!admin) {
    return NextResponse.json({ error: 'Persistance indisponible.' }, { status: 503 });
  }

  let requete = admin.from('commandes').select('*').order('date', { ascending: false });
  if (session.role === 'client') {
    requete = requete.eq('client_email', session.email.toLowerCase());
  }

  const { data: cmds, error } = await requete;
  if (error) {
    console.error('[api/commandes] select', error.message);
    return NextResponse.json({ error: 'Echec de la lecture des commandes.' }, { status: 500 });
  }

  const ids = (cmds ?? []).map((c) => c.id);
  const articlesParCommande = new Map<
    string,
    { produitId?: string; nom: string; quantite: number; prix: number }[]
  >();

  if (ids.length > 0) {
    const { data: arts } = await admin
      .from('commande_articles')
      .select('commande_id, produit_id, nom, quantite, prix')
      .in('commande_id', ids);

    for (const a of arts ?? []) {
      const liste = articlesParCommande.get(a.commande_id) ?? [];
      liste.push({
        produitId: a.produit_id ?? undefined,
        nom: a.nom,
        quantite: a.quantite,
        prix: Number(a.prix),
      });
      articlesParCommande.set(a.commande_id, liste);
    }
  }

  const commandes: Commande[] = (cmds ?? []).map((c) => ({
    id: c.id,
    date: c.date,
    statut: c.statut,
    statutProduction: c.statut_production,
    total: Number(c.total),
    client: {
      nom: c.client_nom,
      entreprise: c.client_entreprise,
      email: c.client_email,
      telephone: c.client_telephone,
      adresse: c.client_adresse,
    },
    chauffeur: c.chauffeur,
    chauffeurEmail: c.chauffeur_email ?? null,
    signature: c.signature,
    dateLivraisonEffective: c.date_livraison_effective,
    articles: articlesParCommande.get(c.id) ?? [],
  }));

  return NextResponse.json({ commandes });
}
