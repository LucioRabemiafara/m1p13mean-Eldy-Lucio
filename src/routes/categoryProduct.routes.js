const express = require('express');
const router = express.Router();
const categoryProductController = require('../controllers/categoryProduct.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { mongoIdValidation, paginationValidation, categoryProductValidation } = require('../middleware/validation.middleware');

// All routes require admin authentication
router.use(authenticate, adminOnly);

// Get all associations (with optional filters)
router.get('/', paginationValidation, categoryProductController.getAll);

// Get products by category
router.get(
  '/category/:categoryId/products',
  mongoIdValidation('categoryId'),
  paginationValidation,
  categoryProductController.getProductsByCategory
);

// Get categories by product
router.get(
  '/product/:productId/categories',
  mongoIdValidation('productId'),
  categoryProductController.getCategoriesByProduct
);

// Add product to category
router.post(
  '/',
  categoryProductValidation.add,
  categoryProductController.addProductToCategory
);

// Bulk add products to category
router.post(
  '/category/:categoryId/bulk',
  mongoIdValidation('categoryId'),
  categoryProductValidation.bulk,
  categoryProductController.bulkAddToCategory
);

// Update association (order, isFeatured)
router.put(
  '/category/:categoryId/product/:productId',
  mongoIdValidation('categoryId'),
  mongoIdValidation('productId'),
  categoryProductValidation.update,
  categoryProductController.updateAssociation
);

// Reorder products in category
router.put(
  '/category/:categoryId/reorder',
  mongoIdValidation('categoryId'),
  categoryProductValidation.reorder,
  categoryProductController.reorderProducts
);

// Remove product from category
router.delete(
  '/category/:categoryId/product/:productId',
  mongoIdValidation('categoryId'),
  mongoIdValidation('productId'),
  categoryProductController.removeProductFromCategory
);

module.exports = router;
