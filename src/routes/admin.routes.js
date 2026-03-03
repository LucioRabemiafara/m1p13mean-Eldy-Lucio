const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const vendorRequestController = require('../controllers/vendorRequest.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { categoryValidation, mongoIdValidation, paginationValidation } = require('../middleware/validation.middleware');
const { uploadSingle } = require('../middleware/upload.middleware');


router.use(authenticate, adminOnly);
router.get('/dashboard', adminController.getDashboard);
router.get('/shops', paginationValidation, adminController.getShops);
router.get('/shops/:id', mongoIdValidation(), adminController.getShop);
router.put('/shops/:id/status', mongoIdValidation(), adminController.updateShopStatus);
router.get('/categories', adminController.getCategories);
router.post('/categories', categoryValidation.create, adminController.createCategory);
router.put('/categories/:id', mongoIdValidation(), adminController.updateCategory);
router.delete('/categories/:id', mongoIdValidation(), adminController.deleteCategory);

router.post('/categories/:id/image', mongoIdValidation(), ...uploadSingle('category'), async (req, res) => {
  try {
    const Category = require('../models/Category');
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { image: `/uploads/categories/${req.file.filename}` },
      { new: true }
    );

    res.json({
      success: true,
      data: { category }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du téléchargement de l\'image.'
    });
  }
});
router.get('/tickets', paginationValidation, adminController.getTickets);
router.put('/tickets/:id', mongoIdValidation(), adminController.updateTicket);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);
router.get('/transactions', paginationValidation, adminController.getTransactions);
router.get('/users', paginationValidation, adminController.getUsers);
router.put('/users/:id/status', mongoIdValidation(), adminController.updateUserStatus);
router.post('/users/:id/promote-to-vendor', mongoIdValidation(), adminController.promoteToVendor);
router.get('/vendor-requests', paginationValidation, vendorRequestController.getAllRequests);
router.get('/vendor-requests/stats', vendorRequestController.getRequestStats);
router.get('/vendor-requests/:id', mongoIdValidation(), vendorRequestController.getRequestAdmin);
router.put('/vendor-requests/:id/status', mongoIdValidation(), vendorRequestController.updateRequestStatus);
router.post('/vendor-requests/:id/message', mongoIdValidation(), vendorRequestController.addMessageAdmin);
router.put('/vendor-requests/:id/assign', mongoIdValidation(), vendorRequestController.assignRequest);

module.exports = router;
