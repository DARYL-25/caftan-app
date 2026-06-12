# 👗 Caftan Location

> 🚀 **Pour l'installation pas à pas (débutant) : lisez
> [GUIDE-INSTALLATION.md](GUIDE-INSTALLATION.md)** — mise en ligne, iPhone,
> et sauvegarde cloud automatique, tout y est expliqué clic par clic.

Application de gestion de location de caftans, conçue pour iPhone (et iPad).
**100 % gratuite** : pas d'App Store, pas d'abonnement, pas de serveur à payer.

C'est une **PWA** (application web installable) : une fois ajoutée à l'écran
d'accueil de votre iPhone, elle s'ouvre en plein écran comme une vraie
application et fonctionne même sans connexion internet.

---

## ✨ Fonctionnalités

- **Fiches clientes** : nom, prénom, téléphone, email, adresse, n° de pièce
  d'identité + **photo de la pièce d'identité** (caméra ou galerie).
- **Réservations** par cliente :
  - résumé : montant total, déjà payé, **reste à payer**, acompte (case
    « versé », type : CB / espèces / virement…, **compte crédité**) ;
  - liste détaillée des **paiements** (montant, devise, date, motif, moyen de
    paiement, compte crédité pour CB et virements) ;
  - **photos de la robe avant / après** la location (pour les litiges) ;
  - dates de récupération et de retour configurables.
- **Calendrier** intégré avec pastilles (récupérations, retours, essayages),
  bandeaux de rappel dans l'app (jours configurables : 1, 5, 10…).
- **Export vers le calendrier iPhone** (.ics) : toutes les réservations et
  essayages, **avec alarmes automatiques** → vous recevez les notifications
  natives de l'iPhone.
- **Emails automatiques** : confirmation de réservation + rappels (par défaut
  J-7 et J-1, configurables). Le **contenu et le moment d'envoi de chaque
  email sont configurables** dans les Réglages (variables : {prenom},
  {date_recuperation}, {reste_a_payer}…).
- **Essayages** : programmez des essayages pour des clientes existantes **ou
  de nouvelles clientes potentielles** (prospect convertible en fiche cliente
  en un clic).
- **Récap hebdomadaire** : chaque début de semaine, l'app prépare un email
  récapitulatif (récupérations, retours, essayages de la semaine) à vous
  envoyer.
- **Sauvegarde / restauration** complète (photos incluses) en un fichier.

---

## 🚀 Mise en ligne gratuite (une seule fois, ~10 minutes)

L'application doit être hébergée en ligne pour être utilisée sur votre
iPhone. **GitHub Pages** est gratuit et fiable :

1. Créez un compte gratuit sur [github.com](https://github.com).
2. Cliquez sur **+** (en haut à droite) → **New repository**.
   - Nom : `caftans` (par exemple), laissez **Public**, puis **Create repository**.
3. Sur la page du dépôt : **uploading an existing file** (ou Add file →
   Upload files) → glissez **tout le contenu de ce dossier** (`index.html`,
   `styles.css`, `sw.js`, `manifest.webmanifest`, les dossiers `js` et
   `icons`) → **Commit changes**.
4. Allez dans **Settings → Pages** : sous *Branch*, choisissez `main` et
   `/ (root)` → **Save**.
5. Après 1-2 minutes, votre app est en ligne à l'adresse :
   `https://VOTREPSEUDO.github.io/caftans/`

### 📱 Installation sur l'iPhone

1. Ouvrez l'adresse ci-dessus dans **Safari**.
2. Touchez le bouton **Partager** (carré avec flèche) → **Sur l'écran
   d'accueil** → **Ajouter**.
3. L'icône « Caftans » apparaît : l'app s'ouvre en plein écran, comme une
   application normale. Faites pareil sur votre iPad.

---

## ✉️ Emails : comment ça marche

- **Sans aucune configuration** : quand un email est dû (confirmation,
  rappel, récap), il apparaît dans l'onglet **Emails** avec un badge rouge.
  Touchez « 📧 Mail » → l'app Mail s'ouvre avec le destinataire, le sujet et
  le texte déjà remplis → il ne reste qu'à appuyer sur Envoyer.
- **Envoi en 1 clic (optionnel, gratuit)** : créez un compte sur
  [emailjs.com](https://www.emailjs.com) (gratuit, 200 emails/mois) :
  1. *Email Services* → connectez votre Gmail.
  2. *Email Templates* → créez un template : champ **To** = `{{to_email}}`,
     **Subject** = `{{subject}}`, contenu = `{{message}}`.
  3. Recopiez la **Public key** (Account), le **Service ID** et le
     **Template ID** dans Réglages → Envoi automatique.
  Le bouton « ⚡ Envoyer » envoie alors l'email directement depuis l'app.

> ℹ️ Limite à connaître : les emails partent quand vous ouvrez l'app (c'est
> elle qui détecte ce qui est dû). Comme vous l'utiliserez à chaque
> réservation/essayage, c'est transparent en pratique. Les **notifications
> de rappel**, elles, sont gérées par le calendrier iPhone (export .ics avec
> alarmes), donc vous êtes prévenue même sans ouvrir l'app.

---

## 💾 Vos données

Les données (fiches, réservations, photos) sont stockées **sur votre
appareil**, dans l'application. Personne d'autre n'y a accès — mais pensez à
faire régulièrement **Réglages → Exporter une sauvegarde** et à garder le
fichier en lieu sûr (iCloud Drive, email à vous-même…). La restauration se
fait depuis le même écran, sur n'importe quel appareil.

---

## 🛠 Tester sur l'ordinateur

Dans ce dossier : `python -m http.server 8742` puis ouvrez
`http://localhost:8742` dans un navigateur.
