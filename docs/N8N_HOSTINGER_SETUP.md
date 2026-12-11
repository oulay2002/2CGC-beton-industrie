# Guide de Déploiement : Workflow n8n & Agent IA WhatsApp 2CGC sur Hostinger

Ce guide explique étape par étape comment déployer **n8n** sur un serveur Hostinger (ou VPS / n8n Cloud), connecter l'API WhatsApp Cloud officielle de Meta et relier le tout au CRM de la plateforme 2CGC.

> **Ce que l'agent fait et ne fait pas.** Il répond avec une estimation d'après le catalogue (prix HT, transport par camion de 15 t selon la ville) et dit que l'usine confirme. Il n'émet ni proforma ni facture, ne confirme aucune commande et ne réserve rien : une demande de commande devient un prospect **à rappeler** dans le CRM, et seul l'appel d'un responsable engage l'usine. Aucune commande n'est créée automatiquement pour l'usine.
>
> **Secrets.** Les anciennes valeurs de clé et de jeton écrites dans ce dépôt public sont à considérer comme compromises : générez-en de nouvelles (32 caractères aléatoires au moins) et changez-les en même temps chez Meta, dans n8n et sur Vercel. Aucun secret ne doit figurer dans ce fichier ni dans `n8n/workflow_2cgc_whatsapp_agent.json`.

---

## 🎯 Vue d'Ensemble de la Configuration

```
[ Client WhatsApp ]
       │ (Message)
       ▼
[ Meta WhatsApp Cloud API ]
       │ (Webhook)
       ▼
[ Server Hostinger / VPS (n8n Docker) ]
       ├── 🤖 Agent IA Conversationnel (Gemini)
       └── ⚡ Relais HTTP vers 2CGC (`/api/whatsapp/n8n-relay`)
       │
       ▼
[ CRM Dirigeant 2CGC : prospect à rappeler ]
```

---

## 🚀 Étape 1 : Installation de n8n sur Hostinger (VPS Docker)

1. Connectez-vous à votre espace **Hostinger** et accédez au panneau de gestion de votre VPS.
2. Déployez **n8n via Docker Compose** avec la commande suivante sur le terminal SSH Hostinger :

```bash
mkdir -p ~/n8n && cd ~/n8n
cat << 'EOF' > docker-compose.yml
version: '3.8'

services:
  n8n:
    image: docker.n8n.io/n8nio/n8n
    restart: always
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=n8n.2cgc-industries.com
      - N8N_PORT=5678
      - N8N_PROTOCOL=https
      - NODE_ENV=production
      - WEBHOOK_URL=https://n8n.2cgc-industries.com/
      - GENERIC_TIMEZONE=Africa/Abidjan
    volumes:
      - n8n_data:/home/node/.n8n

volumes:
  n8n_data:
EOF

docker compose up -d
```

---

## ⚙️ Étape 2 : Configuration du Webhook WhatsApp Meta Developer

1. Rendez-vous sur le portal **[Meta for Developers](https://developers.facebook.com/)**.
2. Créez ou sélectionnez votre application **WhatsApp Business API**.
3. Dans la section **WhatsApp > Configuration Webhook** :
   - **URL de rappel :** `https://n8n.2cgc-industries.com/webhook/whatsapp-incoming`
   - **Jeton de vérification (Verify Token) :** une valeur aléatoire que vous générez, la même que dans le nœud Webhook de n8n.
   - **Champs d'abonnement :** Cochez `messages`.

---

## 📥 Étape 3 : Importation du Workflow n8n 2CGC

1. Ouvrez votre instance n8n dans le navigateur (`https://n8n.2cgc-industries.com`).
2. Cliquez sur **Workflows > Import from File**.
3. Sélectionnez le fichier du projet : [`n8n/workflow_2cgc_whatsapp_agent.json`](file:///c:/Users/oulay/beton-industrie/n8n/workflow_2cgc_whatsapp_agent.json).
4. Définissez les variables d'environnement dans n8n (Rubrique **Variables**) :
   - `GEMINI_API_KEY` : Votre clé API Google Gemini.
   - `WHATSAPP_PHONE_NUMBER_ID` : L'ID de numéro de téléphone Meta.
   - `WHATSAPP_META_ACCESS_TOKEN` : Le jeton d'accès permanent WhatsApp Meta.
   - `N8N_RELAY_API_KEY` : la clé partagée que vous générez (32 caractères aléatoires au moins). Le nœud « Relais API 2CGC (CRM) » la lit avec `{{ $env.N8N_RELAY_API_KEY }}`.
5. Le prompt de l'agent est composé depuis le catalogue du site (`src/lib/n8n-prompt.ts`). Après un changement de prix, relancez `node --conditions=react-server scripts/n8n-prompt.mjs` puis réimportez le fichier ; le test `tests/n8n-workflow.test.ts` vérifie qu'il est à jour.

---

## 🔐 Étape 4 : Variables d'Environnement sur la Plateforme 2CGC (Vercel / Hostinger)

Dans le fichier `.env.local` ou dans les paramètres d'environnement Vercel de l'application 2CGC :

```env
N8N_RELAY_API_KEY=<la même clé que dans n8n, jamais commitée>
```

La route refuse toute requête si la variable est absente ou fait moins de 16 caractères.

---

## 🧪 Étape 5 : Test & Validation End-to-End

1. Envoyez un message depuis n'importe quel téléphone sur le numéro officiel WhatsApp 2CGC :
   > *"Bonjour, pouvez-vous m'envoyer un devis pour 1500 briques de 15 et 300 hourdis de 15 à Daloa ?"*
2. **L'Agent IA n8n (Hostinger)** répond avec une estimation d'après le catalogue (HT, « TVA 18 % en sus »), la ligne transport de la ville et « cette estimation ne vaut pas devis : l'usine confirme ».
3. **Le Relais 2CGC API (`/api/whatsapp/n8n-relay`)** reçoit la demande :
   - Le prospect apparaît dans le **CRM Dirigeant** (`/dirigeant/crm`) avec la ligne « Demande de prix reçue sur WhatsApp (agent n8n) » ; son statut n'est pas modifié.
   - Si le client dit *"Je confirme la commande"*, l'agent répond qu'un responsable le rappelle et que rien n'est réservé ; le CRM reçoit « Demande de commande reçue, à rappeler ». Aucune commande n'est créée pour l'usine : c'est le responsable qui la saisit après l'appel.
