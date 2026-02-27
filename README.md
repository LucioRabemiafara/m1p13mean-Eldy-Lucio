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

## Auteurs

- Eldy
- Lucio

## Licence

Ce projet est réalisé dans le cadre du cours M1 - Projet MEAN.
