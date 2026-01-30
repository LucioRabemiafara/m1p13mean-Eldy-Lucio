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

- **Notifications**
  - Alertes pour les échéances de loyer à venir
  - Notifications de paiements en retard
  - Alertes de nouveaux paiements reçus à valider

- **Suivi des Mouvements**
  - Consulter l'historique des ventes par boutique
  - Visualiser les statistiques des vendeurs
  - Générer des rapports d'activité

### Boutique

Chaque boutique peut gérer son activité de manière autonome :

- **Gestion du Site Web / Landing Page**
  - Deux options disponibles :
    - **Site web externe** : Renseigner l'URL de son propre site web
    - **Landing page intégrée** : Utiliser la landing page proposée par le centre commercial
  - Si landing page intégrée :
    - Personnaliser le design et les couleurs
    - Gérer les bannières et images
    - Modifier les informations (description, horaires, contact)
    - Mettre en avant des produits ou promotions

- **Gestion des Produits**
  - Créer, modifier, supprimer et consulter les produits
  - Définir les prix et descriptions

- **Gestion des Vendeurs**
  - Créer, modifier, supprimer et consulter les vendeurs
  - Attribuer des droits et suivre les performances

- **Gestion des Stocks**
  - Trois méthodes de gestion disponibles :
    - **FIFO** (First In, First Out) : Premier entré, premier sorti
    - **LIFO** (Last In, First Out) : Dernier entré, premier sorti
    - **CMUP** (Coût Moyen Unitaire Pondéré) : Moyenne pondérée des coûts
  - Suivi des entrées et sorties de stock
  - Alertes de stock minimum

- **Gestion des Paiements de Loyer**
  - Consulter le montant du loyer et les échéances
  - Effectuer le paiement du loyer (en ligne ou déclaration de paiement)
  - Consulter l'historique des paiements
  - Télécharger les factures et reçus

- **Notifications**
  - Rappels avant échéance de loyer (7 jours, 3 jours, 1 jour)
  - Alertes de loyer en retard
  - Confirmation de paiement validé/rejeté par l'admin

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
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion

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
- `GET /api/admin/mouvements` - Historique mouvements
- `GET /api/admin/notifications` - Liste des notifications admin
- `PUT /api/admin/notifications/:id/lu` - Marquer notification comme lue

### Boutique
- `GET/PUT /api/boutique/landing-page` - Gestion landing page boutique
- `POST /api/boutique/landing-page/images` - Upload images landing page
- `DELETE /api/boutique/landing-page/images/:id` - Supprimer image
- `GET/POST/PUT/DELETE /api/boutique/produits` - Gestion produits
- `GET/POST/PUT/DELETE /api/boutique/vendeurs` - Gestion vendeurs
- `GET/POST/PUT /api/boutique/stocks` - Gestion stocks
- `GET /api/boutique/loyer` - Consulter loyer et échéances
- `POST /api/boutique/loyer/paiement` - Effectuer un paiement de loyer
- `GET /api/boutique/loyer/historique` - Historique des paiements
- `GET /api/boutique/loyer/factures/:id` - Télécharger une facture
- `GET /api/boutique/notifications` - Liste des notifications boutique
- `PUT /api/boutique/notifications/:id/lu` - Marquer notification comme lue

### Client
- `POST /api/client/commandes` - Passer commande
- `POST /api/client/reservations` - Réserver produit
- `GET /api/client/historique` - Historique achats

## Auteurs

- Eldy
- Lucio

## Licence

Ce projet est réalisé dans le cadre du cours M1 - Projet MEAN.
