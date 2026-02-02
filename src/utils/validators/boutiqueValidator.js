// validators/boutiqueValidator.js
const mongoose = require('mongoose');

const validateBoutique = (data, isUpdate = false) => {
  const errors = [];

  // Validation nom (requis sauf en update partiel)
  if (!isUpdate || data.nom !== undefined) {
    if (!data.nom || data.nom.trim().length < 2) {
      errors.push('Le nom de la boutique doit contenir au moins 2 caractères');
    }
    if (data.nom?.length > 200) {
      errors.push('Le nom ne doit pas dépasser 200 caractères');
    }
  }

  // Validation gérant (requis)
  if (!isUpdate || data.gerant !== undefined) {
    if (!data.gerant) {
      errors.push('Le gérant est requis');
    } else if (!mongoose.Types.ObjectId.isValid(data.gerant)) {
      errors.push('ID du gérant invalide');
    }
  }

  // Validation catégorie
  if (data.categorie && data.categorie.length > 50) {
    errors.push('La catégorie ne doit pas dépasser 50 caractères');
  }

  // Validation contact email
  if (data.contact?.email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.contact.email)) {
      errors.push('Email de contact invalide');
    }
  }

  // Validation méthode de gestion de stock
  if (data.methodesGestionStock && !['FIFO', 'CMUP'].includes(data.methodesGestionStock)) {
    errors.push('Méthode de gestion de stock invalide (FIFO ou CMUP)');
  }

  // Validation boxes (si fourni)
  if (data.boxes) {
    if (!Array.isArray(data.boxes)) {
      errors.push('Boxes doit être un tableau d\'IDs');
    } else {
      data.boxes.forEach((boxId, index) => {
        if (!mongoose.Types.ObjectId.isValid(boxId)) {
          errors.push(`ID de box invalide à l'index ${index}`);
        }
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = { validateBoutique };