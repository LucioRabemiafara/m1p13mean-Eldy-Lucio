const express = require('express');

const router = express.Router();

const landingPageController = require('../controllers/landingPage.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');
const { adminOnly, shopOwner } = require('../middleware/role.middleware');
const { uploadSingle } = require('../middleware/upload.middleware');


const publicRouter = express.Router();
publicRouter.get('/platform', landingPageController.getPlatformLanding);
publicRouter.get('/shop/:shopId', landingPageController.getShopLandingPublic);


const adminRouter = express.Router();
adminRouter.use(authenticate, adminOnly);
adminRouter.get('/platform', landingPageController.getPlatformLandingAdmin);
adminRouter.put('/platform', landingPageController.updatePlatformLanding);
adminRouter.post('/platform/hero-image', ...uploadSingle('image'), landingPageController.uploadHeroImage);
adminRouter.post('/platform/banners', ...uploadSingle('image'), landingPageController.addPlatformBanner);
adminRouter.put('/platform/banners/reorder', landingPageController.reorderPlatformBanners);
adminRouter.put('/platform/banners/:bannerId', ...uploadSingle('image'), landingPageController.updatePlatformBanner);
adminRouter.delete('/platform/banners/:bannerId', landingPageController.deletePlatformBanner);
adminRouter.put('/platform/publish', landingPageController.togglePlatformPublish);



const shopRouter = express.Router();
shopRouter.use(authenticate, shopOwner);
shopRouter.get('/', landingPageController.getShopLanding);
shopRouter.put('/', landingPageController.updateShopLanding);
shopRouter.post('/hero-image', ...uploadSingle('image'), landingPageController.uploadShopHeroImage);
shopRouter.post('/banners', ...uploadSingle('image'), landingPageController.addShopBanner);
shopRouter.put('/banners/reorder', landingPageController.reorderShopBanners);
shopRouter.put('/banners/:bannerId', ...uploadSingle('image'), landingPageController.updateShopBanner);
shopRouter.delete('/banners/:bannerId', landingPageController.deleteShopBanner);
shopRouter.put('/publish', landingPageController.toggleShopPublish);


module.exports = { publicRouter, adminRouter, shopRouter };