const VendorRequest = require('../models/VendorRequest');
const User = require('../models/User');
const Shop = require('../models/Shop');
const { getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc Submit a vendor request
 * @route POST /api/vendor-requests
 * @access Client
 */
const createRequest = async (req, res) => {
  try {
    // Check if user already has a pending request
    const existingRequest = await VendorRequest.findOne({
      userId: req.user._id,
      status: { $in: ['pending', 'under_review', 'documents_requested'] }
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà une demande en cours.'
      });
    }

    // Check if user is already a shop owner
    if (req.user.role === 'shop') {
      return res.status(400).json({
        success: false,
        message: 'Vous êtes déjà vendeur.'
      });
    }

    const {
      shopInfo,
      professionalContact,
      businessInfo,
      commercialAddress
    } = req.body;

    // Handle file uploads
    const documents = {};
    if (req.files) {
      if (req.files.idDocument && req.files.idDocument[0]) {
        documents.idDocument = {
          filename: req.files.idDocument[0].filename,
          path: `/uploads/vendor-requests/${req.files.idDocument[0].filename}`,
          mimetype: req.files.idDocument[0].mimetype,
          uploadedAt: new Date()
        };
      }
      if (req.files.businessDocument && req.files.businessDocument[0]) {
        documents.businessDocument = {
          filename: req.files.businessDocument[0].filename,
          path: `/uploads/vendor-requests/${req.files.businessDocument[0].filename}`,
          mimetype: req.files.businessDocument[0].mimetype,
          uploadedAt: new Date()
        };
      }
    }

    const vendorRequest = await VendorRequest.create({
      userId: req.user._id,
      shopInfo,
      professionalContact,
      businessInfo,
      commercialAddress,
      documents
    });

    await vendorRequest.populate('userId', 'firstName lastName email');

    res.status(201).json({
      success: true,
      message: 'Votre demande a été soumise avec succès.',
      data: { vendorRequest }
    });
  } catch (error) {
    console.error('Create vendor request error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission de la demande.'
    });
  }
};

/**
 * @desc Get current user's vendor request
 * @route GET /api/vendor-requests/my
 * @access Client
 */
const getMyRequest = async (req, res) => {
  try {
    const vendorRequest = await VendorRequest.findOne({ userId: req.user._id })
      .populate('userId', 'firstName lastName email')
      .populate('shopInfo.category', 'name')
      .populate('assignedTo', 'firstName lastName')
      .sort({ createdAt: -1 });

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Aucune demande trouvée.'
      });
    }

    res.json({
      success: true,
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande.'
    });
  }
};

/**
 * @desc Get vendor request by ID
 * @route GET /api/vendor-requests/:id
 * @access Client (owner only)
 */
const getRequest = async (req, res) => {
  try {
    const vendorRequest = await VendorRequest.findById(req.params.id)
      .populate('userId', 'firstName lastName email')
      .populate('shopInfo.category', 'name')
      .populate('messages.senderId', 'firstName lastName')
      .populate('assignedTo', 'firstName lastName');

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Check ownership
    if (vendorRequest.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé.'
      });
    }

    // Mark messages as read
    vendorRequest.markAsRead(req.user._id);
    await vendorRequest.save();

    res.json({
      success: true,
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande.'
    });
  }
};

/**
 * @desc Add message to vendor request
 * @route POST /api/vendor-requests/:id/message
 * @access Client (owner only)
 */
const addMessage = async (req, res) => {
  try {
    const { content } = req.body;

    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Check ownership
    if (vendorRequest.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé.'
      });
    }

    // Handle attachments
    const attachments = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        attachments.push({
          filename: file.filename,
          path: `/uploads/vendor-requests/${file.filename}`,
          mimetype: file.mimetype
        });
      });
    }

    vendorRequest.addMessage(req.user._id, 'client', content, attachments);
    await vendorRequest.save();

    await vendorRequest.populate('messages.senderId', 'firstName lastName');

    res.json({
      success: true,
      message: 'Message envoyé.',
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message.'
    });
  }
};

/**
 * @desc Upload additional documents
 * @route POST /api/vendor-requests/:id/documents
 * @access Client (owner only)
 */
const uploadDocuments = async (req, res) => {
  try {
    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Check ownership
    if (vendorRequest.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé.'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni.'
      });
    }

    const label = req.body.label || 'Document supplémentaire';

    req.files.forEach(file => {
      vendorRequest.documents.additionalDocuments.push({
        filename: file.filename,
        path: `/uploads/vendor-requests/${file.filename}`,
        mimetype: file.mimetype,
        uploadedAt: new Date(),
        label
      });
    });

    await vendorRequest.save();

    res.json({
      success: true,
      message: 'Documents ajoutés.',
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout des documents.'
    });
  }
};

/**
 * @desc Cancel/withdraw vendor request
 * @route DELETE /api/vendor-requests/:id
 * @access Client (owner only, pending status only)
 */
const cancelRequest = async (req, res) => {
  try {
    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Check ownership
    if (vendorRequest.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé.'
      });
    }

    // Can only cancel pending requests
    if (vendorRequest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez annuler qu\'une demande en attente.'
      });
    }

    await vendorRequest.deleteOne();

    res.json({
      success: true,
      message: 'Demande annulée.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'annulation de la demande.'
    });
  }
};

// ==================== ADMIN FUNCTIONS ====================

/**
 * @desc Get all vendor requests (admin)
 * @route GET /api/admin/vendor-requests
 * @access Admin
 */
const getAllRequests = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
    const { status, search, sort = '-createdAt' } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { requestNumber: { $regex: search, $options: 'i' } },
        { 'shopInfo.name': { $regex: search, $options: 'i' } },
        { 'businessInfo.registrationNumber': { $regex: search, $options: 'i' } }
      ];
    }

    const [requests, total, stats] = await Promise.all([
      VendorRequest.find(filter)
        .populate('userId', 'firstName lastName email phone')
        .populate('shopInfo.category', 'name')
        .populate('assignedTo', 'firstName lastName')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      VendorRequest.countDocuments(filter),
      VendorRequest.getStats()
    ]);

    res.json({
      success: true,
      data: {
        requests,
        stats,
        pagination: buildPaginationResponse(total, page, limit)
      }
    });
  } catch (error) {
    console.error('Get all vendor requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des demandes.'
    });
  }
};

/**
 * @desc Get vendor request stats (admin)
 * @route GET /api/admin/vendor-requests/stats
 * @access Admin
 */
const getRequestStats = async (req, res) => {
  try {
    const stats = await VendorRequest.getStats();

    res.json({
      success: true,
      data: { stats }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques.'
    });
  }
};

/**
 * @desc Get vendor request by ID (admin)
 * @route GET /api/admin/vendor-requests/:id
 * @access Admin
 */
const getRequestAdmin = async (req, res) => {
  try {
    const vendorRequest = await VendorRequest.findById(req.params.id)
      .populate('userId', 'firstName lastName email phone createdAt')
      .populate('shopInfo.category', 'name')
      .populate('messages.senderId', 'firstName lastName role')
      .populate('assignedTo', 'firstName lastName')
      .populate('resolution.resolvedBy', 'firstName lastName');

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Mark messages as read
    vendorRequest.markAsRead(req.user._id);
    await vendorRequest.save();

    res.json({
      success: true,
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la demande.'
    });
  }
};

/**
 * @desc Update vendor request status (admin)
 * @route PUT /api/admin/vendor-requests/:id/status
 * @access Admin
 */
const updateRequestStatus = async (req, res) => {
  try {
    const { status, note, message } = req.body;

    if (!['under_review', 'documents_requested', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide.'
      });
    }

    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    // Handle status change
    if (status === 'approved') {
      // Create the shop
      const shop = await Shop.create({
        name: vendorRequest.shopInfo.name,
        description: vendorRequest.shopInfo.description,
        category: vendorRequest.shopInfo.category,
        ownerId: vendorRequest.userId,
        contact: {
          email: vendorRequest.professionalContact.email,
          phone: vendorRequest.professionalContact.phone
        },
        address: {
          location: `${vendorRequest.commercialAddress.street}, ${vendorRequest.commercialAddress.zipCode} ${vendorRequest.commercialAddress.city}`
        },
        status: 'approved'
      });

      // Update user role
      await User.findByIdAndUpdate(vendorRequest.userId, {
        role: 'shop',
        shopId: shop._id
      });

      vendorRequest.shopId = shop._id;
      vendorRequest.approve(req.user._id, note || '');

    } else if (status === 'rejected') {
      vendorRequest.reject(req.user._id, note || '');

      if (message) {
        vendorRequest.addMessage(req.user._id, 'admin', message);
      }

    } else if (status === 'documents_requested') {
      if (!message) {
        return res.status(400).json({
          success: false,
          message: 'Un message est requis pour demander des documents.'
        });
      }
      vendorRequest.requestDocuments(req.user._id, message);

    } else {
      vendorRequest.status = status;
      if (message) {
        vendorRequest.addMessage(req.user._id, 'admin', message);
      }
    }

    await vendorRequest.save();

    await vendorRequest.populate([
      { path: 'userId', select: 'firstName lastName email' },
      { path: 'shopId', select: 'name slug' }
    ]);

    const statusMessages = {
      under_review: 'Demande en cours d\'examen.',
      documents_requested: 'Documents supplémentaires demandés.',
      approved: 'Demande approuvée. Boutique créée.',
      rejected: 'Demande rejetée.'
    };

    res.json({
      success: true,
      message: statusMessages[status],
      data: { vendorRequest }
    });
  } catch (error) {
    console.error('Update vendor request status error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut.'
    });
  }
};

/**
 * @desc Send message to vendor request (admin)
 * @route POST /api/admin/vendor-requests/:id/message
 * @access Admin
 */
const addMessageAdmin = async (req, res) => {
  try {
    const { content } = req.body;

    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    vendorRequest.addMessage(req.user._id, 'admin', content);
    await vendorRequest.save();

    await vendorRequest.populate('messages.senderId', 'firstName lastName');

    res.json({
      success: true,
      message: 'Message envoyé.',
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message.'
    });
  }
};

/**
 * @desc Assign vendor request to admin
 * @route PUT /api/admin/vendor-requests/:id/assign
 * @access Admin
 */
const assignRequest = async (req, res) => {
  try {
    const { adminId } = req.body;

    const vendorRequest = await VendorRequest.findById(req.params.id);

    if (!vendorRequest) {
      return res.status(404).json({
        success: false,
        message: 'Demande non trouvée.'
      });
    }

    vendorRequest.assignedTo = adminId || req.user._id;

    if (vendorRequest.status === 'pending') {
      vendorRequest.status = 'under_review';
    }

    await vendorRequest.save();

    await vendorRequest.populate('assignedTo', 'firstName lastName');

    res.json({
      success: true,
      message: 'Demande assignée.',
      data: { vendorRequest }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'assignation de la demande.'
    });
  }
};

module.exports = {
  // Client functions
  createRequest,
  getMyRequest,
  getRequest,
  addMessage,
  uploadDocuments,
  cancelRequest,
  // Admin functions
  getAllRequests,
  getRequestStats,
  getRequestAdmin,
  updateRequestStatus,
  addMessageAdmin,
  assignRequest
};
