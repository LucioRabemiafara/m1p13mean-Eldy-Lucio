const Box = require('../models/Box');
const Shop = require('../models/Shop');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Get all boxes
 * @route GET /api/admin/boxes
 * @access Admin
 */
const getAllBoxes = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, floor, zone, occupied, search } = req.query;

    const filter = { isActive: true };

    if (status) filter['availability.status'] = status;
    if (floor) filter['location.floor'] = floor;
    if (zone) filter['location.zone'] = zone;

    if (occupied === 'true') {
      filter.currentShopId = { $ne: null };
    } else if (occupied === 'false') {
      filter.currentShopId = null;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'location.position': { $regex: search, $options: 'i' } }
      ];
    }

    const [boxes, total] = await Promise.all([
      Box.find(filter)
        .populate('currentShopId', 'name logo')
        .sort({ 'location.floor': 1, 'location.zone': 1, name: 1 })
        .skip(skip)
        .limit(limit),
      Box.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        boxes,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get all boxes error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des boxes.'
    });
  }
};

/**
 * @desc Get box by ID
 * @route GET /api/admin/boxes/:id
 * @access Admin
 */
const getBoxById = async (req, res) => {
  try {
    const box = await Box.findById(req.params.id)
      .populate('currentShopId', 'name logo ownerId contact')
      .populate('statusHistory.changedBy', 'firstName lastName')
      .populate('rentHistory.changedBy', 'firstName lastName');

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    res.json({
      success: true,
      data: { box }
    });
  } catch (error) {
    console.error('Get box by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du box.'
    });
  }
};

/**
 * @desc Create a new box
 * @route POST /api/admin/boxes
 * @access Admin
 */
const createBox = async (req, res) => {
  try {
    const {
      name,
      description,
      equipment,
      location,
      dimensions,
      currentRent
    } = req.body;

    // Check if name already exists
    const existingBox = await Box.findOne({ name });
    if (existingBox) {
      return res.status(400).json({
        success: false,
        message: 'Un box avec ce nom existe déjà.'
      });
    }

    const box = await Box.create({
      name,
      description,
      equipment: equipment || [],
      location: location || {},
      dimensions: dimensions || {},
      currentRent: {
        amount: currentRent?.amount || 0,
        currency: currentRent?.currency || 'EUR'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Box créé avec succès.',
      data: { box }
    });
  } catch (error) {
    console.error('Create box error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du box.'
    });
  }
};

/**
 * @desc Update a box
 * @route PUT /api/admin/boxes/:id
 * @access Admin
 */
const updateBox = async (req, res) => {
  try {
    const {
      name,
      description,
      equipment,
      location,
      dimensions
    } = req.body;

    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    // Check if name already exists (if changing name)
    if (name && name !== box.name) {
      const existingBox = await Box.findOne({ name });
      if (existingBox) {
        return res.status(400).json({
          success: false,
          message: 'Un box avec ce nom existe déjà.'
        });
      }
      box.name = name;
    }

    if (description !== undefined) box.description = description;
    if (equipment) box.equipment = equipment;
    if (location) box.location = { ...box.location, ...location };
    if (dimensions) box.dimensions = { ...box.dimensions, ...dimensions };

    await box.save();

    res.json({
      success: true,
      message: 'Box mis à jour avec succès.',
      data: { box }
    });
  } catch (error) {
    console.error('Update box error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du box.'
    });
  }
};

/**
 * @desc Delete a box (soft delete)
 * @route DELETE /api/admin/boxes/:id
 * @access Admin
 */
const deleteBox = async (req, res) => {
  try {
    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    if (box.currentShopId) {
      return res.status(400).json({
        success: false,
        message: 'Impossible de supprimer un box occupé.'
      });
    }

    box.isActive = false;
    await box.save();

    res.json({
      success: true,
      message: 'Box supprimé avec succès.'
    });
  } catch (error) {
    console.error('Delete box error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du box.'
    });
  }
};

/**
 * @desc Upload images to box gallery
 * @route POST /api/admin/boxes/:id/images
 * @access Admin
 */
const uploadImages = async (req, res) => {
  try {
    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune image fournie.'
      });
    }

    const newImages = req.files.map(file => file.path.replace(/\\/g, '/'));
    box.gallery = [...box.gallery, ...newImages];

    await box.save();

    res.json({
      success: true,
      message: 'Images ajoutées avec succès.',
      data: { gallery: box.gallery }
    });
  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload des images.'
    });
  }
};

/**
 * @desc Remove image from gallery
 * @route DELETE /api/admin/boxes/:id/images/:imageIndex
 * @access Admin
 */
const removeImage = async (req, res) => {
  try {
    const { id, imageIndex } = req.params;
    const box = await Box.findById(id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    const index = parseInt(imageIndex);
    if (index < 0 || index >= box.gallery.length) {
      return res.status(400).json({
        success: false,
        message: 'Index d\'image invalide.'
      });
    }

    box.gallery.splice(index, 1);
    await box.save();

    res.json({
      success: true,
      message: 'Image supprimée avec succès.',
      data: { gallery: box.gallery }
    });
  } catch (error) {
    console.error('Remove image error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'image.'
    });
  }
};

/**
 * @desc Update box availability
 * @route PUT /api/admin/boxes/:id/availability
 * @access Admin
 */
const updateAvailability = async (req, res) => {
  try {
    const { status, reason, reasonDetails, note } = req.body;

    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    if (!['usable', 'not_usable'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide.'
      });
    }

    box.updateAvailability(status, reason, req.user._id, note);

    if (reasonDetails) {
      box.availability.reasonDetails = reasonDetails;
    }

    await box.save();

    res.json({
      success: true,
      message: 'Disponibilité mise à jour.',
      data: { availability: box.availability }
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la disponibilité.'
    });
  }
};

/**
 * @desc Update box rent
 * @route PUT /api/admin/boxes/:id/rent
 * @access Admin
 */
const updateRent = async (req, res) => {
  try {
    const { amount, reason } = req.body;

    if (typeof amount !== 'number' || amount < 0) {
      return res.status(400).json({
        success: false,
        message: 'Le montant doit être un nombre positif.'
      });
    }

    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    const previousAmount = box.currentRent.amount;
    box.updateRent(amount, req.user._id, reason);

    await box.save();

    res.json({
      success: true,
      message: 'Loyer mis à jour.',
      data: {
        previousAmount,
        newAmount: box.currentRent.amount
      }
    });
  } catch (error) {
    console.error('Update rent error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du loyer.'
    });
  }
};

/**
 * @desc Assign box to a shop
 * @route PUT /api/admin/boxes/:id/assign
 * @access Admin
 */
const assignToShop = async (req, res) => {
  try {
    const { shopId } = req.body;

    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    if (box.currentShopId) {
      return res.status(400).json({
        success: false,
        message: 'Ce box est déjà assigné à une boutique.'
      });
    }

    if (box.availability.status !== 'usable') {
      return res.status(400).json({
        success: false,
        message: 'Ce box n\'est pas disponible.'
      });
    }

    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Boutique non trouvée.'
      });
    }

    if (shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Cette boutique est déjà assignée à un box.'
      });
    }

    // Assign box to shop
    box.currentShopId = shopId;
    shop.boxId = box._id;

    await Promise.all([box.save(), shop.save()]);

    res.json({
      success: true,
      message: 'Box assigné à la boutique avec succès.',
      data: {
        box: {
          _id: box._id,
          name: box.name
        },
        shop: {
          _id: shop._id,
          name: shop.name
        }
      }
    });
  } catch (error) {
    console.error('Assign to shop error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'assignation du box.'
    });
  }
};

/**
 * @desc Unassign box from shop
 * @route PUT /api/admin/boxes/:id/unassign
 * @access Admin
 */
const unassignFromShop = async (req, res) => {
  try {
    const box = await Box.findById(req.params.id);

    if (!box) {
      return res.status(404).json({
        success: false,
        message: 'Box non trouvé.'
      });
    }

    if (!box.currentShopId) {
      return res.status(400).json({
        success: false,
        message: 'Ce box n\'est assigné à aucune boutique.'
      });
    }

    const shop = await Shop.findById(box.currentShopId);

    // Unassign
    const previousShopId = box.currentShopId;
    box.currentShopId = null;

    if (shop) {
      shop.boxId = null;
      await shop.save();
    }

    await box.save();

    res.json({
      success: true,
      message: 'Box libéré avec succès.',
      data: { previousShopId }
    });
  } catch (error) {
    console.error('Unassign from shop error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la libération du box.'
    });
  }
};

/**
 * @desc Get box statistics
 * @route GET /api/admin/boxes/statistics
 * @access Admin
 */
const getStatistics = async (req, res) => {
  try {
    const stats = await Box.getStatistics();

    // Get floor distribution
    const floorStats = await Box.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$location.floor',
          total: { $sum: 1 },
          occupied: {
            $sum: { $cond: [{ $ne: ['$currentShopId', null] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        ...stats,
        occupancyRate: stats.totalBoxes > 0
          ? ((stats.occupiedBoxes / stats.totalBoxes) * 100).toFixed(1)
          : 0,
        floorDistribution: floorStats
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

/**
 * @desc Get available boxes
 * @route GET /api/admin/boxes/available
 * @access Admin
 */
const getAvailableBoxes = async (req, res) => {
  try {
    const boxes = await Box.getAvailableBoxes()
      .select('name location dimensions currentRent equipment')
      .sort({ 'currentRent.amount': 1 });

    res.json({
      success: true,
      data: { boxes }
    });
  } catch (error) {
    console.error('Get available boxes error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des boxes disponibles.'
    });
  }
};

module.exports = {
  getAllBoxes,
  getBoxById,
  createBox,
  updateBox,
  deleteBox,
  uploadImages,
  removeImage,
  updateAvailability,
  updateRent,
  assignToShop,
  unassignFromShop,
  getStatistics,
  getAvailableBoxes
};
