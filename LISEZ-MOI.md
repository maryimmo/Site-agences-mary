# Mettre le site en ligne (idéalement depuis un ordinateur)

## 1. Nom de domaine
Achetez-le (OVH, Gandi, ou directement dans Vercel). Il est indispensable pour envoyer les accusés de réception.

## 2. Resend (envoi des e-mails)
1. Domains > Add Domain : saisissez votre domaine.
2. Recopiez les enregistrements DNS affichés chez le vendeur du domaine, puis attendez le statut « Verified ».
3. API Keys > Create API Key (droit « Sending access »). Copiez la clé.

## 3. Supabase (registre des demandes)
1. New project, région en Europe.
2. SQL Editor : collez le contenu de `supabase/schema.sql`, puis Run.
3. Project Settings : copiez l'URL du projet et la clé **secret** (ou `service_role`). Ne la publiez jamais.

## 4. GitHub
Créez un dépôt **privé** et déposez-y le contenu de ce dossier (Add file > Upload files ; faites glisser fichiers et dossiers).

## 5. Vercel (hébergement)
1. Add New > Project, importez le dépôt. Aucun réglage de build à changer.
2. Settings > Environment Variables :

| Nom | Valeur |
|---|---|
| `RESEND_API_KEY` | la clé Resend |
| `MAIL_FROM` | `Mary Socquard <contact@votre-domaine.fr>` |
| `NOTIFY_EMAIL` | l'adresse qui reçoit les demandes |
| `FORM_SECRET` | facultatif : une longue suite aléatoire (40 caractères ou plus) |
| `SUPABASE_URL` | l'URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | la clé secrète Supabase |

3. Redéployez (Deployments > ... > Redeploy), puis Settings > Domains pour brancher le domaine.
4. **Offre :** le plan gratuit Hobby est réservé à un usage non commercial. Pour ce site, prenez l'offre Pro (tarif sur vercel.com/pricing).

## 6. Compléter `config.mjs` (modifiable directement sur GitHub)
Domaine, mention de TVA, statut, SIRET, adresse, coordonnées de Vercel. Tant que les mentions sont incomplètes,
le site demande aux moteurs de recherche de ne pas l'indexer.

## 7. Tester
Envoyez une demande avec votre propre adresse : vérifiez la notification, l'accusé de réception (et les indésirables),
puis la ligne dans Supabase > Table Editor > demandes.

## Au quotidien
- Chaque demande arrive par e-mail : répondre écrit directement à l'agence.
- Dans Supabase, changez la colonne `statut` (Nouvelle, Contactée, Cliente, Sans suite).
- Un projet Supabase gratuit est mis en pause après une semaine sans activité. Les e-mails continuent d'arriver,
  mais la demande n'est pas enregistrée tant que vous n'avez pas réactivé le projet.
- Supprimez les prospects sans suite au bout de la durée annoncée (3 ans après le dernier contact).
- Prix et formules : `lib/offres.mjs`. Textes des rubriques : `scripts/build.mjs`. Règles du questionnaire : `public/assets/reco.js` (à revoir si vos tarifs changent). Formule mise en avant et offre découverte : `config.mjs`.

## Limites à connaître
- L'anti-robot (champ piège, jeton signé, limite d'envois) arrête les robots courants, pas une attaque ciblée.
  En cas d'abus, ajoutez une règle de limitation sur `/api/contact` dans le pare-feu Vercel.
- Les textes légaux sont des modèles : faites-les relire.
