# Gestion Centre Commercial

Application web de gestion de centre commercial développée avec la stack MEAN (MongoDB, Express, Angular, Node.js).

## Description

Cette application permet la gestion complète d'un centre commercial avec trois profils d'utilisateurs distincts : Administrateur, Boutique et Client.

## Profils et Fonctionnalités

### Administrateur

L'administrateur dispose des droits de gestion globale du centre commercial :

- **Gestion du Landing Page**
  - Personnaliser la page d'accueil du centre commercial
  - Gérer les bannières et promotions
  - Modifier les informations générales (horaires, contact, localisation)
  - Mettre en avant des boutiques ou événements

- **Gestion des Boutiques**
  - Créer, modifier, supprimer et consulter les boutiques
  - Attribuer des boxes aux boutiques

- **Gestion des Boxes**
  - **Ajout de box**
    - Créer un nouveau box avec un nom unique (les noms doivent être distincts)
    - Définir la description et les caractéristiques
  - **Modification de box**
    - Modifier le nom (validation d'unicité)
    - Modifier la description
    - Gérer les équipements disponibles (électricité, eau, climatisation, etc.)
  - **Galerie de box**
    - Ajouter, modifier et supprimer des photos du box
    - Gérer l'ordre d'affichage des images
  - **Gestion de la disponibilité**
    - Mettre un box en "non utilisable" avec un motif obligatoire (travaux, maintenance, litige, etc.)
    - Remettre un box en "utilisable"
    - Historique des changements de statut
  - **Gestion du Loyer**
    - Définir le loyer mensuel pour chaque box
    - Modifier le tarif du loyer
    - Historique des modifications de loyer
    - Suivi des paiements de loyer par boutique

- **Gestion des Paiements de Loyer**
  - Consulter tous les paiements de loyer par boutique
  - Valider ou rejeter les paiements reçus
  - Visualiser l'état des paiements (en attente, validé, rejeté, en retard)
  - Générer des factures de loyer

- **Gestion des Demandes des Boutiques**
  - **Demandes de changement de box**
    - Consulter les demandes de changement reçues
    - Accepter ou refuser les demandes avec motif
    - Planifier le déménagement si accepté
  - **Signalements de problèmes**
    - Voir les problèmes signalés par les boutiques
    - Assigner les interventions (maintenance, réparation)
    - Suivre la résolution et clôturer les tickets
  - **Demandes de résiliation**
    - Consulter les demandes de sortie de box
    - Valider la procédure de résiliation
    - Planifier l'état des lieux de sortie
    - Libérer le box après la sortie

- **Notifications**
  - Alertes pour les échéances de loyer à venir
  - Notifications de paiements en retard
  - Alertes de nouveaux paiements reçus à valider
  - Nouvelles demandes de changement de box
  - Nouveaux signalements de problèmes
  - Demandes de résiliation reçues

- **Suivi des Mouvements**
  - Consulter l'historique des ventes par boutique
  - Visualiser les statistiques des vendeurs
  - Générer des rapports d'activité

### Boutique

Chaque boutique dispose d'un **espace d'administration** pour gérer son activité de manière autonome :

#### Tableau de Bord (Admin Boutique)

- **Vue d'ensemble de la situation**
  - État actuel du box occupé (nom, équipements, loyer mensuel)
  - Solde des paiements de loyer (à jour, en retard, montant dû)
  - Statistiques de ventes (journalières, hebdomadaires, mensuelles)
  - Alertes et notifications importantes

- **Gestion des Produits**
  - Créer, modifier, supprimer et consulter les produits
  - Définir les prix, descriptions et catégories
  - Gérer les images des produits
  - Activer/désactiver des produits

- **Gestion des Vendeurs**
  - Créer, modifier, supprimer et consulter les vendeurs
  - Attribuer des droits d'accès (vente, stock, caisse)
  - Suivre les performances de chaque vendeur
  - Historique des ventes par vendeur

- **Gestion des Stocks**
  - Deux méthodes de gestion disponibles :
    - **FIFO** (First In, First Out) : Premier entré, premier sorti
    - **CMUP** (Coût Moyen Unitaire Pondéré) : Moyenne pondérée des coûts
  - Suivi des entrées et sorties de stock
  - Alertes de stock minimum
  - Historique des mouvements de stock
  - Inventaire et ajustements

- **Gestion du Site Web / Landing Page**
  - Deux options disponibles :
    - **Site web externe** : Renseigner l'URL de son propre site web
    - **Landing page intégrée** : Utiliser la landing page proposée par le centre commercial
  - Si landing page intégrée :
    - Personnaliser le design et les couleurs
    - Gérer les bannières et images
    - Modifier les informations (description, horaires, contact)
    - Mettre en avant des produits ou promotions

- **Gestion des Coupons et Codes Promotionnels**
  - **Création de coupons**
    - Définir un code unique (ex: PROMO20, SOLDES2024)
    - Choisir le type de réduction :
      - Pourcentage (ex: -20%)
      - Montant fixe (ex: -10€)
      - Livraison gratuite
    - Définir les conditions d'utilisation :
      - Montant minimum d'achat
      - Produits ou catégories éligibles
      - Nombre maximum d'utilisations (global et par client)
  - **Gestion de la validité**
    - Date de début et date de fin de validité
    - Activer/désactiver un coupon manuellement
    - Expiration automatique après la date de fin
  - **Suivi des utilisations**
    - Historique des utilisations par coupon
    - Statistiques : nombre d'utilisations, montant total des réductions accordées
    - Liste des clients ayant utilisé chaque coupon
  - **Campagnes promotionnelles**
    - Créer des promotions temporaires sur des produits spécifiques
    - Programmer des promotions à l'avance
    - Gérer les promotions flash (durée limitée)

#### Gestion du Box

- **Consultation des Boxes Disponibles**
  - Voir la liste de tous les boxes du centre commercial
  - Consulter le statut de chaque box (libre, occupé, en maintenance)
  - Voir les caractéristiques de chaque box (surface, équipements, emplacement)
  - Consulter le loyer mensuel de chaque box (chaque box a son propre tarif)
  - Filtrer les boxes par statut, prix ou équipements

- **Demande de Changement de Box**
  - Postuler pour un autre box disponible
  - Indiquer le motif de la demande (agrandissement, réduction, meilleur emplacement)
  - Joindre des documents justificatifs si nécessaire
  - Suivre l'état de la demande (en attente, acceptée, refusée)
  - Historique des demandes de changement

- **Signalement de Problème**
  - Notifier l'admin d'un problème dans le box
  - Types de problèmes : électricité, plomberie, climatisation, sécurité, nuisibles, etc.
  - Ajouter une description détaillée et des photos
  - Niveau d'urgence (faible, moyen, urgent, critique)
  - Suivi de la résolution du problème

- **Résiliation / Sortie du Box**
  - Faire une demande de résiliation du bail
  - Indiquer la date de sortie souhaitée
  - Motif de départ (optionnel)
  - État des lieux de sortie
  - Suivi de la procédure de résiliation

### Client

Les clients peuvent effectuer leurs achats de différentes manières :

- **Achat avec Livraison**
  - Commander des produits à livrer à domicile
  - Suivre l'état de la livraison

- **Réservation de Produits**
  - **Paiement anticipé** : Payer à la réservation et récupérer en boutique
  - **Paiement à la récupération** : Réserver et payer au moment du retrait
  - Consultation de l'historique des réservations

## Technologies Utilisées

- **Frontend** : Angular
- **Backend** : Node.js avec Express.js
- **Base de données** : MongoDB
- **Authentification** : JWT (JSON Web Tokens)

## Installation

### Prérequis

- Node.js (v18+)
- MongoDB
- Angular CLI

### Installation des dépendances

```bash
npm install
```

### Configuration

Créer un fichier `.env` à la racine du projet :

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/centre-commercial
JWT_SECRET=votre_secret_jwt
```

### Lancement

```bash
# Mode développement
npm run dev

# Mode production
npm start
```

## Structure du Projet

```
├── src/
│   ├── controllers/     # Logique métier
│   ├── models/          # Modèles MongoDB
│   ├── routes/          # Routes API
│   ├── middlewares/     # Middlewares (auth, validation)
│   └── utils/           # Utilitaires
├── public/              # Frontend Angular (build)
├── index.js             # Point d'entrée
└── package.json
```

## API Endpoints

### Authentification
- `POST /api/auth/login/admin` - Connexion admin
- `POST /api/auth/login/boutique` - Connexion boutique
- `POST /api/auth/login/acheteur` - Connexion acheteur

- `body` :
```json 
  {
    "email" : "admin@demo.com",
    "password" : "Test123456"
  }
```

### Admin
- `GET/PUT /api/admin/landing-page` - Gestion landing page
- `GET/POST/PUT/DELETE /api/admin/boutiques` - Gestion boutiques
- `GET/POST/PUT/DELETE /api/admin/boxes` - Gestion boxes
- `PUT /api/admin/boxes/:id/equipements` - Modifier équipements d'un box
- `GET/POST/DELETE /api/admin/boxes/:id/galerie` - Gestion galerie photos
- `PUT /api/admin/boxes/:id/statut` - Changer statut (utilisable/non utilisable avec motif)
- `GET /api/admin/boxes/:id/historique-statut` - Historique des changements de statut
- `GET/PUT /api/admin/boxes/:id/loyer` - Gestion loyer mensuel
- `GET /api/admin/boxes/:id/historique-loyer` - Historique modifications loyer
- `GET /api/admin/loyers/paiements` - Suivi des paiements de loyer
- `PUT /api/admin/loyers/paiements/:id/valider` - Valider un paiement
- `PUT /api/admin/loyers/paiements/:id/rejeter` - Rejeter un paiement
- `GET /api/admin/boutiques/:id/loyer` - Consulter loyer d'une boutique
- `GET /api/admin/boutiques/:id/loyer/historique` - Historique paiements d'une boutique
- `GET /api/admin/loyers/factures/:id` - Télécharger une facture
- `GET /api/admin/mouvements` - Historique mouvements
- `GET /api/admin/notifications` - Liste des notifications admin
- `PUT /api/admin/notifications/:id/lu` - Marquer notification comme lue
- `GET /api/admin/demandes/changement-box` - Liste des demandes de changement de box
- `PUT /api/admin/demandes/changement-box/:id/accepter` - Accepter une demande
- `PUT /api/admin/demandes/changement-box/:id/refuser` - Refuser une demande
- `GET /api/admin/signalements` - Liste des signalements de problèmes
- `PUT /api/admin/signalements/:id/assigner` - Assigner une intervention
- `PUT /api/admin/signalements/:id/resoudre` - Marquer comme résolu
- `GET /api/admin/demandes/resiliation` - Liste des demandes de résiliation
- `PUT /api/admin/demandes/resiliation/:id/valider` - Valider une résiliation
- `PUT /api/admin/demandes/resiliation/:id/finaliser` - Finaliser la sortie

### Boutique

#### Tableau de Bord
- `GET /api/boutique/dashboard` - Vue d'ensemble (stats, alertes, situation)
- `GET /api/boutique/dashboard/stats` - Statistiques de ventes
- `GET /api/boutique/mon-box` - Informations sur le box actuel

#### Gestion des Boxes
- `GET /api/boutique/boxes` - Liste de tous les boxes (avec statut et loyer)
- `GET /api/boutique/boxes/:id` - Détails d'un box spécifique
- `POST /api/boutique/demandes/changement-box` - Demander un changement de box
- `GET /api/boutique/demandes/changement-box` - Historique des demandes
- `POST /api/boutique/signalements` - Signaler un problème dans le box
- `GET /api/boutique/signalements` - Liste des signalements effectués
- `GET /api/boutique/signalements/:id` - Suivi d'un signalement
- `POST /api/boutique/demandes/resiliation` - Demander la résiliation du bail
- `GET /api/boutique/demandes/resiliation` - État de la demande de résiliation

#### Gestion Produits, Vendeurs et Stocks
- `GET/POST/PUT/DELETE /api/boutique/produits` - Gestion produits
- `GET/POST/PUT/DELETE /api/boutique/vendeurs` - Gestion vendeurs
- `GET /api/boutique/vendeurs/:id/stats` - Statistiques d'un vendeur
- `GET/POST/PUT /api/boutique/stocks` - Gestion stocks
- `GET /api/boutique/stocks/mouvements` - Historique des mouvements de stock
- `POST /api/boutique/stocks/inventaire` - Effectuer un inventaire

#### Landing Page et Promotions
- `GET/PUT /api/boutique/landing-page` - Gestion landing page boutique
- `POST /api/boutique/landing-page/images` - Upload images landing page
- `DELETE /api/boutique/landing-page/images/:id` - Supprimer image
- `GET/POST/PUT/DELETE /api/boutique/coupons` - Gestion des coupons
- `PUT /api/boutique/coupons/:id/activer` - Activer un coupon
- `PUT /api/boutique/coupons/:id/desactiver` - Désactiver un coupon
- `GET /api/boutique/coupons/:id/statistiques` - Statistiques d'utilisation d'un coupon
- `GET /api/boutique/coupons/:id/historique` - Historique des utilisations
- `GET/POST/PUT/DELETE /api/boutique/promotions` - Gestion des promotions
- `PUT /api/boutique/promotions/:id/programmer` - Programmer une promotion

### Client
- `POST /api/client/commandes` - Passer commande
- `POST /api/client/reservations` - Réserver produit
- `GET /api/client/historique` - Historique achats

## Auteurs

- Eldy
- Lucio

## Licence

Ce projet est réalisé dans le cadre du cours M1 - Projet MEAN.
