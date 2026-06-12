# 📖 Guide d'installation — pas à pas pour débutant

Ce guide explique **tout, clic par clic** :
- **Partie 1** : mettre l'application en ligne (à faire 1 seule fois, sur l'ordinateur, ~10 min)
- **Partie 2** : installer l'application sur l'iPhone (~1 min)
- **Partie 3** : activer la sauvegarde cloud automatique (recommandé, ~5 min)
- **Partie 4** : les sauvegardes au quotidien

---

## Partie 1 — Mettre l'application en ligne (sur l'ordinateur)

L'application doit être hébergée sur internet pour fonctionner sur votre
iPhone. On utilise **GitHub Pages** : c'est gratuit, sans publicité, et ça ne
s'arrête jamais.

### Étape 1.1 — Créer un compte GitHub

1. Sur votre ordinateur, ouvrez votre navigateur (Chrome, Edge…) et allez sur
   **github.com**
2. Cliquez sur **Sign up** (en haut à droite).
3. Entrez votre adresse email, choisissez un mot de passe et un
   **nom d'utilisateur** (ex. `fatima-caftans` — retenez-le bien, il fera
   partie de l'adresse de votre application).
4. Validez le code reçu par email. C'est fait !

### Étape 1.2 — Créer le « dépôt » de l'application

Un dépôt (*repository*) = un dossier en ligne qui contiendra l'application.

1. Une fois connectée sur github.com, cliquez sur le bouton **+** tout en haut
   à droite de la page, puis sur **New repository**.
2. Dans **Repository name**, tapez exactement : `caftans`
3. Laissez **Public** coché (obligatoire pour l'hébergement gratuit —
   rassurez-vous : seul le code de l'app y est, **jamais vos données ni vos
   photos**, qui restent sur votre téléphone).
4. Cliquez sur le bouton vert **Create repository** en bas.

### Étape 1.3 — Envoyer les fichiers de l'application

1. Sur la page qui s'affiche, cliquez sur le lien bleu **uploading an
   existing file** (au milieu de la page).
2. Ouvrez l'**Explorateur de fichiers** de Windows et allez dans le dossier
   `C:\Users\daryl\location-caftans`
3. Sélectionnez **tout le contenu** du dossier : appuyez sur **Ctrl + A**
   (tout se met en surbrillance).
4. **Faites glisser** cette sélection avec la souris vers la zone de la page
   GitHub qui dit *« Drag files here… »* et relâchez.
5. Attendez que la liste des fichiers apparaisse (il doit y avoir
   `index.html`, `styles.css`, les fichiers `js/…`, `icons/…`, etc.).
6. Cliquez sur le bouton vert **Commit changes** en bas.

### Étape 1.4 — Activer l'hébergement (GitHub Pages)

1. Sur la page de votre dépôt, cliquez sur l'onglet **Settings** (en haut, avec
   une roue dentée ⚙️).
2. Dans le menu de gauche, cliquez sur **Pages**.
3. Sous **Branch**, ouvrez le menu déroulant qui affiche *None* et choisissez
   **main**. Laissez `/ (root)` à côté. Cliquez sur **Save**.
4. Patientez 1 à 2 minutes, puis rechargez la page (touche F5). Un encadré
   apparaît en haut : *« Your site is live at… »* avec votre adresse :

   **`https://VOTRE-PSEUDO.github.io/caftans/`**

5. Cliquez dessus pour vérifier que l'application s'ouvre. 🎉

> 💡 Notez cette adresse quelque part (ou envoyez-vous-la par email) : c'est
> l'adresse de VOTRE application, pour toujours.

---

## Partie 2 — Installer l'application sur l'iPhone

1. Sur votre **iPhone**, ouvrez **Safari** (important : pas Chrome).
2. Tapez l'adresse de votre application :
   `https://VOTRE-PSEUDO.github.io/caftans/`
3. L'application s'ouvre. Touchez le bouton **Partager** en bas au centre
   (le carré avec une flèche vers le haut ⬆️).
4. Faites défiler la liste vers le bas et touchez
   **Sur l'écran d'accueil** (icône avec un +).
5. Touchez **Ajouter** en haut à droite.
6. L'icône **Caftans** 👗 est maintenant sur votre écran d'accueil. Ouvrez
   toujours l'application par cette icône : elle s'affiche en plein écran,
   comme une vraie app, et fonctionne même sans internet.

Faites exactement pareil sur votre **iPad** si vous en avez un.

> ⚠️ Chaque appareil a **ses propres données** : ce que vous saisissez sur
> l'iPhone n'apparaît pas tout seul sur l'iPad. Pour transférer, utilisez la
> sauvegarde (Partie 4).

---

## Partie 3 — Activer la sauvegarde cloud automatique (recommandé !)

Avec ceci, vos données (clientes, réservations, photos…) sont copiées
**automatiquement chaque jour** dans un espace **privé** sur votre compte
GitHub. Même si vous supprimez l'application ou changez de téléphone, vous
récupérez tout en 1 clic. C'est gratuit et illimité dans le temps.

### Étape 3.1 — Créer le dépôt privé pour vos données (sur l'ordinateur)

1. Sur github.com, cliquez sur **+** (en haut à droite) → **New repository**.
2. **Repository name** : tapez exactement `caftans-donnees`
3. ⚠️ Cette fois, cochez **Private** (cadenas 🔒) — vos données ne seront
   visibles que par vous.
4. Cochez la case **Add a README file** (pour que le dépôt ne soit pas vide).
5. Cliquez sur **Create repository**.

### Étape 3.2 — Créer le « jeton d'accès » (la clé qui autorise l'app à écrire)

1. Sur github.com, cliquez sur votre **photo de profil** (rond en haut à
   droite) → **Settings**.
2. Dans le menu de gauche, descendez tout en bas et cliquez sur
   **Developer settings**.
3. À gauche : **Personal access tokens** → **Tokens (classic)**.
4. Cliquez sur **Generate new token** → **Generate new token (classic)**.
   (GitHub peut redemander votre mot de passe.)
5. Remplissez :
   - **Note** : `Sauvegarde caftans`
   - **Expiration** : choisissez **No expiration** (pas d'expiration)
   - Dans la liste des cases, cochez la première : **repo** (la case
     principale, les sous-cases se cochent toutes seules)
6. Descendez en bas et cliquez sur **Generate token**.
7. Une longue clé commençant par `ghp_` s'affiche **une seule fois** :
   cliquez sur l'icône de copie 📋 à côté, et **envoyez-vous-la par email**
   (ou notez-la) — vous en aurez besoin sur l'iPhone.

### Étape 3.3 — Configurer l'application (sur l'iPhone)

1. Ouvrez l'application **Caftans** sur l'iPhone → onglet **⚙️ Réglages**.
2. Descendez jusqu'à **Sauvegarde cloud automatique ☁️**.
3. **Dépôt** : tapez `VOTRE-PSEUDO/caftans-donnees`
   (ex. `fatima-caftans/caftans-donnees` — avec la barre `/` au milieu).
4. **Jeton d'accès** : collez la clé `ghp_…` (depuis l'email que vous vous
   êtes envoyé : appui long → Copier, puis dans le champ : appui long →
   Coller).
5. Touchez **☁️ Sauvegarder maintenant** → le message
   « Sauvegarde cloud effectuée ✓ » confirme que tout marche.

C'est tout ! Désormais, **à chaque ouverture de l'app** (1 fois par jour
maximum), une sauvegarde part automatiquement — un petit bandeau vert vous le
confirme.

### Si un jour vous supprimez l'app ou changez d'iPhone

1. Réinstallez l'application (Partie 2 — la même adresse).
2. Réglages → Sauvegarde cloud : remettez le dépôt et le jeton (l'email que
   vous vous êtes envoyé !).
3. Touchez **⬇️ Restaurer depuis le cloud** → tout revient : clientes,
   réservations, essayages, photos, réglages. ✅

---

## Partie 4 — Les sauvegardes au quotidien

| Quoi | Quand | Comment |
|---|---|---|
| ☁️ Sauvegarde cloud | Automatique (1×/jour) | Rien à faire une fois configurée |
| 💾 Sauvegarde fichier | Quand vous voulez une copie en plus | Réglages → **⬇️ Exporter une sauvegarde** |

**Sauvegarde fichier sur l'iPhone** : touchez Exporter → choisissez
**Enregistrer dans Fichiers** → **iCloud Drive** → Enregistrer. Le fichier
est alors aussi visible sur votre ordinateur (icloud.com ou l'app iCloud).

**Sauvegarde fichier sur l'ordinateur** : ouvrez votre application dans le
navigateur de l'ordinateur (même adresse), Réglages → Exporter : le fichier
arrive dans **Téléchargements**. (Astuce : restaurez d'abord votre dernière
sauvegarde cloud sur l'ordinateur pour y avoir les données à jour.)

**Restaurer un fichier** : Réglages → **⬆️ Restaurer** → choisissez le
fichier `sauvegarde-caftans-….json`.

> 🛟 Si vous n'avez pas configuré le cloud, l'application affichera un
> bandeau de rappel si aucune sauvegarde n'a été faite depuis 7 jours.

---

## Questions fréquentes

**Est-ce que mes données sont sur internet ?**
Vos données vivent sur votre iPhone. Si vous activez la sauvegarde cloud,
une copie chiffrée en transit est stockée dans VOTRE espace GitHub **privé**,
accessible uniquement avec votre compte.

**L'application peut-elle disparaître ?**
Non : le code est sur votre compte GitHub et l'hébergement Pages est gratuit
sans limite de durée. Et vos données sont doublement sauvegardées.

**Comment mettre à jour l'application plus tard ?**
Si une nouvelle version du code est créée sur l'ordinateur : sur la page
github.com de votre dépôt `caftans` → **Add file** → **Upload files** →
glissez les nouveaux fichiers → **Commit changes**. L'app se met à jour
toute seule sur l'iPhone (fermez/rouvrez-la 2 fois).
