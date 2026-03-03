const ShopRequest = require('../models/ShopRequest');
const Box = require('../models/Box');
const Shop = require('../models/Shop');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Create a box change request (Shop)
 * @route POST /api/shop/requests/box-change
 * @access Shop Owner
 */
const createBoxChangeRequest = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { requestedBoxId, reason, preferredMoveDate } = req.body;

    const shop = await Shop.findById(shopId).populate('boxId');
    if (!shop || !shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Votre boutique n\'est pas assignée à un box.'
      });
    }

    // Check if requested box exists and is available
    const requestedBox = await Box.findById(requestedBoxId);
    if (!requestedBox) {
      return res.status(404).json({
        success: false,
        message: 'Le box demandé n\'existe pas.'
      });
    }

    if (requestedBox.currentShopId || requestedBox.availability.status !== 'usable') {
      return res.status(400).json({
        success: false,
        message: 'Le box demandé n\'est pas disponible.'
      });
    }

    // Check for pending box change request
    const pendingRequest = await ShopRequest.findOne({
      shopId,
      type: 'box_change',
      status: { $in: ['pending', 'in_review'] }
    });

    if (pendingRequest) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà une demande de changement en cours.'
      });
    }

    const request = await ShopRequest.create({
      shopId,
      type: 'box_change',
      boxChange: {
        currentBoxId: shop.boxId._id,
        requestedBoxId,
        reason,
        preferredMoveDate: preferredMoveDate ? new Date(preferredMoveDate) : null
      }
    });

    // Notify admins
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const admin of admins) {
      await Notification.notify(
        admin._id,
        'box_change_request',
        'Demande de changement de box',
        `La boutique ${shop.name} demande un changement de box.`,
        { shopRequestId: request._id, shopId }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Demande de changement créée avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Create box change request error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la demande.'
    });
  }
};

/**
 * @desc Create a problem report (Shop)
 * @route POST /api/shop/requests/problem
 * @access Shop Owner
 */
const createProblemReport = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { problemType, description, urgency } = req.body;

    const shop = await Shop.findById(shopId).populate('boxId');
    if (!shop || !shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Votre boutique n\'est pas assignée à un box.'
      });
    }

    const photos = req.files ? req.files.map(f => f.path.replace(/\\/g, '/')) : [];

    const request = await ShopRequest.create({
      shopId,
      type: 'problem_report',
      problemReport: {
        boxId: shop.boxId._id,
        problemType,
        description,
        urgency: urgency || 'medium',
        photos
      }
    });

    // Notify admins (with high priority for urgent problems)
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const admin of admins) {
      await Notification.notify(
        admin._id,
        'problem_reported',
        urgency === 'critical' ? '⚠️ Problème critique signalé' : 'Problème signalé',
        `La boutique ${shop.name} signale un problème: ${problemType}.`,
        { shopRequestId: request._id, shopId }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Problème signalé avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Create problem report error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du signalement du problème.'
    });
  }
};

/**
 * @desc Create a termination request (Shop)
 * @route POST /api/shop/requests/termination
 * @access Shop Owner
 */
const createTerminationRequest = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { departureDate, reason } = req.body;

    const shop = await Shop.findById(shopId).populate('boxId');
    if (!shop || !shop.boxId) {
      return res.status(400).json({
        success: false,
        message: 'Votre boutique n\'est pas assignée à un box.'
      });
    }

    // Check for pending termination request
    const pendingRequest = await ShopRequest.findOne({
      shopId,
      type: 'termination',
      status: { $in: ['pending', 'in_review', 'approved'] }
    });

    if (pendingRequest) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà une demande de résiliation en cours.'
      });
    }

    const request = await ShopRequest.create({
      shopId,
      type: 'termination',
      termination: {
        boxId: shop.boxId._id,
        departureDate: new Date(departureDate),
        reason
      }
    });

    // Notify admins
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const admin of admins) {
      await Notification.notify(
        admin._id,
        'termination_request',
        'Demande de résiliation',
        `La boutique ${shop.name} souhaite résilier son contrat.`,
        { shopRequestId: request._id, shopId }
      );
    }

    res.status(201).json({
      success: true,
      message: 'Demande de résiliation créée avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Create termination request error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la demande.'
    });
  }
};

/**
 * @desc Get shop requests (Shop)
 * @route GET /api/shop/requests
 * @access Shop Owner
 */
const getShopRequests = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const { type, status } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);    

    const result = await ShopRequest.getShopRequests(shopId, {
      page,
      limit,
      type,
      status
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get shop requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes.'
    });
  }
};

/**
 * @desc Get request by ID (Shop)
 * @route GET /api/shop/requests/:id
 * @access Shop Owner
 */
const getShopRequestById = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const request = await ShopRequest.findOne({ _id: req.params.id, shopId })
      .populate('boxChange.currentBoxId', 'name location currentRent')
      .populate('boxChange.requestedBoxId', 'name location currentRent')
      .populate('problemReport.boxId', 'name location')
      .populate('termination.boxId', 'name location')
      .populate('adminResponse.respondedBy', 'firstName lastName');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { request }
    });
  } catch (error) {
    console.error('Get shop request by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande.'
    });
  }
};

/**
 * @desc Cancel request (Shop)
 * @route PUT /api/shop/requests/:id/cancel
 * @access Shop Owner
 */
const cancelRequest = async (req, res) => {
  try {
    const shopId = req.user.shopId;
    const request = await ShopRequest.findOne({ _id: req.params.id, shopId });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    if (!['pending', 'in_review'].includes(request.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cette demande ne peut plus être annulée.'
      });
    }

    request.status = 'rejected';
    request.adminResponse = {
      decision: 'rejected',
      reason: 'Annulée par le demandeur'
    };

    await request.save();

    res.json({
      success: true,
      message: 'Demande annulée avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Cancel request error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'annulation de la demande.'
    });
  }
};

// ========== ADMIN ROUTES ==========

/**
 * @desc Get all requests (Admin)
 * @route GET /api/admin/shop-requests
 * @access Admin
 */
const getAllRequests = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { type, status, shopId } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (shopId) filter.shopId = shopId;

    const count_attente = await ShopRequest.countDocuments({ status : 'pending' });
    const count_encour = await ShopRequest.countDocuments({ status : 'in_review' });
    const count_approved = await ShopRequest.countDocuments({ status : 'approved' });
    const count_rejected = await ShopRequest.countDocuments({ status : 'rejected' });
    const count_completed = await ShopRequest.countDocuments({ status : 'completed' });

    const stats = {
      pending : count_attente,
      in_review : count_encour,
      approved : count_approved,
      rejected : count_rejected,
      completed : count_completed
    };    

    const [requests, total] = await Promise.all([
      ShopRequest.find(filter)
        .populate('shopId', 'name logo')
        .populate('boxChange.currentBoxId', 'name location')
        .populate('boxChange.requestedBoxId', 'name location currentRent')
        .populate('problemReport.boxId', 'name location')
        .populate('termination.boxId', 'name location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ShopRequest.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        requests,
        pagination: buildPaginationResponse(total, page, limit)
      },
      stats: stats
    });
  } catch (error) {
    console.error('Get all requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes.'
    });
  }
};

/**
 * @desc Get pending requests (Admin)
 * @route GET /api/admin/shop-requests/pending
 * @access Admin
 */
const getPendingRequests = async (req, res) => {
  try {
    const { type } = req.query;
    const { page, limit } = getPagination(req.query.page, req.query.limit);

    const result = await ShopRequest.getPendingRequests({ page, limit, type });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes en attente.'
    });
  }
};

/**
 * @desc Get urgent problems (Admin)
 * @route GET /api/admin/shop-requests/urgent
 * @access Admin
 */
const getUrgentProblems = async (req, res) => {
  try {
    const problems = await ShopRequest.getUrgentProblems();

    res.json({
      success: true,
      data: { problems }
    });
  } catch (error) {
    console.error('Get urgent problems error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des problèmes urgents.'
    });
  }
};

/**
 * @desc Get request by ID (Admin)
 * @route GET /api/admin/shop-requests/:id
 * @access Admin
 */
const getRequestById = async (req, res) => {
  try {
    const request = await ShopRequest.findById(req.params.id)
      .populate('shopId', 'name logo ownerId contact')
      .populate('boxChange.currentBoxId', 'name location currentRent equipment')
      .populate('boxChange.requestedBoxId', 'name location currentRent equipment')
      .populate('problemReport.boxId', 'name location equipment')
      .populate('termination.boxId', 'name location currentRent')
      .populate('adminResponse.respondedBy', 'firstName lastName')
      .populate('statusHistory.changedBy', 'firstName lastName');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    res.json({
      success: true,
      data: { request }
    });
  } catch (error) {
    console.error('Get request by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande.'
    });
  }
};

/**
 * @desc Approve request (Admin)
 * @route PUT /api/admin/shop-requests/:id/approve
 * @access Admin
 */
const approveRequest = async (req, res) => {
  try {
    const { notes } = req.body;
    const request = await ShopRequest.findById(req.params.id)
      .populate('shopId', 'name ownerId');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    request.approve(req.user._id, notes);
    await request.save();

    // Notify shop owner
    if (request.shopId?.ownerId) {
      await Notification.notify(
        request.shopId.ownerId,
        'request_approved',
        'Demande approuvée',
        `Votre demande ${request.requestNumber} a été approuvée.`,
        { shopRequestId: request._id }
      );
    }

    res.json({
      success: true,
      message: 'Demande approuvée avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Approve request error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'approbation de la demande.'
    });
  }
};

/**
 * @desc Reject request (Admin)
 * @route PUT /api/admin/shop-requests/:id/reject
 * @access Admin
 */
const rejectRequest = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'La raison du rejet est requise.'
      });
    }

    const request = await ShopRequest.findById(req.params.id)
      .populate('shopId', 'name ownerId');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    request.reject(req.user._id, reason);
    await request.save();

    // Notify shop owner
    if (request.shopId?.ownerId) {
      await Notification.notify(
        request.shopId.ownerId,
        'request_rejected',
        'Demande rejetée',
        `Votre demande ${request.requestNumber} a été rejetée. Raison: ${reason}`,
        { shopRequestId: request._id }
      );
    }

    res.json({
      success: true,
      message: 'Demande rejetée.',
      data: { request }
    });
  } catch (error) {
    console.error('Reject request error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du rejet de la demande.'
    });
  }
};

/**
 * @desc Complete request (Admin)
 * @route PUT /api/admin/shop-requests/:id/complete
 * @access Admin
 */
const completeRequest = async (req, res) => {
  try {
    const { notes } = req.body;
    const request = await ShopRequest.findById(req.params.id)
      .populate('shopId', 'name ownerId');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // For box change, actually swap the boxes
    if (request.type === 'box_change' && request.status === 'approved') {
      const shop = await Shop.findById(request.shopId._id);
      const currentBox = await Box.findById(request.boxChange.currentBoxId);
      const newBox = await Box.findById(request.boxChange.requestedBoxId);

      if (shop && currentBox && newBox) {
        // Release current box
        currentBox.currentShopId = null;
        await currentBox.save();

        // Assign new box
        newBox.currentShopId = shop._id;
        shop.boxId = newBox._id;

        await Promise.all([newBox.save(), shop.save()]);
      }
    }

    // For termination, release the box
    if (request.type === 'termination' && request.status === 'approved') {
      const shop = await Shop.findById(request.shopId._id);
      const box = await Box.findById(request.termination.boxId);

      if (shop && box) {
        box.currentShopId = null;
        shop.boxId = null;
        shop.status = 'suspended';
        shop.statusReason = 'Résiliation du contrat';

        await Promise.all([box.save(), shop.save()]);
      }
    }

    request.complete(req.user._id, notes);
    await request.save();

    // Notify shop owner
    if (request.shopId?.ownerId) {
      await Notification.notify(
        request.shopId.ownerId,
        'request_approved',
        'Demande complétée',
        `Votre demande ${request.requestNumber} a été complétée.`,
        { shopRequestId: request._id }
      );
    }

    res.json({
      success: true,
      message: 'Demande complétée avec succès.',
      data: { request }
    });
  } catch (error) {
    console.error('Complete request error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la complétion de la demande.'
    });
  }
};

/**
 * @desc Update request status (Admin)
 * @route PUT /api/admin/shop-requests/:id/status
 * @access Admin
 */
const updateStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const request = await ShopRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    request.updateStatus(status, req.user._id, note);
    await request.save();

    res.json({
      success: true,
      message: 'Statut mis à jour.',
      data: { request }
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour du statut.'
    });
  }
};

/**
 * @desc Get request statistics (Admin)
 * @route GET /api/admin/shop-requests/statistics
 * @access Admin
 */
const getStatistics = async (req, res) => {
  try {
    const stats = await ShopRequest.getStatistics();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

module.exports = {
  // Shop routes
  createBoxChangeRequest,
  createProblemReport,
  createTerminationRequest,
  getShopRequests,
  getShopRequestById,
  cancelRequest,
  // Admin routes
  getAllRequests,
  getPendingRequests,
  getUrgentProblems,
  getRequestById,
  approveRequest,
  rejectRequest,
  completeRequest,
  updateStatus,
  getStatistics
};
