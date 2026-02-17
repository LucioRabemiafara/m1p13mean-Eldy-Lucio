const LandingPage = require('../models/LandingPage');
const Shop = require('../models/Shop');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get platform landing page (Public)
 * @route GET /api/landing/platform
 * @access Public
 */
const getPlatformLanding = async (req, res) => {
  try {
    const landing = await LandingPage.getPlatformLanding();

    res.json({
      success: true,
      data: { landing }
    });
  } catch (error) {
    console.error('Get platform landing error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la page d\'accueil.'
    });
  }
};

/**
 * @desc Get shop landing page (Public)
 * @route GET /api/landing/shop/:shopId
 * @access Public
 */
const getShopLandingPublic = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await Shop.findById(shopId);
    if (!shop || shop.status !== 'approved') {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    const landing = await LandingPage.getShopLanding(shopId);

    // If shop uses external URL, return that info
    if (landing.shopContent?.useExternalUrl && landing.shopContent?.externalUrl) {
      return res.json({
        success: true,
        data: {
          redirect: true,
          externalUrl: landing.shopContent.externalUrl
        }
      });
    }

    res.json({
      success: true,
      data: {
        landing,
        shop: {
          _id: shop._id,
          name: shop.name,
          logo: shop.logo,
          banner: shop.banner,
          contact: shop.contact,
          hours: shop.hours,
          rating: shop.rating
        }
      }
    });
  } catch (error) {
    console.error('Get shop landing public error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la page de la boutique.'
    });
  }
};

// ========== ADMIN ROUTES ==========

/**
 * @desc Get platform landing for editing (Admin)
 * @route GET /api/admin/landing/platform
 * @access Admin
 */
const getPlatformLandingAdmin = async (req, res) => {
  try {
    const landing = await LandingPage.findOne({ type: 'platform' })
      .populate('platformContent.featuredShops', 'name logo slug status')
      .populate('platformContent.featuredCategories', 'name slug image')
      .populate('lastModifiedBy', 'firstName lastName');

    if (!landing) {
      // Create default if doesn't exist
      const newLanding = await LandingPage.create({
        type: 'platform',
        hero: {
          enabled: true,
          title: "Bienvenue à Bazar'Be",
          subtitle: 'Découvrez nos boutiques et offres exceptionnelles'
        }
      });
      return res.json({
        success: true,
        data: { landing: newLanding }
      });
    }

    res.json({
      success: true,
      data: { landing }
    });
  } catch (error) {
    console.error('Get platform landing admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la page d\'accueil.'
    });
  }
};

/**
 * @desc Update platform landing (Admin)
 * @route PUT /api/admin/landing/platform
 * @access Admin
 */
const updatePlatformLanding = async (req, res) => {
  try {
    const { hero, banners, platformContent } = req.body;

    let landing = await LandingPage.findOne({ type: 'platform' });

    if (!landing) {
      landing = new LandingPage({ type: 'platform' });
    }

    if (hero) landing.hero = { ...landing.hero, ...hero };
    if (banners) landing.banners = banners;
    if (platformContent) {
      landing.platformContent = {
        ...landing.platformContent,
        ...platformContent
      };
    }

    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Page d\'accueil mise à jour.',
      data: { landing }
    });
  } catch (error) {
    console.error('Update platform landing error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la page d\'accueil.'
    });
  }
};

/**
 * @desc Upload hero image (Admin)
 * @route POST /api/admin/landing/platform/hero-image
 * @access Admin
 */
const uploadHeroImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    // Convert to Base64
    const { fileToBase64 } = require('../middleware/upload.middleware');
    const base64Image = fileToBase64(req.file);

    let landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      landing = new LandingPage({ type: 'platform' });
    }

    landing.hero.backgroundImage = base64Image;
    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Image mise à jour.',
      data: { backgroundImage: landing.hero.backgroundImage }
    });
  } catch (error) {
    console.error('Upload hero image error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de l\'image.'
    });
  }
};

/**
 * @desc Add banner to platform (Admin)
 * @route POST /api/admin/landing/platform/banners
 * @access Admin
 */
const addPlatformBanner = async (req, res) => {
  try {
    const { title, subtitle, link, linkText } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'L\'image du banner est requise.'
      });
    }

    // Convert to Base64
    const { fileToBase64 } = require('../middleware/upload.middleware');
    const base64Image = fileToBase64(req.file);

    let landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      landing = new LandingPage({ type: 'platform' });
    }

    landing.addBanner({
      image: base64Image,
      title,
      subtitle,
      link,
      linkText,
      isActive: true
    });

    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.status(201).json({
      success: true,
      message: 'Banner ajouté.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Add platform banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du banner.'
    });
  }
};

/**
 * @desc Update banner (Admin)
 * @route PUT /api/admin/landing/platform/banners/:bannerId
 * @access Admin
 */
const updatePlatformBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;
    const { title, subtitle, link, linkText, isActive, order } = req.body;

    const landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    const banner = landing.banners.id(bannerId);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Banner non trouvé.'
      });
    }

    if (title !== undefined) banner.title = title;
    if (subtitle !== undefined) banner.subtitle = subtitle;
    if (link !== undefined) banner.link = link;
    if (linkText !== undefined) banner.linkText = linkText;
    if (isActive !== undefined) banner.isActive = isActive;
    if (order !== undefined) banner.order = order;

    if (req.file) {
      const { fileToBase64 } = require('../middleware/upload.middleware');
      banner.image = fileToBase64(req.file);
    }

    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Banner mis à jour.',
      data: { banner }
    });
  } catch (error) {
    console.error('Update platform banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du banner.'
    });
  }
};

/**
 * @desc Delete banner (Admin)
 * @route DELETE /api/admin/landing/platform/banners/:bannerId
 * @access Admin
 */
const deletePlatformBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;

    const landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    landing.removeBanner(bannerId);
    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Banner supprimé.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Delete platform banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du banner.'
    });
  }
};

/**
 * @desc Reorder banners (Admin)
 * @route PUT /api/admin/landing/platform/banners/reorder
 * @access Admin
 */
const reorderPlatformBanners = async (req, res) => {
  try {
    const { bannerIds } = req.body;

    if (!Array.isArray(bannerIds)) {
      return res.status(400).json({
        success: false,
        message: 'Liste des IDs requise.'
      });
    }

    const landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    landing.reorderBanners(bannerIds);
    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Ordre mis à jour.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Reorder platform banners error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réorganisation des banners.'
    });
  }
};

/**
 * @desc Publish/unpublish platform landing (Admin)
 * @route PUT /api/admin/landing/platform/publish
 * @access Admin
 */
const togglePlatformPublish = async (req, res) => {
  try {
    const { publish } = req.body;

    const landing = await LandingPage.findOne({ type: 'platform' });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    if (publish) {
      landing.publish(req.user._id);
    } else {
      landing.unpublish(req.user._id);
    }

    await landing.save();

    res.json({
      success: true,
      message: publish ? 'Page publiée.' : 'Page dépubliée.',
      data: { isPublished: landing.isPublished }
    });
  } catch (error) {
    console.error('Toggle platform publish error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut.'
    });
  }
};

// ========== SHOP ROUTES ==========

/**
 * @desc Get shop landing for editing (Shop)
 * @route GET /api/shop/landing
 * @access Shop Owner
 */
const getShopLanding = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const landing = await LandingPage.getShopLanding(shopId);

    res.json({
      success: true,
      data: { landing }
    });
  } catch (error) {
    console.error('Get shop landing error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la page.'
    });
  }
};

/**
 * @desc Update shop landing (Shop)
 * @route PUT /api/shop/landing
 * @access Shop Owner
 */
const updateShopLanding = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { hero, banners, shopContent } = req.body;

    let landing = await LandingPage.findOne({ type: 'shop', shopId });

    if (!landing) {
      landing = new LandingPage({ type: 'shop', shopId });
    }

    if (hero) landing.hero = { ...landing.hero, ...hero };
    if (banners) landing.banners = banners;
    if (shopContent) {
      landing.shopContent = {
        ...landing.shopContent,
        ...shopContent
      };
    }

    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Page mise à jour.',
      data: { landing }
    });
  } catch (error) {
    console.error('Update shop landing error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la page.'
    });
  }
};

/**
 * @desc Upload shop hero image (Shop)
 * @route POST /api/shop/landing/hero-image
 * @access Shop Owner
 */
const uploadShopHeroImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    // Convert to Base64
    const { fileToBase64 } = require('../middleware/upload.middleware');
    const base64Image = fileToBase64(req.file);

    const shopId = req.user.shopId;
    let landing = await LandingPage.findOne({ type: 'shop', shopId });

    if (!landing) {
      landing = new LandingPage({ type: 'shop', shopId });
    }

    landing.hero.backgroundImage = base64Image;
    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Image mise à jour.',
      data: { backgroundImage: landing.hero.backgroundImage }
    });
  } catch (error) {
    console.error('Upload shop hero image error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de l\'image.'
    });
  }
};

/**
 * @desc Add banner to shop landing (Shop)
 * @route POST /api/shop/landing/banners
 * @access Shop Owner
 */
const addShopBanner = async (req, res) => {
  try {
    const { title, subtitle, link, linkText } = req.body;
    const shopId = req.user.shopId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'L\'image du banner est requise.'
      });
    }

    // Convert to Base64
    const { fileToBase64 } = require('../middleware/upload.middleware');
    const base64Image = fileToBase64(req.file);

    let landing = await LandingPage.findOne({ type: 'shop', shopId });
    if (!landing) {
      landing = new LandingPage({ type: 'shop', shopId });
    }

    landing.addBanner({
      image: base64Image,
      title,
      subtitle,
      link,
      linkText,
      isActive: true
    });

    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.status(201).json({
      success: true,
      message: 'Banner ajouté.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Add shop banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du banner.'
    });
  }
};

/**
 * @desc Update shop banner (Shop)
 * @route PUT /api/shop/landing/banners/:bannerId
 * @access Shop Owner
 */
const updateShopBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;
    const shopId = req.user.shopId;
    const { title, subtitle, link, linkText, isActive } = req.body;

    const landing = await LandingPage.findOne({ type: 'shop', shopId });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page d\'accueil non trouvée.'
      });
    }

    const banner = landing.banners.id(bannerId);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: 'Bannière non trouvée.'
      });
    }

    if (title !== undefined) banner.title = title;
    if (subtitle !== undefined) banner.subtitle = subtitle;
    if (link !== undefined) banner.link = link;
    if (linkText !== undefined) banner.linkText = linkText;
    if (isActive !== undefined) banner.isActive = isActive;

    if (req.file) {
      const { fileToBase64 } = require('../middleware/upload.middleware');
      banner.image = fileToBase64(req.file);
    }

    await landing.save();

    res.json({
      success: true,
      message: 'Bannière mise à jour.',
      data: { banner }
    });
  } catch (error) {
    console.error('Update shop banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la bannière.'
    });
  }
};

/**
 * @desc Reorder shop banners (Shop)
 * @route PUT /api/shop/landing/banners/reorder
 * @access Shop Owner
 */
const reorderShopBanners = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { bannerIds } = req.body;

    if (!bannerIds || !Array.isArray(bannerIds)) {
      return res.status(400).json({
        success: false,
        message: 'Liste des bannières requise.'
      });
    }

    const landing = await LandingPage.findOne({ type: 'shop', shopId });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page d\'accueil non trouvée.'
      });
    }

    const reorderedBanners = [];
    for (const id of bannerIds) {
      const banner = landing.banners.id(id);
      if (banner) {
        reorderedBanners.push(banner);
      }
    }

    landing.banners.forEach(b => {
      if (!bannerIds.includes(b._id.toString())) {
        reorderedBanners.push(b);
      }
    });

    landing.banners = reorderedBanners;
    await landing.save();

    res.json({
      success: true,
      message: 'Bannières réordonnées.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Reorder shop banners error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du réordonnancement des bannières.'
    });
  }
};

/**
 * @desc Delete shop banner (Shop)
 * @route DELETE /api/shop/landing/banners/:bannerId
 * @access Shop Owner
 */
const deleteShopBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;
    const shopId = req.user.shopId;

    const landing = await LandingPage.findOne({ type: 'shop', shopId });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    landing.removeBanner(bannerId);
    landing.lastModifiedBy = req.user._id;
    await landing.save();

    res.json({
      success: true,
      message: 'Banner supprimé.',
      data: { banners: landing.banners }
    });
  } catch (error) {
    console.error('Delete shop banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du banner.'
    });
  }
};

/**
 * @desc Publish/unpublish shop landing (Shop)
 * @route PUT /api/shop/landing/publish
 * @access Shop Owner
 */
const toggleShopPublish = async (req, res) => {
  try {
    const { publish } = req.body;
    const shopId = req.user.shopId;

    const landing = await LandingPage.findOne({ type: 'shop', shopId });
    if (!landing) {
      return res.status(404).json({
        success: false,
        message: 'Page non trouvée.'
      });
    }

    if (publish) {
      landing.publish(req.user._id);
    } else {
      landing.unpublish(req.user._id);
    }

    await landing.save();

    res.json({
      success: true,
      message: publish ? 'Page publiée.' : 'Page dépubliée.',
      data: { isPublished: landing.isPublished }
    });
  } catch (error) {
    console.error('Toggle shop publish error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de statut.'
    });
  }
};

module.exports = {
  // Public
  getPlatformLanding,
  getShopLandingPublic,
  // Admin
  getPlatformLandingAdmin,
  updatePlatformLanding,
  uploadHeroImage,
  addPlatformBanner,
  updatePlatformBanner,
  deletePlatformBanner,
  reorderPlatformBanners,
  togglePlatformPublish,
  // Shop
  getShopLanding,
  updateShopLanding,
  uploadShopHeroImage,
  addShopBanner,
  updateShopBanner,
  reorderShopBanners,
  deleteShopBanner,
  toggleShopPublish
};
