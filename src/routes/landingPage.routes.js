const express = require('express');
const router = express.Router();
const landingPageController = require('../controllers/landingPage.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { adminOnly, shopOwner } = require('../middleware/role.middleware');
const { uploadSingle } = require('../middleware/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: LandingPages
 *   description: Landing page management endpoints
 */

// ========== PUBLIC ROUTES ==========
const publicRouter = express.Router();

/**
 * @swagger
 * /api/landing/platform:
 *   get:
 *     summary: Get platform landing page
 *     tags: [LandingPages]
 *     responses:
 *       200:
 *         description: Platform landing page data
 */
publicRouter.get('/platform', landingPageController.getPlatformLanding);

/**
 * @swagger
 * /api/landing/shop/{shopId}:
 *   get:
 *     summary: Get shop landing page
 *     tags: [LandingPages]
 *     parameters:
 *       - in: path
 *         name: shopId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shop landing page data
 */
publicRouter.get('/shop/:shopId', landingPageController.getShopLandingPublic);

// ========== ADMIN ROUTES ==========
const adminRouter = express.Router();
adminRouter.use(authenticate, adminOnly);

/**
 * @swagger
 * /api/admin/landing/platform:
 *   get:
 *     summary: Get platform landing for editing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform landing page data for editing
 */
adminRouter.get('/platform', landingPageController.getPlatformLandingAdmin);

/**
 * @swagger
 * /api/admin/landing/platform:
 *   put:
 *     summary: Update platform landing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               hero:
 *                 type: object
 *               banners:
 *                 type: array
 *               platformContent:
 *                 type: object
 *     responses:
 *       200:
 *         description: Landing page updated
 */
adminRouter.put('/platform', landingPageController.updatePlatformLanding);

/**
 * @swagger
 * /api/admin/landing/platform/hero-image:
 *   post:
 *     summary: Upload hero image
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Image uploaded
 */
adminRouter.post('/platform/hero-image', ...uploadSingle('image'), landingPageController.uploadHeroImage);

/**
 * @swagger
 * /api/admin/landing/platform/banners:
 *   post:
 *     summary: Add banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *               title:
 *                 type: string
 *               subtitle:
 *                 type: string
 *               link:
 *                 type: string
 *               linkText:
 *                 type: string
 *     responses:
 *       201:
 *         description: Banner added
 */
adminRouter.post('/platform/banners', ...uploadSingle('image'), landingPageController.addPlatformBanner);

/**
 * @swagger
 * /api/admin/landing/platform/banners/reorder:
 *   put:
 *     summary: Reorder banners
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bannerIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Banners reordered
 */
adminRouter.put('/platform/banners/reorder', landingPageController.reorderPlatformBanners);

/**
 * @swagger
 * /api/admin/landing/platform/banners/{bannerId}:
 *   put:
 *     summary: Update banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bannerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner updated
 */
adminRouter.put('/platform/banners/:bannerId', ...uploadSingle('image'), landingPageController.updatePlatformBanner);

/**
 * @swagger
 * /api/admin/landing/platform/banners/{bannerId}:
 *   delete:
 *     summary: Delete banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bannerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner deleted
 */
adminRouter.delete('/platform/banners/:bannerId', landingPageController.deletePlatformBanner);

/**
 * @swagger
 * /api/admin/landing/platform/publish:
 *   put:
 *     summary: Publish/unpublish platform landing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               publish:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Publish status changed
 */
adminRouter.put('/platform/publish', landingPageController.togglePlatformPublish);

// ========== SHOP ROUTES ==========
const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);

/**
 * @swagger
 * /api/shop/landing:
 *   get:
 *     summary: Get shop landing for editing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shop landing page data
 */
shopRouter.get('/', landingPageController.getShopLanding);

/**
 * @swagger
 * /api/shop/landing:
 *   put:
 *     summary: Update shop landing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               hero:
 *                 type: object
 *               banners:
 *                 type: array
 *               shopContent:
 *                 type: object
 *     responses:
 *       200:
 *         description: Landing page updated
 */
shopRouter.put('/', landingPageController.updateShopLanding);

/**
 * @swagger
 * /api/shop/landing/hero-image:
 *   post:
 *     summary: Upload shop hero image
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Image uploaded
 */
shopRouter.post('/hero-image', ...uploadSingle('image'), landingPageController.uploadShopHeroImage);

/**
 * @swagger
 * /api/shop/landing/banners:
 *   post:
 *     summary: Add shop banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *               title:
 *                 type: string
 *               subtitle:
 *                 type: string
 *               link:
 *                 type: string
 *               linkText:
 *                 type: string
 *     responses:
 *       201:
 *         description: Banner added
 */
shopRouter.post('/banners', ...uploadSingle('image'), landingPageController.addShopBanner);

/**
 * @swagger
 * /api/shop/landing/banners/reorder:
 *   put:
 *     summary: Reorder shop banners
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bannerIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Banners reordered
 */
shopRouter.put('/banners/reorder', landingPageController.reorderShopBanners);

/**
 * @swagger
 * /api/shop/landing/banners/{bannerId}:
 *   put:
 *     summary: Update shop banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bannerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner updated
 */
shopRouter.put('/banners/:bannerId', ...uploadSingle('image'), landingPageController.updateShopBanner);

/**
 * @swagger
 * /api/shop/landing/banners/{bannerId}:
 *   delete:
 *     summary: Delete shop banner
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bannerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner deleted
 */
shopRouter.delete('/banners/:bannerId', landingPageController.deleteShopBanner);

/**
 * @swagger
 * /api/shop/landing/publish:
 *   put:
 *     summary: Publish/unpublish shop landing
 *     tags: [LandingPages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               publish:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Publish status changed
 */
shopRouter.put('/publish', landingPageController.toggleShopPublish);

module.exports = { publicRouter, adminRouter, shopRouter };
