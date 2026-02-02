// routes/boxRoutes.js
const express = require('express');
const router = express.Router();
const boxController = require('../controllers/boxController');
const { verifyToken, requireAdmin } = require('../middleware/adminAuth');
const { validateBox } = require('../validators/boxValidator');

const validate = (isUpdate = false) => (req, res, next) => {
  const { isValid, errors } = validateBox(req.body, isUpdate);
  if (!isValid) {
    return res.status(400).json({ success: false, errors });
  }
  next();
};

// Protection Admin sur toutes les routes
router.use(verifyToken, requireAdmin);

// CRUD Standard
router.post('/', validate(false), boxController.createBox);
router.get('/', boxController.getAllBoxes);
router.get('/:id', boxController.getBoxById);
router.put('/:id', validate(true), boxController.updateBox);
router.delete('/:id', boxController.deleteBox); // Soft delete
router.delete('/:id/hard', boxController.hardDeleteBox); // Suppression définitive

// Routes spéciales
router.patch('/:id/assign', boxController.assignBoutique);

module.exports = router;