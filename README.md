# Preuves de préparation des commandes Glovo

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase · Vercel · PWA

## Avant tout : quel code scanner ?

La documentation publique montre deux identifiants différents :

- le **code de commande** (exemple de l'API partenaire : `wxfr-2440-rtbs`) ;
- un **code de retrait à 3 chiffres** donné au livreur.

Un code à 3 chiffres revient forcément au bout d'un certain temps et bloquerait des commandes
comme « doublons ». L'application exige donc 4 caractères minimum.

À vérifier sur 5 à 10 vrais tickets du restaurant :

1. Y a-t-il un QR code ou un code-barres imprimé ? Que contient-il ?
2. Ce contenu est-il unique par commande ?
3. S'il n'y a aucun code imprimé, la saisie manuelle du code de commande reste disponible.

Caractères acceptés : lettres, chiffres, `# _ . / -` (4 à 64). Les espaces sont retirés et les
lettres mises en majuscules. Un QR contenant une adresse web avec `?`, `:` ou `=` sera refusé :
il faudra alors adapter `src/lib/utils/order-code.ts` et la contrainte SQL.

## 1. Supabase

1. Créer un projet sur supabase.com.
2. SQL Editor : coller et exécuter `supabase/migrations/0001_init.sql` (crée tables, RLS et bucket privé `order-proofs`).
3. Authentication → Providers : **désactiver les inscriptions publiques** (« Allow new users to sign up »).
4. Créer le premier administrateur : Authentication → Users → Add user (cocher la confirmation automatique), puis :

```sql
update public.profiles
set role = 'admin', is_active = true, full_name = 'Votre nom'
where id = (select id from auth.users where email = 'vous@exemple.com');
```

Les autres comptes se créent ensuite dans l'application (Utilisateurs).

## 2. En local

```bash
npm install
cp .env.example .env.local   # remplir les 3 clés Supabase
npm run typecheck && npm test && npm run build
npm run dev
```

Conserver le `package-lock.json` créé par `npm install` et le mettre sur GitHub.

La caméra exige HTTPS (ou `localhost`) : tester sur téléphone avec l'URL Vercel.

## 3. GitHub et Vercel

1. Créer un dépôt GitHub **privé** et y pousser le projet.
2. Vercel → Add New Project → importer le dépôt.
3. Variables d'environnement : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` (secrète), et au besoin celles de `.env.example`.
4. Deploy, puis ouvrir l'URL sur le téléphone et « Ajouter à l'écran d'accueil ».

Logo : remplacer `public/logo.svg` et les images de `public/icons/`.

## Sécurité : choix retenus

- Aucun client ne peut écrire en base : tout passe par les routes serveur.
- Un compte est inactif tant qu'un administrateur ne l'a pas activé.
- Les preuves ne peuvent pas être supprimées par l'application ; la date vient de la base.
- La correction (admin) conserve l'ancienne photo et écrit dans `audit_logs`.
- Photos dans un bucket privé, servies par URL signée de 60 secondes.
- Un administrateur du projet Supabase (accès SQL) garde le contrôle total : limiter cet accès.

## Limites de cette version

- Pas d'enregistrement hors connexion : la photo reste à l'écran pour réessayer, mais elle est
  perdue si la page est fermée.
- Si la caméra intégrée échoue, l'appareil photo du téléphone est proposé ; certains appareils
  permettent alors de choisir une ancienne image de la galerie.
- Aucune purge automatique des photos : surveiller le quota de stockage, et fixer une durée de
  conservation conforme à la loi sur les données personnelles (au Maroc, loi 09-08).
- La date et l'heure sont stockées ensemble dans `created_at` et affichées séparément.

## Recette avant mise en production (Android et iOS)

- [ ] Connexion préparateur et administrateur
- [ ] Scan d'un QR code, d'un code-barres, saisie manuelle
- [ ] Caméra refusée : message compréhensible
- [ ] Photo, aperçu, reprise, validation
- [ ] Fichier présent dans `order-proofs/AAAA/MM/` et associé au bon code
- [ ] Même code une 2e fois : bloqué
- [ ] Mode avion au moment de valider : erreur, puis « Réessayer » sans doublon
- [ ] Recherche, filtres, consultation, téléchargement
- [ ] Correction admin et ancienne photo consultable
- [ ] Préparateur : pas d'accès à `/admin` ; compte désactivé : accès coupé

Tests de la base sur PostgreSQL local : `bash supabase/tests/run.sh`.
