// routes/produitRoutes.js
const express = require('express');
const router = express.Router();
const produitController = require('../controllers/produitController');
const { requireBoutiqueOwner } = require('../middleware/boutiqueAuth');
const { validateProduit } = require('../utils/validators/produitValidator');
const { authenticate } = require('../middleware/auth')

const validate = (isUpdate = false) => (req, res, next) => {
  const { isValid, errors } = validateProduit(req.body, isUpdate);
  if (!isValid) {
    return res.status(400).json({ success: false, errors });
  }
  next();
};

// Toutes les routes nécessitent : Token valide + Rôle boutique + Ownership
router.use(authenticate, requireBoutiqueOwner);

router.post('/', validate(false), produitController.createProduit);
router.get('/', produitController.getProduits);
router.get('/:id', produitController.getProduitById);
router.put('/:id', validate(true), produitController.updateProduit);
router.delete('/:id', produitController.deleteProduit); // Soft delete
router.delete('/:id/hard', produitController.hardDeleteProduit); // Suppression définitive

module.exports = router;