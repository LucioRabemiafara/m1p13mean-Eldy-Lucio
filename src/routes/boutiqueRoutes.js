const express = require('express');
const router = express.Router();
const boutiqueController = require('../controllers/admin/boutiqueController');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { validateBoutique } = require('../utils/validators/boutiqueValidator');

// Middleware de validation
const validate = (req, res, next) => {
  const { isValid, errors } = validateBoutique(req.body, req.method === 'PUT');
  if (!isValid) {
    return res.status(400).json({ success: false, errors });
  }
  next();
};

// Toutes les routes nécessitent d'être connecté + Admin
router.use(verifyToken, requireAdmin);

// CRUD Routes
router.post('/', validate, boutiqueController.createBoutique);
router.get('/', boutiqueController.getAllBoutiques);
router.get('/:id', boutiqueController.getBoutiqueById);
router.put('/:id', validate, boutiqueController.updateBoutique);
router.delete('/:id', boutiqueController.deleteBoutique); // Soft delete
router.delete('/:id/hard', boutiqueController.hardDeleteBoutique); // Hard delete

module.exports = router;
