# 🚀 Guide de Déploiement Détaillé - EnviroJim Platform v2.1

Ce guide fournit une procédure pas à pas, ultra-précise, pour déployer l'infrastructure complète d'EnviroJim en production.

---

## 🏗️ 1. Vue d'Ensemble de l'Architecture

L'application repose sur une architecture moderne "Serverless-first" pour garantir scalabilité et coût maîtrisé :

- **Frontend & Backend (Next.js 14)** : Utilisation de l'**App Router** pour le routing et des **Server Actions** pour la logique métier, éliminant le besoin d'une API REST séparée. Le rendu est hybride (Static + Dynamic) pour maximiser la vitesse.
- **Base de Données (Supabase/PostgreSQL)** : Utilise PostgreSQL 14+ avec des extensions de sécurité comme `uuid-ossp` et `pgcrypto`. La gestion des accès est verrouillée par la **Row Level Security (RLS)**.
- **Authentification (Supabase Auth)** : Intégration native avec le middleware Next.js pour protéger les routes serveurs et clients.
- **Stockage (Supabase Storage)** : Utilisé pour les manuels machines (PDF) et les rapports techniques.
- **Intelligence Artificielle (Gemini 1.5 Flash)** : Utilisé pour l'analyse des commandes vocales et l'interprétation des diagnostics complexes via des prompts structurés.

---

## 🗄️ 2. Étape 1 : Configuration Supabase (Détaillée)

### 2.1 Procédure SQL pas à pas (Actions à faire)

Suivez ces étapes précisément pour configurer votre base de données :

**Étape A : Ouvrir l'outil Supabase**
1. Allez sur votre tableau de bord [Supabase](https://supabase.com/).
2. Dans le menu de gauche, cliquez sur l'icône **SQL Editor**.
3. Cliquez sur le bouton **"New query"** (ou le bouton **+**).

**Étape B : Créer la structure (Schema)**
1. Ouvrez ce fichier : [db/schema.sql](file:///c:/Users/noeev/.gemini/antigravity/scratch/envirojim-v2.1-final/db/schema.sql).
2. Sélectionnez TOUT le texte (`Ctrl + A`) et copiez-le (`Ctrl + C`).
3. Collez-le dans l'éditeur SQL de Supabase.
4. Cliquez sur le bouton **RUN** (en bas à droite).
   - *Message attendu : "Success. No rows returned."*

**Étape C : Injecter les données (Seed)**
1. Cliquez à nouveau sur **"New query"** pour ouvrir une page vide.
2. Ouvrez ce fichier : [db/seed.sql](file:///c:/Users/noeev/.gemini/antigravity/scratch/envirojim-v2.1-final/db/seed.sql).
3. Copiez tout le texte et collez-le dans Supabase.
4. Cliquez sur **RUN**.
   - *Message attendu : "Success. No rows returned."*

**Étape D : Vérifier l'installation**
1. Cliquez à nouveau sur **"New query"**.
2. Ouvrez ce fichier : [db/verify.sql](file:///c:/Users/noeev/.gemini/antigravity/scratch/envirojim-v2.1-final/db/verify.sql).
3. Copiez tout le texte et collez-le dans Supabase.
4. Cliquez sur **RUN**.
   - *Vérification : Le tableau de résultats doit afficher "✅ DATABASE VERIFICATION PASSED" sur la dernière ligne.*

### 2.2 Authentification & Mapping UUID
**ATTENTION :** Les données du seed utilisent des UUIDs fixes. Pour que la session soit valide, l'ID utilisateur dans Supabase Auth doit être identique à l'ID dans la table `users`.

**Procédure (Solution SQL recommandée) :**
Exécutez ceci dans le SQL Editor pour chaque utilisateur (remplacez l'ID et l'email) :
```sql
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES (
  '11111111-1111-1111-1111-111111111111', 
  'noe@envirojim.com', 
  crypt('votre-mot-de-passe', gen_salt('bf')), 
  now(), now(), now()
);
```

### 2.3 Configuration du Stockage (Storage)
1. Créez un bucket nommé **`documents`**.
2. **Configuration de la Policy RLS du Bucket :**
   - **Lecture** : `true` (Public pour lire les liens machines).
   - **Écriture** : `auth.uid() IS NOT NULL` (Seuls les techniciens connectés peuvent uploader).
   - **Suppression** : `(role = 'SUPER_ADMIN')` (Optionnel).

---

## 🔐 3. Étape 2 : Variables Vercel & Sécurité

Ajoutez ces variables précisément dans le tableau de bord Vercel :

| Variable | Importance | Note Technique |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | **CRITIQUE** | URL API de votre projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **CRITIQUE** | Clé "anon" utilisée par l'application cliente |
| `POSTGRES_URL` | **HAUTE** | URI de connexion avec `?pgbouncer=true` sur le port 6543 |
| `GEMINI_API_KEY` | **MOYENNE** | Nécessaire pour les fonctions `/diagnostics` |

---

## ✅ 4. Étape 3 : Checklist de Vérification Détaillée

Une fois déployé, suivez cette checklist pour valider l'environnement de production :

### 🛡️ Authentification (Auth)
- [ ] Accéder à `/login`.
- [ ] Se connecter avec `noe@envirojim.com`.
- [ ] Vérifier que le cookie `sb-token` est bien présent après connexion.

### 📦 Données (Database)
- [ ] **Tableau de Bord** : Les compteurs de machines et de commandes ne doivent pas être à 0.
- [ ] **Filtres** : Aller sur `/dashboard/machines` et filtrer par client. Les données doivent se mettre à jour instantanément.
- [ ] **Création** : Créer une machine test. Rafraîchir la page et vérifier la persistance.

### 📁 Fichiers (Storage)
- [ ] Aller sur une fiche machine.
- [ ] Cliquer sur "Documents" -> "Uploader".
- [ ] Vérifier que le fichier apparaît dans le bucket `documents` sur Supabase.
- [ ] Cliquer sur le lien du fichier pour vérifier qu'il est accessible.

### 🤖 Intelligence Artificielle (AI)
- [ ] Utiliser le micro sur la page de diagnostique.
- [ ] Prononcer : *"Machine M123 en alerte surchauffe moteur"*.
- [ ] Vérifier que l'IA interprète correctement la panne et propose une solution ou une pièce.

---

## 🛠️ Maintenance & Evolution

- **Migrations** : Utilisez un outil comme `db-migrate` ou appliquez manuellement les nouveaux scripts SQL.
- **Surveillance** : Vercel Analytics est configuré par défaut pour suivre les performances Core Web Vitals.
- **Backups** : Supabase réalise des snapshots quotidiens. Activez le "Point-in-time recovery" pour la production critique.
