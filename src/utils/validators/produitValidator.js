// validators/produitValidator.js
const mongoose = require('mongoose');

const validateProduit = (data, isUpdate = false) => {
  const errors = [];

  // Nom
  if (!isUpdate || data.nom !== undefined) {
    if (!data.nom || data.nom.trim().length < 2) {
      errors.push('Le nom doit contenir au moins 2 caractères');
    }
    if (data.nom?.length > 200) {
      errors.push('Le nom ne doit pas dépasser 200 caractères');
    }
  }

  // Prix
  if (!isUpdate || data.prix !== undefined) {
    if (data.prix === undefined || data.prix === null) {
      errors.push('Le prix est requis');
    } else if (isNaN(data.prix) || data.prix < 0) {
      errors.push('Le prix doit être un nombre positif');
    }
  }

  // Prix promo
  if (data.prixPromo !== undefined && data.prixPromo !== null) {
    if (isNaN(data.prixPromo) || data.prixPromo < 0) {
      errors.push('Le prix promo doit être un nombre positif');
    }
    if (data.prix && data.prixPromo >= data.prix) {
      errors.push('Le prix promo doit être inférieur au prix normal');
    }
  }

  // Images
  if (data.images) {
    if (!Array.isArray(data.images)) {
      errors.push('Les images doivent être un tableau');
    } else {
      data.images.forEach((img, index) => {
        if (!img.url) {
          errors.push(`URL manquante pour l'image ${index + 1}`);
        }
        if (img.principale !== undefined && typeof img.principale !== 'boolean') {
          errors.push(`Le champ 'principale' doit être un booléen (image ${index + 1})`);
        }
      });
      
      // Vérifie qu'il n'y a qu'une seule image principale
      const principales = data.images.filter(img => img.principale === true);
      if (principales.length > 1) {
        errors.push('Une seule image peut être principale');
      }
    }
  }

  // Stock minimum
  if (data.stockMinimum !== undefined && (isNaN(data.stockMinimum) || data.stockMinimum < 0)) {
    errors.push('Le stock minimum doit être un nombre positif');
  }

  // Poids
  if (data.poids) {
    if (data.poids.valeur !== undefined && (isNaN(data.poids.valeur) || data.poids.valeur < 0)) {
      errors.push('Le poids doit être un nombre positif');
    }
  }

  // Référence unique (optionnel mais si fourni doit être valide)
  if (data.reference && data.reference.length > 50) {
    errors.push('La référence ne doit pas dépasser 50 caractères');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = { validateProduit };