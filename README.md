# 🌟 Lumera Parfum — Prototype Landing Page & Espace Admin.

Prototype complet et moderne de la boutique en ligne de haute parfumerie **Lumera Parfum**.

Conçu pour valoriser les véritables flacons Lumera (éditions Gold, Silver et Black), mettre en avant l'offre signature **Pack 3 Parfums (30ml) à 2800 DA**, offrir une sélection interactive de coffret, un formulaire de commande ultra-rapide adapté au marché algérien (Wilayas & Baladias dynamiques), et un espace d'administration complet (`/admin`).

---

## 📸 1. Identité Visuelle & Véritables Actifs Lumera

* **Logo Officiel Lumera Parfum** : Doré satiné sur noir obsidienne haute résolution.
* **Véritables Flacons Lumera** :
  * Capsule Dorée (*Gold Edition*)
  * Capsule Argentée Striée (*Chrome Edition*)
  * Capsule Noire (*Obsidian Edition*)
* **Véritable Coffret Cadeau** : Boîte luxe avec calage papier noir soigné prêt pour l'expédition.
* **Offre Réelle** : **Pack 3 Parfums 30ml = 2800 DA** avec coffret offert et paiement à la livraison sur **69 Wilayas**.

---

## 🚀 2. Démarrage Rapide (En Local)

Le projet a été développé sans dépendance externe lourde : il démarre instantanément en Node.js pur.

### Lancement du serveur :
```bash
node server.js
```
*(Ou avec Antigravity Node : `agy-node server.js`)*

### Accès :
* **Boutique Client** : [http://localhost:3000](http://localhost:3000)
* **Tableau de Bord Admin** : [http://localhost:3000/admin](http://localhost:3000/admin)

### Identifiants Admin par défaut :
* **Identifiant** : `admin`
* **Mot de passe** : `lumera2026`

---

## 💎 3. Fonctionnalités Implémentées

### 🛍️ Côté Client (Landing Page)
1. **Hero Luxe** : Présentation du coffret 3 flacons, mise en avant du prix 2800 DA, badges de garantie et CTA direct.
2. **L'Offre Pack 3** : Explication claire de la formule (30ml × 3, parfums au choix, coffret offert).
3. **Catalogue 25+ Parfums** :
   - Filtrage instantané : *Tous, Homme, Femme, Mixte, Nouveautés*
   - Barre de recherche en temps réel par nom ou marque (Dior, Creed, Louis Vuitton, Chanel, YSL, MFK...)
   - Bouton `+ Choisir` qui injecte directement le flacon dans le coffret.
4. **Configurateur de Coffret (Slots Visuels)** :
   - 3 emplacements visuels interactifs avec aperçu du flacon réel.
   - Compteur interactif (0/3, 1/3, 2/3, 3/3).
5. **Formulaire de Commande Algérien Simplifié** :
   - **Nom & Prénom**
   - **Numéro de téléphone** (validation des formats algériens 05, 06, 07)
   - **Wilaya** (les 69 Wilayas répertoriées)
   - **Baladia / Commune** : Menu déroulant qui s'actualise **automatiquement** selon la Wilaya choisie (+ option commune libre).
   - Sans compte, sans carte bancaire, paiement à la livraison.
6. **Confirmation de Commande** :
   - Numéro de référence unique (ex: `LUM-890749`).
   - Récapitulatif des 3 parfums sélectionnés.
   - Bouton de confirmation directe sur WhatsApp (pré-rempli avec la commande).

### 🛡️ Côté Administration (`/admin`)
1. **Accès Sécurisé** : Authentification par token HMAC / session serveur (aucun mot de passe exposé côté frontend).
2. **Statistiques en Direct** : Total des commandes, commandes en attente, commandes confirmées, chiffre d'affaires estimé en DA.
3. **Tableau des Commandes** :
   - Date & heure
   - Nom du client
   - Téléphone avec lien d'appel et bouton WhatsApp 1-clic
   - Wilaya et Baladia
   - Les 3 parfums sélectionnés
   - Statut visuel : `Pending` ⏳ ou `Confirmed` ✓
   - Bouton d'action rapide pour **Confirmer** ou **Remettre en attente**.
   - Recherche et filtres par statut.

---

## ☁️ 4. Déploiement sur Vercel & Synchronisation GitHub

Pour pousser sur votre dépôt GitHub existant et déployer en 1 minute sur Vercel :

### Étape A : Lier votre GitHub
Dans le terminal du dossier `LUMERA` :
```bash
git remote add origin https://github.com/VOTRE_NOM/VOTRE_REPO.git
git push -u origin main
```

### Étape B : Déployer sur Vercel
1. Rendez-vous sur [vercel.com](https://vercel.com) et connectez-vous avec votre compte GitHub.
2. Cliquez sur **"Add New Project"** puis **"Import"** à côté de votre dépôt `LUMERA`.
3. Cliquez sur **"Deploy"** (les fichiers `vercel.json` et les fonctions d'API `/api` sont déjà pré-configurés).
4. Votre site Lumera Parfum sera immédiatement en ligne avec une adresse HTTPS sécurisée !
