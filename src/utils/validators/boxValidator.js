// validators/boxValidator.js
const mongoose = require('mongoose');

const validateBox = (data, isUpdate = false) => {
  const errors = [];

  // Validation Nom
  if (!isUpdate || data.nom !== undefined) {
    if (!data.nom || data.nom.trim().length < 2) {
      errors.push('Le nom du box doit contenir au moins 2 caractères');
    }
    if (data.nom?.length > 100) {
      errors.push('Le nom ne doit pas dépasser 100 caractères');
    }
  }

  // Validation Loyer
  if (!isUpdate || data.loyer?.montant !== undefined) {
    if (data.loyer?.montant === undefined || data.loyer?.montant === null) {
      errors.push('Le montant du loyer est requis');
    } else if (isNaN(data.loyer.montant) || data.loyer.montant < 0) {
      errors.push('Le loyer doit être un nombre positif');
    }
  }

  // Validation Statut et Motif
  if (data.statut) {
    if (!['utilisable', 'non_utilisable'].includes(data.statut)) {
      errors.push("Le statut doit être 'utilisable' ou 'non_utilisable'");
    }
    
    if (data.statut === 'non_utilisable') {
      const motif = data.motifNonUtilisable || data.motif;
      if (!motif || motif.trim().length < 3) {
        errors.push("Le motif est requis (min 3 caractères) lorsque le statut est 'non_utilisable'");
      }
    }
  }

  // Validation Superficie
  if (data.superficie !== undefined && (isNaN(data.superficie) || data.superficie < 0)) {
    errors.push('La superficie doit être un nombre positif');
  }

  // Validation Equipements
  if (data.equipements) {
    if (!Array.isArray(data.equipements)) {
      errors.push('Les équipements doivent être un tableau');
    } else {
      data.equipements.forEach((eq, index) => {
        if (!eq.nom) {
          errors.push(`Nom requis pour l'équipement ${index + 1}`);
        }
      });
    }
  }

  // Validation Galerie
  if (data.galerie) {
    if (!Array.isArray(data.galerie)) {
      errors.push('La galerie doit être un tableau');
    } else {
      data.galerie.forEach((img, index) => {
        if (!img.url) {
          errors.push(`URL requise pour l'image ${index + 1}`);
        }
      });
    }
  }

  // Validation Boutique (optionnel mais doit être valide si fourni)
  if (data.boutique && !mongoose.Types.ObjectId.isValid(data.boutique)) {
    errors.push('ID boutique invalide');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = { validateBox };